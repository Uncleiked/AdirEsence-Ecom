import { garmentPolicy } from "./garment-policy.ts";
export function lagosDay(when: number) {
  return new Date(when + 3600000).toISOString().slice(0, 10);
}
export type Visit = { day: string; views: number; clicks: number };
export type Sale = {
  createdAt: string;
  total: number;
  items: { productId: string; name: string; quantity: number; price: number }[];
  buyer: string;
  status: string;
};
export function insights(
  visits: Visit[],
  orders: Sale[],
  end = Date.now(),
  days = 14,
) {
  const daily = Array.from({ length: days }, (_, i) => ({
    day: lagosDay(end - i * 86400000),
    visitors: 0,
    clicks: 0,
    views: 0,
    sales: 0,
    total: 0,
  }));
  const products = new Map<
    string,
    { name: string; units: number; gross: number; buyers: Set<string> }
  >();
  for (const v of visits) {
    const d = daily.find((d) => d.day === v.day);
    if (!d) continue;
    d.visitors++;
    d.views += v.views || 0;
    d.clicks += v.clicks || 0;
  }
  for (const o of orders) {
    if (
      !["paid", "shipped", "delivered", "inventory_issue"].includes(o.status) ||
      !Number.isFinite(Date.parse(o.createdAt))
    )
      continue;
    const d = daily.find((d) => d.day === lagosDay(Date.parse(o.createdAt)));
    if (!d) continue;
    d.sales++;
    d.total += o.total || 0;
    for (const i of o.items || []) {
      const row = products.get(i.productId) || {
        name: i.name || "Archived piece",
        units: 0,
        gross: 0,
        buyers: new Set<string>(),
      };
      row.units += i.quantity || 0;
      row.gross += (i.quantity || 0) * (i.price || 0);
      if (o.buyer) row.buyers.add(o.buyer);
      products.set(i.productId, row);
    }
  }
  return {
    daily,
    products: [...products]
      .map(([key, v]) => ({ ...v, key, buyers: v.buyers.size }))
      .sort((a, b) => b.units - a.units),
  };
}

