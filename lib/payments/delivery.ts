import "server-only";
import { quoteActive } from "@/lib/commerce/delivery-payment";
import { randomUUID } from "node:crypto";
import { writeClient } from "@/sanity/lib/client";
import { getBaseUrl, startHostedPayment } from "./paystack";
import type { PaystackSuccessfulTransaction } from "./paystack-order";
import type {
  DeliveryBill,
  DeliveryChoice,
  RiderPickup,
} from "@/lib/commerce/delivery-payment";
import type { PackedParcel, shipbubbleRates } from "@/lib/commerce/shipbubble";
import type { CheckoutAddress } from "@/lib/validation/checkout";
import { FormInputError } from "@/lib/commerce/action-feedback";

export type RateBatch = Awaited<ReturnType<typeof shipbubbleRates>> & {
  expiresAt: string;
  parcel: PackedParcel;
};
export type DispatchOrder = {
  _id: string;
  _rev: string;
  _type: string;
  status: string;
  packageStage?: string;
  tailoringStage?: string;
  paymentProvider: string;
  paymentId: string;
  clerkUserId: string;
  email: string;
  address: CheckoutAddress;
  total: number;
  shippingFee: number;
  items: {
    productName: string;
    quantity: number;
    priceAtPurchase: number;
    shippingGrams?: number;
    fulfilment?: string;
  }[];
  deliveryAtDispatch?: boolean;
  terminalShipmentId?: string;
  deliveryEnvironment?: string;
  deliveryBill?: DeliveryBill;
  deliveryChoice?: DeliveryChoice;
  riderPickup?: RiderPickup;
  deliveryPaymentId?: string;
  deliveryPaymentUrl?: string;
  courierBatch?: RateBatch;
  courierIndex?: number;
  courierBooking?: string;
};

export function paymentEnvironment() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  return key?.startsWith("sk_test_")
    ? "test"
    : key?.startsWith("sk_live_")
      ? "live"
      : null;
}
export async function loadDispatchOrder(id: string) {
  if (!/^order\.paystack\.[a-f0-9]{64}$/.test(id)) return;
  const o = await writeClient.getDocument<DispatchOrder>(id);
  if (
    o?._type === "order" &&
    o.paymentProvider === "paystack" &&
    o.paymentId &&
    o.deliveryAtDispatch &&
    o.deliveryEnvironment &&
    o.deliveryEnvironment === paymentEnvironment()
  )
    return o;
}
export function isPacked(o: DispatchOrder) {
  return (
    o.status === "paid" &&
    o.packageStage === "packed" &&
    (!(o.tailoringStage || o.items.some((i) => i.fulfilment === "custom")) ||
      o.tailoringStage === "ready")
  );
}
export function updateDispatch(
  o: DispatchOrder,
  fields: Record<string, unknown>,
) {
  return writeClient
    .patch(o._id)
    .ifRevisionId(o._rev)
    .set(fields)
    .commit({ visibility: "sync" });
}

export async function startDeliveryPayment(
  order: DispatchOrder,
  billId: string,
) {
  const bill = order.deliveryBill;
  if (
    !isPacked(order) ||
    order.deliveryChoice === "rider" ||
    !bill ||
    bill.id !== billId ||
    bill.paidAt ||
    order.shippingFee !== 0
  )
    throw new FormInputError(
      "Delivery changed. Reload your order for the current fee.",
    );
  if (!quoteActive(bill.expiresAt))
    throw new FormInputError(
      "This fee has expired. Ask the store for a fresh quote.",
    );
  if (order.deliveryPaymentId) {
    if (
      !order.deliveryPaymentUrl ||
      new URL(order.deliveryPaymentUrl).origin !==
        "https://checkout.paystack.com"
    )
      throw new FormInputError(
        "Payment is being checked. Please contact the store.",
      );
    return order.deliveryPaymentUrl;
  }
  const amountKobo = bill.fee * 100;
  if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0)
    throw new FormInputError("Contact the store to check this fee.");
  const reference =
    "DLV-" +
    order._id.slice("order.paystack.".length) +
    "-" +
    randomUUID().replaceAll("-", "");
  const url = await startHostedPayment({
    email: order.email,
    amountKobo,
    reference,
    baseUrl: await getBaseUrl(),
    fields: {
      version: 5,
      clerkUserId: order.clerkUserId,
      expectedAmountKobo: amountKobo,
    },
    cancelPath: "/shop/orders/" + order._id,
  });
  if (!quoteActive(bill.expiresAt))
    throw new FormInputError("Quote expired. Request a fresh fee.");
  // A racing session that lost this revision check is never sent to the buyer.
  await updateDispatch(order, {
    deliveryPaymentId: reference,
    deliveryPaymentUrl: url,
  });
  return url;
}
export function deliveryOrderId(reference: string) {
  const hash = /^DLV-([a-f0-9]{64})-[a-f0-9]{32}$/.exec(reference)?.[1];
  return hash ? "order.paystack." + hash : null;
}

// Called only after signature validation or server-to-server Paystack verification.
// A late payment is still real money. Record it, but never auto-book a stale rate.
export async function settleDelivery(data: PaystackSuccessfulTransaction) {
  const id = deliveryOrderId(data.reference);
  if (!id) throw Error("Invalid delivery reference");
  for (let attempt = 0; attempt < 3; attempt++) {
    const o = await loadDispatchOrder(id);
    const bill = o?.deliveryBill;
    if (
      !o ||
      o.deliveryChoice === "rider" ||
      !bill ||
      data.reference !== o.deliveryPaymentId ||
      data.customer.email?.toLowerCase() !== o.email.toLowerCase() ||
      data.metadata.clerkUserId !== o.clerkUserId ||
      data.amount !== bill.fee * 100 ||
      data.status !== "success" ||
      data.currency !== "NGN" ||
      (data.domain && data.domain !== o.deliveryEnvironment)
    )
      throw Error("Unmatched delivery charge");
    if (bill.paidAt) return;
    if (!isPacked(o) || o.shippingFee !== 0)
      throw Error("Order needs delivery reconciliation");
    const at = new Date().toISOString();
    try {
      await updateDispatch(o, {
        deliveryBill: { ...bill, paidAt: at },
        deliveryPaymentUrl: null,
        total: (Math.round(o.total * 100) + data.amount) / 100,
        shippingFee: bill.fee,
        courierName: bill.carrier,
        deliveryCalculation:
          "Delivery paid separately via Paystack · " + bill.carrier,
        trackingUpdatedAt: at,
      });
      return;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}
