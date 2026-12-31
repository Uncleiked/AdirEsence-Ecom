import { test } from "node:test";
import assert from "node:assert/strict";
import {
  customCut,
  pricedCut,
  styleFromForm,
} from "../lib/commerce/pricing.ts";
import { dashboard, type Sale } from "../lib/commerce/insights.ts";
import {
  safeFormError,
  FormInputError,
} from "../lib/commerce/action-feedback.ts";
import { collectionMeta } from "../lib/commerce/shop-search.ts";

const style = { yards: 3, tailoring: 3500, packaging: 500, marginPercent: 20 };
const bundle = { bundleYards: 6, bundlePrice: 12000 };
test("gross margin uses the selling price, scales with the cut and keeps costs private", () => {
  const cut = pricedCut(style, bundle)!;
  assert.equal(cut.price, 12500);
  assert.equal(cut.margin, 20);
  assert.equal(cut.markup, 25);
  assert.equal(cut.profitNaira, 2500);
  assert.deepEqual(customCut(style, bundle, undefined, "2XL"), {
    usageYards: 4,
    usageCm: 366,
    price: 15000,
  });
  assert.equal(customCut(style, bundle, undefined, "5XL")?.price, 17500);
  assert.equal(pricedCut({ ...style, marginPercent: 0 }, bundle)?.price, 10000);
  assert.equal(
    pricedCut({ ...style, marginPercent: 33.33 }, bundle)?.price,
    14999,
  );
  for (const marginPercent of [100, 101, -1, 1.111, NaN, Infinity])
    assert.equal(pricedCut({ ...style, marginPercent }, bundle), null);
  assert.equal(
    pricedCut({ ...style, marginPercent: 99.99, tailoring: 50000 }, bundle),
    null,
  );
  assert.equal(
    pricedCut({ ...style, marginPercent: null, profit: 2000 }, bundle)?.price,
    12000,
  );
});
test("failure messages describe fields and conflicts without exposing server errors", () => {
  const f = new FormData();
  for (const [k, v] of Object.entries(style)) f.set(k, String(v));
  f.set("marginPercent", "100");
  assert.throws(
    () => styleFromForm(f),
    (err) => /gross margin/.test(safeFormError(err).message),
  );
  assert.match(safeFormError({ statusCode: 409 }).message, /reload/);
  assert.doesNotMatch(
    safeFormError(new Error("private detail")).message,
    /private detail/,
  );
  assert.deepEqual(safeFormError(new FormInputError("Check the colour.")), {
    ok: false,
    message: "Check the colour.",
  });
});
test("weighted gross profit excludes shipping, unknown costs and orders under review", () => {
  const now = Date.parse("2026-12-30T15:00Z");
  const order: Sale = {
    createdAt: new Date(now).toISOString(),
    status: "paid",
    total: 30000,
    shippingFee: 5000,
    buyer: "customer",
    items: [
      {
        productId: "sku",
        name: "Cargo",
        quantity: 2,
        price: 12500,
        unitCost: 10000,
        size: "L",
      },
    ],
  };
  const old = {
    ...order,
    createdAt: new Date(now - 7 * 86400000).toISOString(),
  };
  const other = {
    ...order,
    total: 11000,
    items: [
      {
        ...order.items[0],
        price: 6000,
        quantity: 1,
        unitCost: 7000,
        size: "S",
      },
    ],
  };
  const unknown = { ...order, items: [{ ...order.items[0], unitCost: null }] };
  const { profitability: p, previousProfit: prior } = dashboard(
    {
      orders: [
        order,
        old,
        other,
        unknown,
        { ...order, status: "inventory_issue" },
        { ...order, status: "cancelled" },
      ],
      visits: [],
      interest: [],
      catalogue: [],
    },
    now,
    7,
  );
  assert.equal(p.cost, 27000);
  assert.equal(p.profit, 4000);
  assert.equal(p.coveredRevenue, 31000);
  assert.equal(p.margin, (100 * 4000) / 31000);
  assert.equal(p.markup, (100 * 4000) / 27000);
  assert.equal(p.missing, 2);
  assert.equal(p.repeatBuyers, 1);
  assert.equal(p.review, 1);
  assert.equal(p.shipping, 15000);
  assert.equal(p.products[0].profit, 4000);
  assert.ok(p.sizes.some((r) => r.name === "S" && r.profit === -1000));
  assert.equal(prior.margin, 20);
  const blank = dashboard(
    { orders: [unknown], visits: [], interest: [], catalogue: [] },
    now,
    7,
  ).profitability;
  assert.equal(blank.margin, null);
  assert.equal(blank.profit, null);
});
test("only curated shop routes with results are indexing candidates", () => {
  assert.equal(
    collectionMeta({ category: "gowns" }).path,
    "/shop?category=gowns",
  );
  assert.equal(collectionMeta({ view: "all" }).index, true);
  assert.equal(collectionMeta({ category: "gowns" }, false).index, false);
  for (const params of [
    { q: "red" },
    { category: "toString" },
    { category: "abc" },
    { category: "shirts", sort: "price" },
    { minPrice: "1" },
  ])
    assert.equal(collectionMeta(params).index, false);
});
