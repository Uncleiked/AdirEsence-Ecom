import "server-only";

import { z } from "zod";
import { writeClient } from "@/sanity/lib/client";
import {
  gatewayReceiptSchema,
  readCheckoutSnapshot,
} from "@/lib/payments/paystack-validation";
import { paymentEnvironment } from "./delivery";
import { getPaystackOrderIdentity } from "@/lib/payments/paystack-reference";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import type { FabricMaterial } from "@/lib/customization/fabrics";
import type { InventoryProduct } from "@/lib/payments/order-fulfillment";
import { planOrderInventory } from "@/lib/payments/inventory-plan";

export const paystackSuccessfulTransactionSchema = z
  .object({
    reference: z
      .string()
      .min(1)
      .max(200)
      .regex(/^[A-Za-z0-9.=-]+$/),
    amount: z.number().int().positive(),
    currency: z.literal("NGN"),
    status: z.literal("success"),
    customer: z
      .object({
        email: z.string().email().optional(),
        customer_code: z.string().max(200).optional(),
      })
      .passthrough(),
    metadata: gatewayReceiptSchema,
  })
  .passthrough()
  .superRefine((transaction, context) => {
    if (transaction.amount !== transaction.metadata.expectedAmountKobo) {
      context.addIssue({
        code: "custom",
        path: ["amount"],
        message: "Payment amount does not match the initialized checkout",
      });
    }
  });

export type PaystackSuccessfulTransaction = z.infer<
  typeof paystackSuccessfulTransactionSchema
>;

export interface FulfilledOrder {
  orderId: string;
  orderNumber: string;
  status: string;
}

interface ExistingOrder {
  _id: string;
  orderNumber?: string | null;
  status?: string | null;
  paymentId?: string | null;
}

async function findExistingOrder(
  orderId: string,
  reference: string,
): Promise<ExistingOrder | null> {
  const order = await writeClient.getDocument<ExistingOrder>(orderId);
  if (!order) return null;

  if (order.paymentId !== reference) {
    throw new Error(
      "Paystack order identity does not match its payment reference",
    );
  }

  return order;
}

/**
 * Idempotently creates the paid order and updates every product's stock in the
 * same Sanity transaction. Revision guards force concurrent purchases to retry
 * against the latest inventory value.
 */
