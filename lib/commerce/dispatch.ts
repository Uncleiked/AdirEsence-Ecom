import "server-only";
import { createHash } from "node:crypto";
import { writeClient } from "@/sanity/lib/client";
import { riderStatus, type RiderUpdate } from "./tracking";
export type Dispatch = {
  orderId: string;
  secret: string;
  expires: number;
  update: RiderUpdate | null;
};
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export const dispatchId = (id: string) => "dispatch." + digest(id);
// Call only with an order already scoped to its owner or an authenticated administrator.
export async function riderFor(order: { _id: string; status?: string | null }) {
  if (order.status !== "shipped") return null;
  const doc = await writeClient.getDocument<Dispatch>(dispatchId(order._id));
  if (!doc || doc.expires <= Date.now()) return null;
  return { expires: doc.expires, update: riderStatus(doc.update) };
}
