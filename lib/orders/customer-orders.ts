import "server-only";
import { createHash } from "node:crypto";

import { writeClient } from "@/sanity/lib/client";
import {
  ORDER_BY_ID_QUERY,
  ORDERS_BY_USER_QUERY,
} from "@/lib/sanity/queries/orders";
import type {
  ORDER_BY_ID_QUERY_RESULT,
  ORDERS_BY_USER_QUERY_RESULT,
} from "@/sanity.types";

type WithDelivery<T> = T & {
  _rev: string;
  deliveryChoice?:
    import("@/lib/commerce/delivery-payment").DeliveryChoice | null;
  riderPickup?: import("@/lib/commerce/delivery-payment").RiderPickup | null;
  pickupCode?: string | null;
  paymentStarted?: boolean;
  deliveryAtDispatch?: boolean | null;
  deliveryBill?: import("@/lib/commerce/delivery-payment").DeliveryBill | null;
};
type OrderDetail = WithDelivery<NonNullable<ORDER_BY_ID_QUERY_RESULT>> | null;
type OrderList = (ORDERS_BY_USER_QUERY_RESULT[number] & {
  deliveryChoice?: string | null;
  pickupPosted?: boolean;
  paymentStarted?: boolean;
  riderAssigned?: boolean;
  deliveryAtDispatch?: boolean | null;
  deliveryBill?: { paidAt?: string | null; expiresAt: string } | null;
})[];
const SANITY_DOCUMENT_ID_PATTERN = /^[A-Za-z0-9_.-]{1,128}$/;

const privateOrderFetchOptions = {
  cache: "no-store" as const,
  perspective: "published" as const,
  stega: false,
};

/**
 * Customer order history is identity-scoped and must never use the shared
 * Sanity Live/Next.js content cache.
 */
export async function getCustomerOrders(
  clerkUserId: string,
): Promise<OrderList> {
  if (!clerkUserId) return [];

  return writeClient.fetch<OrderList>(
    ORDERS_BY_USER_QUERY,
    { clerkUserId },
    privateOrderFetchOptions,
  );
}

export async function getCustomerOrderById(
  id: string,
  clerkUserId: string,
): Promise<OrderDetail> {
  if (!clerkUserId || !SANITY_DOCUMENT_ID_PATTERN.test(id)) return null;

  let order = await writeClient.fetch<OrderDetail>(
    ORDER_BY_ID_QUERY,
    { id, clerkUserId },
    privateOrderFetchOptions,
  );

  if (!order && !id.includes(".")) {
    // Keep receipts linked when a root-level legacy order is moved to a private ID.
    const privateId = "legacy." + createHash("sha256").update(id).digest("hex");
    order = await writeClient.fetch<OrderDetail>(
      ORDER_BY_ID_QUERY,
      { id: privateId, clerkUserId },
      privateOrderFetchOptions,
    );
  }
  return order?.clerkUserId === clerkUserId ? order : null;
}