export async function fulfillPaidOrder(
  data: PaystackSuccessfulTransaction,
): Promise<FulfilledOrder> {
  const { reference } = data;
  const { orderId, orderNumber, referenceHash } =
    getPaystackOrderIdentity(reference);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const existingOrder = await findExistingOrder(orderId, reference);
    if (existingOrder) {
      return {
        orderId: existingOrder._id,
        orderNumber: existingOrder.orderNumber ?? orderNumber,
        status: existingOrder.status ?? "paid",
      };
    }

    // Only fulfil a checkout issued by our own server, even when the gateway charge is genuine.
    const intent = await writeClient.getDocument<{ snapshot: string }>(
      "checkout." + referenceHash,
    );
    if (!intent?.snapshot) {
      // The callback may have committed between the two reads and removed the intent.
      const completed = await findExistingOrder(orderId, reference);
      if (completed)
        return {
          orderId,
          orderNumber: completed.orderNumber ?? orderNumber,
          status: completed.status ?? "paid",
        };
      throw Error("Missing server checkout");
    }
    const metadata = readCheckoutSnapshot(intent.snapshot, data);
    const productIds = metadata.items.map((item) => item.productId);
    const products = await writeClient.fetch<InventoryProduct[]>(
      `*[_type == "product" && _id in $productIds] { _id, _rev, stock, sizeStock, customOnly, openOrders, category->{"slug":slug.current} }`,
      { productIds },
    );
    const materials = metadata.items.some((item) => item.customization)
      ? await writeClient.fetch<FabricMaterial[]>(
          FABRIC_MATERIALS_QUERY,
          {},
          { cache: "no-store", stega: false },
        )
      : [];
    const inventory = planOrderInventory(metadata.items, products, materials);
    const shortages = inventory.shortages;
    const createdAt = new Date().toISOString();
    const hasInventoryIssue = shortages.length > 0;
    const status = hasInventoryIssue ? "inventory_issue" : "paid";

    const order = {
      _id: orderId,
      _type: "order" as const,
      orderNumber,
      customer: {
        _type: "reference" as const,
        _ref: metadata.sanityCustomerId,
      },
      clerkUserId: metadata.clerkUserId,
      email: metadata.userEmail,
      items: metadata.items.map((item, index) => ({
        _key: `item-${index}-${referenceHash.slice(0, 8)}`,
        product: {
          _type: "reference" as const,
          _ref: item.productId,
        },
        heightCm: item.heightCm,
        fulfilment:
          item.fulfilment || (item.customization ? "custom" : "ready"),
        colour: item.colour,
        productName: item.name,
        quantity: item.quantity,
        priceAtPurchase: item.unitPrice,
        ...(item.unitCost != null ? { unitCostAtPurchase: item.unitCost } : {}),
        shippingGrams: item.shippingGrams,
        hsCode: item.hsCode,
        ...(item.sizing ? { sizing: item.sizing } : {}),
        ...(item.alphaSize ? { alphaSize: item.alphaSize } : {}),
        ...(item.customization
          ? {
              customization: item.customization,
              fabricMaterial: {
                _type: "reference",
                _ref: item.customization.materialId,
              },
            }
          : {}),
      })),
      total: data.amount / 100,
      status,
      paymentId: reference,
      paymentProvider: "paystack",
      deliveryDays: metadata.deliveryDays || 0,
      deliveryAtDispatch: metadata.deliveryAtDispatch,
      deliveryEnvironment: metadata.deliveryAtDispatch
        ? paymentEnvironment()
        : undefined,
      deliveryCalculation: metadata.deliveryCalculation,
      workingDays: metadata.workingDays,
      terminalService: metadata.terminalService,
      terminalMode: metadata.terminalMode,
      courierName: metadata.courierName,
      readyDays: metadata.readyDays,
      customMin: metadata.customMin,
      customMax: metadata.customMax,
      trackingEvents: [
        { _key: "payment", stage: "paid", at: createdAt },
        ...(hasInventoryIssue
          ? [{ _key: "stock", stage: "inventory_issue", at: createdAt }]
          : metadata.items.some(
                (i) =>
                  i.fulfilment === "custom" ||
                  (!i.fulfilment && i.customization),
              )
            ? [{ _key: "queue", stage: "queued", at: createdAt }]
            : []),
      ],
      ...(metadata.items.some(
        (i) => i.fulfilment === "custom" || (!i.fulfilment && i.customization),
      )
        ? { tailoringStage: "queued" }
        : {}),
      shippingFee: metadata.shippingFee,
      serviceCharge: metadata.serviceCharge,
      address: metadata.address,
      ...(hasInventoryIssue
        ? {
            inventoryIssue: {
              reason:
                "Paid order could not reserve all requested stock. No inventory was decremented.",
              detectedAt: createdAt,
              items: shortages.map((shortage, index) => ({
                _key: `shortage-${index}`,
                ...shortage,
              })),
            },
          }
        : {}),
      createdAt,
    };

    let transaction = writeClient
      .transaction()
      .create(order)
      .delete(intent._id);
    if (data.customer.customer_code) {
      transaction = transaction.patch(metadata.sanityCustomerId, (patch) =>
        patch.setIfMissing({
          paystackCustomerCode: data.customer.customer_code,
        }),
      );
    }

    if (!hasInventoryIssue) {
      for (const update of inventory.materials)
        transaction = transaction.patch(update.id, (p) =>
          p.ifRevisionId(update.revision).set({
            stockMeters: update.stockMeters,
            stockYards: "stockYards" in update ? update.stockYards : null,
          }),
        );
      for (const update of inventory.products)
        transaction = transaction.patch(update.id, (p) =>
          p.ifRevisionId(update.revision).set({
            stock: update.stock,
            ...("sizeStock" in update && update.sizeStock
              ? { sizeStock: update.sizeStock }
              : {}),
          }),
        );
    }

    try {
      await transaction.commit({ visibility: "sync" });
      return { orderId, orderNumber, status };
    } catch (error) {
      // A simultaneous webhook/callback may have completed the deterministic
      // order first. Use a direct document lookup so the check does not depend
      // on the eventually consistent GROQ search index.
      const completedOrder = await findExistingOrder(orderId, reference);
      if (completedOrder) {
        return {
          orderId: completedOrder._id,
          orderNumber: completedOrder.orderNumber ?? orderNumber,
          status: completedOrder.status ?? status,
        };
      }

      if (attempt === 2) throw error;
    }
  }

  throw new Error("Unable to fulfill paid order after retrying inventory");
}
