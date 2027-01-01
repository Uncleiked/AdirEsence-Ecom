"use server";

import { garmentPolicy } from "@/lib/commerce/garment-policy";
import { createHash } from "node:crypto";
import { auth, currentUser } from "@clerk/nextjs/server";
import { client, writeClient } from "@/sanity/lib/client";
import { shirtLabel } from "@/lib/customization/purchase";
import { PRODUCTS_BY_IDS_QUERY } from "@/lib/sanity/queries/products";
import {
  shippingFields,
  unitPricing,
  type Shippable,
} from "@/lib/commerce/parcel";
import { terminalMode, contact } from "@/lib/commerce/terminal";
import { quoteDestination } from "@/lib/commerce/quotes";
import {
  onDemand,
  needsHeight,
  isTailored,
  consumeSizes,
  type Supply,
} from "@/lib/commerce/stock";
import { takeRateLimit } from "@/lib/security/rate-limit";
import {
  initializePaystackTransaction,
  getBaseUrl,
  verifyPaystackTransaction,
} from "@/lib/payments/paystack";
import {
  fulfillPaidOrder,
  paystackSuccessfulTransactionSchema,
} from "@/lib/payments/paystack-order";
import { getPaystackOrderIdentity } from "@/lib/payments/paystack-reference";
import { FABRIC_MATERIALS_QUERY } from "@/lib/sanity/queries/fabrics";
import {
  listedSizes,
  resolveFabricSelection,
  findFabricShortages,
  type FabricMaterial,
  type FabricProduct,
} from "@/lib/customization/fabrics";
import {
  purchaseSizing,
  validateProductSizing,
} from "@/lib/sizing/garment-sizing";
import {
  checkoutRequestSchema,
  type CheckoutAddress,
  type CheckoutItem,
  type PaystackCheckoutMetadata,
} from "@/lib/validation/checkout";

interface CheckoutResult {
  success: boolean;
  url?: string;
  error?: string;
}

interface CheckoutProduct
  extends FabricProduct, Supply, Pick<Shippable, "shippingGrams" | "hsCode"> {
  color?: string | null;
  _id: string;
  name?: string | null;
  price?: number | null;
  stock?: number | null;
  availableSizes?: string[] | null;
  category?: {
    slug?: string | null;
    sizingMode?: string | null;
  } | null;
}

interface StoredOrder {
  deliveryAtDispatch?: boolean;
  shippingFee?: number;
  orderNumber?: string | null;
  clerkUserId?: string | null;
  email?: string | null;
  items?: Array<{
    quantity?: number | null;
    priceAtPurchase?: number | null;
    product?: { _ref?: string | null } | null;
  }> | null;
  total?: number | null;
  status?: string | null;
  paymentId?: string | null;
  address?: {
    name?: string | null;
    line1?: string | null;
    line2?: string | null;
    city?: string | null;
    state?: string | null;
    postcode?: string | null;
    country?: string | null;
  } | null;
}

interface StoredProduct {
  name?: string | null;
}

async function getOrCreateCustomer(
  email: string,
  name: string,
  clerkUserId: string,
): Promise<string> {
  const idHash = createHash("sha256").update(clerkUserId).digest("hex");
  const customerId = `customer.clerk.${idHash}`;

  await writeClient.createIfNotExists({
    _id: customerId,
    _type: "customer",
    email,
    name,
    clerkUserId,
    createdAt: new Date().toISOString(),
  });

  return customerId;
}

/**
 * Starts the only supported checkout flow: an authenticated Paystack payment.
 * Client prices are ignored; prices, stock, shipping, and totals are rebuilt here.
 */
