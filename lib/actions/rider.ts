"use server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { writeClient } from "@/sanity/lib/client";
import { takeRateLimit } from "@/lib/security/rate-limit";
import { digest, dispatchId, type Dispatch } from "@/lib/commerce/dispatch";
import { distanceMetres, type Point } from "@/lib/commerce/tracking";
type Order = { status: string; address?: { dropoff?: Point } };
export async function riderLink(orderId: string, revoke: boolean) {
  await requireAdminAccess();
  const id = z
    .string()
    .regex(/^[A-Za-z0-9_.-]{1,128}$/)
    .parse(orderId);
  const order = await writeClient.getDocument<Order>(id);
  if (order?._type !== "order" || order.status !== "shipped")
    throw Error("Order must be with a courier.");
  const _id = dispatchId(id);
  if (revoke) {
    await writeClient.delete(_id);
    return null;
  }
  const key = randomBytes(32).toString("hex");
  await writeClient.createOrReplace({
    _id,
    _type: "riderDispatch",
    orderId: id,
    secret: digest(key),
    expires: Date.now() + 8 * 3600000,
    update: null,
  });
  return _id.slice(9) + "." + key;
}
const input = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("gps"),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    accuracy: z.number().positive().max(150),
  }),
  z.object({
    mode: z.literal("manual"),
    minutes: z.number().int().min(1).max(360),
    nearby: z.boolean(),
  }),
  z.object({ mode: z.literal("stop") }),
]);
export async function sendRiderUpdate(token: string, data: unknown) {
  const event = input.safeParse(data);
  const invalid = {
    ok: false,
    message:
      "This rider link is invalid, expired or closed. Ask dispatch for a new link.",
  };
  if (
    typeof token !== "string" ||
    !/^([a-f0-9]{64})\.([a-f0-9]{64})$/.test(token) ||
    !event.success
  )
    return invalid;
  const [id, key] = token.split(".");
  if (
    !takeRateLimit({ key: "rider-" + id, limit: 15, windowMs: 60000 }).allowed
  )
    return { ok: false, message: "Too many updates. Wait one minute." };
  const session = await writeClient.getDocument<Dispatch>("dispatch." + id);
  if (
    !session ||
    session._type !== "riderDispatch" ||
    session.expires <= Date.now() ||
    session.secret !== digest(key)
  )
    return invalid;
  const order = await writeClient.getDocument<Order>(session.orderId);
  if (order?._type !== "order" || order.status !== "shipped") return invalid;
  const point = order.address?.dropoff;
  const v = event.data;
  if (v.mode === "gps" && !point)
    return {
      ok: false,
      message: "No drop-off pin for this delivery. Use a manual arrival time.",
    };
  const at = new Date().toISOString();
  const update =
    v.mode === "gps"
      ? {
          at,
          metres: Math.round(distanceMetres(point!, v) / 100) * 100,
          nearby: false,
        }
      : v.mode === "manual"
        ? { at, nearby: v.nearby, minutes: v.minutes }
        : null;
  await writeClient
    .patch(session._id)
    .ifRevisionId(session._rev)
    .set({ update })
    .commit({ visibility: "sync" });
  return {
    ok: true,
    message:
      v.mode === "stop"
        ? "Sharing stopped."
        : "Sent at " +
          new Date(at).toLocaleTimeString("en-GB", {
            timeZone: "Africa/Lagos",
          }) +
          " WAT",
  };
}
