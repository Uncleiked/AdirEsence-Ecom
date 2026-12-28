import "server-only";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { writeClient } from "@/sanity/lib/client";
import { terminal, terminalMode } from "./terminal";
import { checkoutAddressSchema } from "@/lib/validation/checkout";
import type { Timeline } from "./tracking";
export type ShipmentOrder = Omit<Timeline, "items"> & {
  _id: string;
  _rev: string;
  paymentId: string;
  paymentProvider: string;
  terminalMode: string;
  terminalShipmentId?: string;
  terminalService?: string;
  terminalState?: string;
  shippingFee: number;
  address: z.input<typeof checkoutAddressSchema>;
  items: Array<{
    productName: string;
    quantity: number;
    priceAtPurchase: number;
    shippingGrams?: number;
    hsCode?: string;
  }>;
};
const shipment = z.object({
  shipment_id: z.string(),
  status: z.string(),
  tracking_number: z.string().nullish(),
  extras: z
    .object({
      tracking_url: z.string().nullish(),
      tracking_number: z.string().nullish(),
    })
    .nullish(),
  metadata: z
    .object({ priority_pickup_error: z.unknown().optional() })
    .nullish(),
});
export function refreshShipment() {
  revalidatePath("/admin/orders", "layout");
  revalidatePath("/shop/orders", "layout");
}
const messages: Record<string, string> = {
  draft: "Booking pending. The store is checking pickup.",
  confirmed: "Collection booked. Awaiting courier pickup.",
  "picked-up": "Collected by the courier.",
  "in-transit": "Your parcel is in transit.",
  "out-for-delivery": "Out for delivery today.",
  "awaiting-clearance": "Awaiting customs clearance.",
  delivered: "Delivery confirmed by the courier.",
  returned: "Returned to sender. Please contact the store.",
  cancelled: "Courier booking cancelled. The store is reviewing delivery.",
  failed: "Delivery needs attention. Please contact the store.",
};
function safeLink(input?: string | null) {
  if (input && input.length <= 600)
    try {
      const url = new URL(input);
      if (url.protocol === "https:" && !url.username && !url.password)
        return url.href;
    } catch {}
}
export async function syncShipment(order: ShipmentOrder, response?: unknown) {
  const id = order.terminalShipmentId;
  if (
    !id ||
    !/^SH-[A-Za-z0-9_-]{1,90}$/.test(id) ||
    order.terminalMode !== terminalMode()
  )
    throw Error("Unmatched shipment.");
  if (["cancelled", "refunded"].includes(order.status || "")) return;
  const data = shipment.parse(response ?? (await terminal("/shipments/" + id)));
  if (data.shipment_id !== id) throw Error("Mismatched shipment.");
  const state = data.status;
  if (order.status === "delivered" && state !== "returned") return;
  const moving = [
    "picked-up",
    "in-transit",
    "out-for-delivery",
    "awaiting-clearance",
  ].includes(state);
  if (order.status === "shipped" && ["confirmed", "draft"].includes(state))
    return;
  if (state === "draft" && order.terminalState !== "booking") return;
  const issue = !!data.metadata?.priority_pickup_error;
  const carrierStatus = issue
    ? "Collection needs attention. The store is checking with the courier."
    : Object.hasOwn(messages, state)
      ? messages[state]
      : "The courier is processing your shipment.";
  const trackingCode = (
    data.extras?.tracking_number ||
    data.tracking_number ||
    order.trackingCode ||
    ""
  ).slice(0, 100);
  const trackingUrl =
    safeLink(data.extras?.tracking_url) || order.trackingUrl || "";
  const terminalState = issue ? "pickup_issue" : state;
  const status =
    state === "delivered" ? "delivered" : moving ? "shipped" : order.status;
  if (
    status === order.status &&
    order.terminalState === terminalState &&
    carrierStatus === order.carrierStatus &&
    trackingCode === (order.trackingCode || "") &&
    trackingUrl === (order.trackingUrl || "")
  )
    return;
  const at = new Date().toISOString(),
    events = order.trackingEvents || [];
  const patch = writeClient
    .patch(order._id)
    .ifRevisionId(order._rev)
    .set({
      status,
      terminalState,
      carrierStatus,
      trackingCode,
      trackingUrl,
      trackingUpdatedAt: at,
      ...(order.status !== status
        ? {
            packageStage: null,
            trackingEvents: [
              ...events.slice(-99),
              { stage: status, at, _key: crypto.randomUUID() },
            ],
          }
        : {}),
    });
  if (status === "delivered") patch.unset(["address.dropoff"]);
  await patch.commit({ visibility: "sync" });
  refreshShipment();
}