export async function createCheckoutSession(
  items: CheckoutItem[],
  address: CheckoutAddress,
  confirmedFee: number,
  confirmedService?: string,
  acceptsDeliveryLater = false,
): Promise<CheckoutResult> {
  try {
    const [{ userId }, user] = await Promise.all([auth(), currentUser()]);

    if (!userId || !user) {
      return { success: false, error: "Please sign in to checkout" };
    }

    if (
      !takeRateLimit({ key: "checkout-" + userId, limit: 10, windowMs: 60000 })
        .allowed
    )
      return {
        success: false,
        error: "Please wait a minute before trying again.",
      };
    const request = checkoutRequestSchema.safeParse({ items, address });

    if (!request.success) {
      const issue = request.error.issues[0];
      console.warn("Rejected invalid checkout request", {
        code: issue?.code,
        path: issue?.path.join("."),
      });
      return {
        success: false,
        error:
          issue?.code === "unrecognized_keys"
            ? "Your saved cart data is outdated. Please refresh the page and try again."
            : (issue?.message ?? "Invalid checkout details"),
      };
    }

    const { items: parsedItems, address: parsedAddress } = request.data;
    const productIds = parsedItems.map((item) => item.productId);
    const products = await client.fetch<CheckoutProduct[]>(
      PRODUCTS_BY_IDS_QUERY,
      { ids: productIds },
      { cache: "no-store", stega: false },
    );
    const materials = parsedItems.some((item) => item.customization)
      ? await client.fetch<FabricMaterial[]>(
          FABRIC_MATERIALS_QUERY,
          {},
          { cache: "no-store", stega: false },
        )
      : [];
    const productById = new Map(
      products.map((product) => [product._id, product]),
    );

    const validationErrors: string[] = [];
    const orderItems: PaystackCheckoutMetadata["items"] = [];
    const requestedByProduct = new Map<string, number>();
    let subtotal = 0;
    const priceFor = await unitPricing(parsedItems, products);

    for (const item of parsedItems) {
      const product = productById.get(item.productId);
      const priced = product ? priceFor(product, item) : undefined;
      const unitPrice = priced?.price;

      if (!product) {
        validationErrors.push(`Product "${item.name}" is no longer available`);
        continue;
      }

      if (
        typeof unitPrice !== "number" ||
        !Number.isFinite(unitPrice) ||
        unitPrice <= 0
      ) {
        validationErrors.push(
          `"${product.name ?? item.name}" is not available for this selection`,
        );
        continue;
      }

      if (item.price !== unitPrice) {
        validationErrors.push(
          "A price has changed. Please remove the piece and add it again.",
        );
        continue;
      }
      const custom = isTailored(product, item.customization);
      if (needsHeight(product, item.customization) && !item.heightCm) {
        validationErrors.push(
          "Add your height to " + product.name + " before paying.",
        );
        continue;
      }
      const sizingMode = purchaseSizing(product.category);
      const sizingErrors = validateProductSizing(
        item.sizing,
        item.alphaSize,
        sizingMode,
        item.customization ? undefined : listedSizes(product),
      );
      if (sizingErrors.length > 0) {
        validationErrors.push(
          `"${product.name ?? item.name}": ${sizingErrors.join(", ")}`,
        );
        continue;
      }

      let customization;
      if (item.customization) {
        try {
          customization = resolveFabricSelection(
            product,
            item.customization,
            materials,
            priced?.usageCm,
            item.alphaSize,
            priced?.usageYards,
          );
        } catch (error) {
          validationErrors.push(
            `${product.name ?? item.name}: ${error instanceof Error ? error.message : "Fabric unavailable."}`,
          );
          continue;
        }
      }
      orderItems.push({
        productId: product._id,
        name: product.name ?? item.name,
        quantity: item.quantity,
        unitPrice,
        ...(priced?.unitCost != null ? { unitCost: priced.unitCost } : {}),
        ...shippingFields(product),
        heightCm: garmentPolicy(product.category).readyOnly
          ? undefined
          : item.heightCm,
        fulfilment: custom ? "custom" : "ready",
        colour: garmentPolicy(product.category).shirt
          ? shirtLabel(product)
          : customization?.colorName || product.color || undefined,
        ...(item.sizing ? { sizing: item.sizing } : {}),
        ...(item.alphaSize ? { alphaSize: item.alphaSize } : {}),
        ...(customization ? { customization } : {}),
      });
      if (!customization && !onDemand(product))
        requestedByProduct.set(
          product._id,
          (requestedByProduct.get(product._id) ?? 0) + item.quantity,
        );
      subtotal += unitPrice * item.quantity;
    }

    for (const [productId, requestedQuantity] of requestedByProduct) {
      const product = productById.get(productId);
      const stock = product?.stock;

      if (
        typeof stock !== "number" ||
        !Number.isInteger(stock) ||
        stock < requestedQuantity ||
        !product ||
        !consumeSizes(
          product,
          orderItems.filter(
            (i) => !i.customization && i.productId === productId,
          ),
        )
      ) {
        validationErrors.push(
          `Check the quantity and size of ${product?.name ?? "this piece"}. The requested stock is unavailable.`,
        );
      }
    }

    for (const shortage of findFabricShortages(orderItems, materials)) {
      validationErrors.push(
        `${shortage.name}: not enough fabric is available for the pieces in your bag. Please reduce the quantity or choose another available colour.`,
      );
    }
    if (validationErrors.length > 0) {
      return { success: false, error: validationErrors.join(". ") };
    }

    const mode = terminalMode();
    const delivery = await quoteDestination(parsedAddress, orderItems);
    if (!delivery.quote) return { success: false, error: delivery.error };
    if (delivery.quote.atDispatch) {
      if (acceptsDeliveryLater !== true)
        return {
          success: false,
          error: "Confirm that delivery is paid separately when packed.",
        };
      if (
        !/^\+[1-9]\d{7,14}$/.test(
          parsedAddress.phone.replace(/[()\s.-]/g, ""),
        ) ||
        parsedAddress.name.split(/\s+/).length < 2
      )
        return {
          success: false,
          error:
            "Enter first and last names and a phone number with country code.",
        };
    } else if (delivery.quote.service && !contact(parsedAddress))
      return {
        success: false,
        error:
          "Enter a first and last name, postcode and phone with country code, e.g. +234.",
      };
    const shippingFee = delivery.quote.fee;
    if (
      confirmedFee !== shippingFee ||
      confirmedService !== delivery.quote.service
    )
      return {
        success: false,
        error:
          "The courier or fee changed. Refresh your delivery quote before paying.",
      };

    // Paystack fees depend on the payment instrument, which is not known until
    // hosted checkout. The store absorbs the processor fee instead of guessing.
    const serviceCharge = 0;
    const amountKobo = Math.round((subtotal + shippingFee) * 100);

    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      return { success: false, error: "The checkout total is invalid" };
    }

    const userEmail = user.emailAddresses.find(
      (e) =>
        e.id === user.primaryEmailAddressId &&
        e.verification?.status === "verified",
    )?.emailAddress;
    if (!userEmail) {
      return {
        success: false,
        error: "Your account needs a verified email before checkout",
      };
    }

    const sanityCustomerId = await getOrCreateCustomer(
      userEmail,
      parsedAddress.name,
      userId,
    );
    const metadata: PaystackCheckoutMetadata = {
      version: 4,
      clerkUserId: userId,
      userEmail,
      sanityCustomerId,
      items: orderItems,
      shippingFee,
      deliveryDays: delivery.quote.days,
      workingDays: true,
      ...(delivery.quote.atDispatch
        ? { deliveryAtDispatch: true as const }
        : delivery.quote.service && (mode === "live" || mode === "sandbox")
          ? {
              terminalService: delivery.quote.service,
              terminalMode: mode,
              courierName: delivery.quote.carrier,
            }
          : {}),
      deliveryCalculation:
        delivery.quote.method + " · " + delivery.quote.calculation,
      readyDays: delivery.quote.readyDays,
      customMin: delivery.quote.customMin,
      customMax: delivery.quote.customMax,
      serviceCharge,
      expectedAmountKobo: amountKobo,
      address: parsedAddress,
    };

    const transaction = await initializePaystackTransaction({
      email: userEmail,
      amountKobo,
      metadata,
      baseUrl: await getBaseUrl(),
    });

    return { success: true, url: transaction.authorizationUrl };
  } catch (error) {
    console.error(
      "Paystack checkout session error",
      error instanceof Error ? error.name : "unknown",
    );
    return {
      success: false,
      error: "Something went wrong. Please try again.",
    };
  }
}
/** Retrieves a completed Paystack checkout from the local order record. */
export async function getCheckoutSession(sessionId: string) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return { success: false, error: "Not authenticated" };
    }

    if (
      typeof sessionId !== "string" ||
      sessionId.startsWith("DLV-") ||
      sessionId.length > 200 ||
      !/^[A-Za-z0-9.=-]+$/.test(sessionId)
    ) {
      return { success: false, error: "Order not found" };
    }

    const { orderId } = getPaystackOrderIdentity(sessionId);
    let order = await writeClient.getDocument<StoredOrder>(orderId);

    // The webhook and browser callback can arrive in either order. If the
    // order is not present yet, securely re-verify the charge and complete the
    // same idempotent fulfillment path before rendering the confirmation.
    if (!order) {
      const verification = await verifyPaystackTransaction(sessionId);
      const verifiedTransaction =
        paystackSuccessfulTransactionSchema.safeParse(verification);

      if (
        !verifiedTransaction.success ||
        verifiedTransaction.data.metadata.clerkUserId !== userId
      ) {
        return { success: false, error: "Order not found" };
      }

      await fulfillPaidOrder(verifiedTransaction.data);
      order = await writeClient.getDocument<StoredOrder>(orderId);
    }

    if (
      !order ||
      order.paymentId !== sessionId ||
      order.clerkUserId !== userId
    ) {
      return { success: false, error: "Order not found" };
    }

    const productIds = (order.items ?? [])
      .map((item) => item.product?._ref)
      .filter((productId): productId is string => Boolean(productId));
    const products = productIds.length
      ? await writeClient.getDocuments<StoredProduct>(productIds)
      : [];
    const productNames = new Map(
      productIds.map((productId, index) => [
        productId,
        products[index]?.name ?? "Product",
      ]),
    );

    const paidStatuses = new Set([
      "paid",
      "inventory_issue",
      "shipped",
      "delivered",
    ]);

    return {
      success: true,
      session: {
        id: order._id,
        orderNumber: order.orderNumber,
        orderStatus: order.status,
        customerEmail: order.email,
        customerName: order.address?.name || "",
        deliveryAtDispatch: order.deliveryAtDispatch,
        amountTotal: Math.round(
          ((order.total ?? 0) -
            (order.deliveryAtDispatch ? order.shippingFee || 0 : 0)) *
            100,
        ),
        paymentStatus: paidStatuses.has(order.status ?? "") ? "paid" : "unpaid",
        shippingAddress: {
          name: order.address?.name || "",
          line1: order.address?.line1 || "",
          line2: order.address?.line2 || "",
          city: order.address?.city || "",
          state: order.address?.state || "",
          postcode: order.address?.postcode || "",
          country: order.address?.country || "",
        },
        lineItems: order.items?.map((item) => ({
          name:
            (item.product?._ref && productNames.get(item.product._ref)) ||
            "Product",
          quantity: item.quantity,
          amount: Math.round(
            (item.priceAtPurchase ?? 0) * (item.quantity ?? 0) * 100,
          ),
        })),
      },
    };
  } catch (error) {
    console.error("Get checkout session error", error);
    return { success: false, error: "Could not retrieve order details" };
  }
}