export type Interest = {
  productId: string;
  day: string;
  views: number;
  clicks: number;
  adds: number;
};
export type Catalogue = {
  categorySlug?: string | null;
  availableSizes?: string[] | null;
  sizeStock?: Record<string, number> | null;
  key: string;
  name: string;
  stock: number | null;
  customOnly?: boolean;
  openOrders?: boolean;
  price?: number;
};
export type TrafficData = {
  visits: Visit[];
  orders: Sale[];
  interest: Interest[];
  catalogue: Catalogue[];
};
export function windowDays(input: unknown) {
  const n = Number(input);
  return [7, 14, 30, 90].includes(n) ? n : 14;
}
const DAY = 86400000;
function period(
  { visits, orders, interest, catalogue }: TrafficData,
  end: number,
  days: number,
) {
  const { daily, products } = insights(visits, orders, end, days);
  const sales = new Map(products.map((p) => [p.key, p]));
  const catalog = new Map(catalogue.map((p) => [p.key, p]));
  const byDate = new Map(
    daily.map((d) => [
      d.day,
      { ...d, productViews: 0, productClicks: 0, adds: 0, units: 0, gross: 0 },
    ]),
  );
  const rows = new Map<
    string,
    { views: number; clicks: number; adds: number }
  >();
  for (const record of interest) {
    const d = byDate.get(record.day);
    if (!d) continue;
    const p = rows.get(record.productId) ?? { views: 0, clicks: 0, adds: 0 };
    p.clicks += record.clicks || 0;
    p.views += record.views || 0;
    p.adds += record.adds || 0;
    d.productClicks += record.clicks || 0;
    d.productViews += record.views || 0;
    d.adds += record.adds || 0;
    rows.set(record.productId, p);
  }
  const buyers = new Set<string>();
  const stages = { processing: 0, shipped: 0, delivered: 0, review: 0 };
  for (const order of orders) {
    if (
      !["paid", "shipped", "delivered", "inventory_issue"].includes(
        order.status,
      ) ||
      !Number.isFinite(Date.parse(order.createdAt))
    )
      continue;
    const d = byDate.get(lagosDay(Date.parse(order.createdAt)));
    if (!d) continue;
    if (order.buyer) buyers.add(order.buyer);
    stages[
      order.status === "paid"
        ? "processing"
        : order.status === "delivered"
          ? "delivered"
          : order.status === "shipped"
            ? "shipped"
            : "review"
    ]++;
    for (const item of order.items || []) {
      d.units += item.quantity || 0;
      d.gross += (item.quantity || 0) * (item.price || 0);
    }
  }
  const pieces = [...new Set([...rows.keys(), ...sales.keys()])]
    .map((key) => {
      const sale = sales.get(key),
        piece = catalog.get(key),
        traffic = rows.get(key);
      const policy = garmentPolicy({ slug: piece?.categorySlug });
      return {
        key,
        name: piece?.name || sale?.name || "Archived piece",
        units: sale?.units || 0,
        gross: sale?.gross || 0,
        buyers: sale?.buyers || 0,
        stock: policy.madeToOrder ? null : (piece?.stock ?? null),
        availability: !piece
          ? "Archived"
          : policy.madeToOrder
            ? "Made to order"
            : policy.top &&
                !(
                  piece.availableSizes?.length ||
                  (piece.availableSizes == null &&
                    Object.values(piece.sizeStock ?? {}).some((n) => n > 0))
                )
              ? "Check sizes"
              : !piece.price
                ? "No base price"
                : !policy.readyOnly && piece.customOnly && piece.openOrders
                  ? "Made to order"
                  : piece.stock
                    ? "In stock"
                    : "No stock",
        views: traffic?.views || 0,
        clicks: traffic?.clicks || 0,
        adds: traffic?.adds || 0,
      };
    })
    .sort(
      (a, b) => b.clicks - a.clicks || b.views - a.views || b.units - a.units,
    );
  const series = [...byDate.values()];
  const total = (field: Exclude<keyof (typeof series)[number], "day">) =>
    series.reduce((n, d) => n + d[field], 0);
  const revenue = total("total"),
    count = total("sales");
  return {
    daily: series,
    pieces,
    stages,
    totals: {
      visitors: total("visitors"),
      views: total("views"),
      clicks: total("clicks"),
      productClicks: total("productClicks"),
      productViews: total("productViews"),
      adds: total("adds"),
      orders: count,
      units: total("units"),
      paid: revenue,
      merchandise: total("gross"),
      average: count ? Math.round(revenue / count) : 0,
      buyers: buyers.size,
    },
  };
}
export function dashboard(data: TrafficData, now: number, days: number) {
  const current = period(data, now, days);
  const previous = period(data, now - days * DAY, days);
  const prior = new Map(previous.pieces.map((p) => [p.key, p]));
  const pieces = current.pieces.map((p) => ({
    ...p,
    priorClicks: prior.get(p.key)?.clicks || 0,
    priorUnits: prior.get(p.key)?.units || 0,
  }));
  // Compare full weeks to avoid projecting an incomplete day into the next week.
  const completed = insights([], data.orders, now - DAY, 14).daily;
  const last = completed.slice(0, 7),
    priorWeek = completed.slice(7);
  const sum = (rows: typeof completed, k: "sales" | "total") =>
    rows.reduce((n, d) => n + d[k], 0);
  const predict = (key: "sales" | "total") =>
    Math.round((sum(last, key) * 2 + sum(priorWeek, key)) / 3);
  const forecast =
    sum(last, "sales") >= 3 &&
    sum(priorWeek, "sales") >= 3 &&
    completed.filter((d) => d.sales).length >= 5
      ? { orders: predict("sales"), paid: predict("total") }
      : null;
  return { ...current, pieces, previous: previous.totals, forecast };
}
