import "server-only";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { writeClient } from "@/sanity/lib/client";
import { lagosDay, dashboard, windowDays, type TrafficData } from "./insights";
export async function storeReport(input: unknown) {
  await requireAdminAccess();
  const days = windowDays(input);
  const now = Date.now(),
    since = lagosDay(now - Math.max(14, days * 2 - 1) * 86400000);
  const source = await writeClient.fetch<TrafficData>(
    `{
 "visits":*[_type=="storeVisit"&&day>=$since]{day,views,clicks},
 "interest":*[_type=="pieceTraffic"&&day>=$since]{day,productId,views,clicks,adds},
 "catalogue":*[_type=="product"]{"key":_id,name,stock,customOnly,openOrders,price,availableSizes,sizeStock,"categorySlug":category->slug.current},
 "orders":*[_type=="order"&&dateTime(createdAt)>=dateTime($start)&&status in ["paid","shipped","delivered","inventory_issue"]]{
 createdAt,total,status,"buyer":coalesce(clerkUserId,customer._ref),items[]{"productId":product._ref,"name":coalesce(productName,product->name),quantity,"price":priceAtPurchase}}
 }`,
    { since, start: since + "T00:00:00+01:00" },
    { cache: "no-store", perspective: "published" },
  );
  return dashboard(source, now, days);
}
