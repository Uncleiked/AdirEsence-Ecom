import { createHmac, timingSafeEqual } from "node:crypto";
import { writeClient } from "@/sanity/lib/client";
import { terminalMode, terminalReady } from "@/lib/commerce/terminal";
import { syncShipment, type ShipmentOrder } from "@/lib/commerce/terminal-sync";
export async function POST(request: Request) {
  const signature = request.headers.get("x-terminal-signature") || "";
  if (!terminalReady() || !/^[0-9a-f]{128}$/i.test(signature))
    return new Response(null, { status: 401 });
  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > 1024 * 1024) return new Response(null, { status: 413 });
  const expected = createHmac("sha512", process.env.TERMINAL_SECRET_KEY!.trim())
    .update(body)
    .digest();
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex")))
    return new Response(null, { status: 401 });
  let payload;
  try {
    payload = JSON.parse(body.toString("utf8"));
  } catch {
    return new Response(null, { status: 400 });
  }
  const id = payload?.data?.shipment_id;
  if (
    typeof payload?.event !== "string" ||
    !payload.event.startsWith("shipment.") ||
    typeof id !== "string" ||
    !/^SH-[A-Za-z0-9_-]{1,90}$/.test(id)
  )
    return new Response(null, { status: 204 });
  try {
    const order = await writeClient.fetch<ShipmentOrder | null>(
      '*[_type=="order" && terminalMode==$mode && terminalShipmentId==$id][0]{_id,_rev,status,packageStage,terminalMode,terminalShipmentId,terminalState,carrierStatus,trackingCode,trackingUrl,trackingEvents}',
      { id, mode: terminalMode() },
      { cache: "no-store" },
    );
    // Reload from the provider so a delayed notification cannot rewind a delivery.
    if (order) await syncShipment(order);
    return new Response(null, { status: 200 });
  } catch {
    return new Response(null, { status: 503 });
  }
}
