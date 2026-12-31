import "server-only";
import { garmentPolicy } from "./garment-policy";
import { pricedCut } from "./pricing";
import { costSheet } from "./costs";
import { requireAdminAccess } from "@/sanity/lib/auth";
import { writeClient } from "@/sanity/lib/client";
import { dashboard, type TrafficData } from "./insights";
import { lagosDay, reportPeriod } from "./report-period";
import { visitSummary, type VisitRow } from "./visit-summary";

const pageSize = 1000;
const read = { cache: "no-store", perspective: "published" } as const;
const visitQuery = `*[_type=="storeVisit" && day >= $since && day <= $until && _id > $after] | order(_id asc)[0...${pageSize}]{_id,day,views,clicks,measured,previousDay,guest,signedIn,channel}`;
const interestQuery = `*[_type=="pieceTraffic" && day >= $since && day <= $until && _id > $after] | order(_id asc)[0...${pageSize}]{_id,day,productId,views,clicks,adds}`;
const orderQuery = `*[_type=="order" && dateTime(createdAt)>=dateTime($start) && status in ["paid","shipped","delivered","inventory_issue"] && _id > $after] | order(_id asc)[0...${pageSize}]{
 _id,createdAt,total,status,shippingFee,"buyer":coalesce(clerkUserId,customer._ref),items[]{"productId":product._ref,"name":coalesce(productName,product->name),quantity,"price":priceAtPurchase,"unitCost":unitCostAtPurchase,"size":alphaSize}}`;

type Page<T> = (T & { _id: string })[];
export async function storeReport(input: unknown, includePricing = true) {
  await requireAdminAccess();
  const now = Date.now();
  const range = reportPeriod(input, now);
  const visits = visitSummary(range);
  const params = {
    since: range.previousStart,
    until: range.end,
    after: "",
    start:
      lagosDay(now - Math.max(14, range.days * 2 - 1) * 86400000) +
      "T00:00:00+01:00",
  };
  const first = await writeClient.fetch<{
    visits: Page<VisitRow>;
    orders: Page<TrafficData["orders"][number]>;
    interest: Page<TrafficData["interest"][number]>;
    catalogue: TrafficData["catalogue"];
  }>(
    `{
    "visits":${visitQuery},
    "interest":${interestQuery},
    "orders":${orderQuery},
    "catalogue":*[_type=="product"]{"key":_id,name,stock,customOnly,openOrders,price,catalogVisible,customizationEnabled,fabricRequiredMeters,"originalMaterialId":originalMaterial._ref,availableSizes,sizeStock,"categorySlug":category->slug.current}
  }`,
    params,
    read,
  );

  // A long reporting range must not be truncated at one Sanity response.
  async function consume<T>(
    query: string,
    page: Page<T>,
    accept: (row: T) => void,
  ) {
    let after = "";
    for (;;) {
      for (const row of page) accept(row);
      if (page.length < pageSize) break;
      const next = page.at(-1)!._id;
      if (!next || next <= after)
        throw new Error("Reporting cursor did not advance.");
      after = next;
      page = await writeClient.fetch<Page<T>>(
        query,
        { ...params, after },
        read,
      );
    }
  }
  const orders: TrafficData["orders"] = [],
    interest: TrafficData["interest"] = [];
  const [plans] = await Promise.all([
    includePricing ? currentPricing(first.catalogue) : [],
    consume(visitQuery, first.visits, visits.add),
    consume(orderQuery, first.orders, (row) => orders.push(row)),
    consume(interestQuery, first.interest, (row) => interest.push(row)),
  ]);
  const report = dashboard(
    { visits: visits.visits, orders, interest, catalogue: first.catalogue },
    now,
    range.days,
  );
  return { ...report, plans, range, audience: visits.result(report.daily) };
}

async function currentPricing(catalogue: TrafficData["catalogue"]) {
  const visible = catalogue.filter((p) => p.catalogVisible !== false);
  const sheet = await costSheet(
    visible.flatMap((p) =>
      p.originalMaterialId ? [p.key, p.originalMaterialId] : [p.key],
    ),
  );
  return visible
    .flatMap((p) => {
      const policy = garmentPolicy({ slug: p.categorySlug });
      const entry = sheet.get(p.key);
      const modes = policy.madeToOrder
        ? ["Tailored"]
        : policy.readyOnly || !p.customizationEnabled
          ? ["Ready"]
          : ["Ready", "Tailored"];
      return modes.map((mode) => {
        const tailored = mode === "Tailored";
        const cut =
          tailored && p.customizationEnabled && p.originalMaterialId
            ? pricedCut(
                entry,
                sheet.get(p.originalMaterialId),
                Math.round((p.fabricRequiredMeters ?? 0) * 100),
              )
            : null;
        const cost = tailored ? cut?.unitCost : entry?.readyUnitCost;
        const price = tailored ? cut?.price : p.price;
        const profit = price && cost != null ? price - cost : null;
        return {
          key: p.key,
          name: p.name || "Unnamed piece",
          mode,
          target: tailored ? (entry?.marginPercent ?? null) : null,
          cost: cost ?? null,
          price: price || null,
          profit,
          margin: profit != null && price ? (profit / price) * 100 : null,
          markup: profit != null && cost ? (profit / cost) * 100 : null,
        };
      });
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
