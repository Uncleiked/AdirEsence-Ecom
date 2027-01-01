import { auth } from "@clerk/nextjs/server";
import { writeClient } from "@/sanity/lib/client";
import { takeRateLimit } from "@/lib/security/rate-limit";
import { quoteActive } from "@/lib/commerce/delivery-payment";

const headers = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie, Authorization",
};
type NoticeRow = { _id: string; expires?: string; pickup?: boolean };

// Fetch only actionable orders for the signed-in shopper. This endpoint never returns
// contact details, courier references, access codes or payment credentials.
export async function GET() {
  const { userId } = await auth();
  if (!userId) return new Response(null, { status: 401, headers });
  if (
    !takeRateLimit({ key: "notice-" + userId, limit: 20, windowMs: 60000 })
      .allowed
  )
    return new Response(null, { status: 429, headers });
  try {
    const rows = await writeClient.fetch<NoticeRow[]>(
      `*[_type=="order" && clerkUserId==$user && status=="paid" && deliveryAtDispatch==true &&
        packageStage=="packed" && !defined(deliveryPaymentId) && !defined(deliveryBill.paidAt) &&
        (!defined(deliveryChoice) || defined(deliveryBill.id) ||
         (deliveryChoice=="rider" && defined(riderPickup.instructions) && !defined(riderPickup.reference)))]
       | order(trackingUpdatedAt desc)[0...2]{_id,"expires":deliveryBill.expiresAt,"pickup":deliveryChoice=="rider"}`,
      { user: userId },
      { cache: "no-store", perspective: "published", stega: false },
    );
    const item = rows[0];
    if (!item) return new Response(null, { status: 204, headers });
    return Response.json(
      rows.length > 1
        ? {
            message: "Your orders are ready. Review delivery options.",
            href: "/shop/orders",
          }
        : {
            href: "/shop/orders/" + encodeURIComponent(item._id),
            message: item.pickup
              ? "Your pickup instructions are ready. Add your rider."
              : item.expires
                ? quoteActive(item.expires)
                  ? "Your delivery quote is ready. Review your options."
                  : "Your delivery quote expired. Choose delivery again."
                : "Your order is packed. Choose how to get it.",
          },
      { headers },
    );
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
