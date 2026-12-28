import { dashboard, windowDays } from "../lib/commerce/insights.ts";
import { rateSchema, distanceFare } from "../lib/commerce/delivery.ts";
import {
  currentStep,
  dispatchOptions,
  dispatchUpdate,
  stepsFor,
  distanceMetres,
  riderStatus,
} from "../lib/commerce/tracking.ts";
import { unzipSync, strFromU8 } from "fflate";
import { workbook } from "../lib/commerce/workbook.ts";
import { describeFabric } from "../lib/customization/fabrics.ts";
import { fabricSelectionSchema } from "../lib/validation/checkout.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { collections } from "../lib/commerce/categories.ts";
import {
  purchaseSizing,
  createCartLineId,
} from "../lib/sizing/garment-sizing.ts";
import {
  checkoutItemsSchema,
  checkoutRequestSchema,
} from "../lib/validation/checkout.ts";
import {
  available,
  needsHeight,
  consumeSizes,
  validHeight,
} from "../lib/commerce/stock.ts";
import {
  calculateQuote,
  defaults,
  validateDestination,
} from "../lib/commerce/delivery.ts";
import { insights, lagosDay } from "../lib/commerce/insights.ts";
import { estimate } from "../lib/commerce/tracking.ts";
import { planOrderInventory } from "../lib/payments/inventory-plan.ts";
import {
  gatewayFields,
  gatewayReceiptSchema,
  readCheckoutSnapshot,
  paystackReturnedMetadataSchema,
} from "../lib/payments/paystack-validation.ts";
import { assessCartAvailability } from "../lib/customization/cart-availability.ts";
const address = {
  name: "Test Customer",
  email: "tester@example.com",
  phone: "+2348000000000",
  country: "NG",
  state: "Lagos",
  line1: "12 Test Street",
  city: "Ifako-Gbagada",
  postcode: "100000",
};
const product = {
  _id: "p",
  name: "Trousers",
  stock: 4,
  sizeStock: { sizeM: 1, sizeL: 3 },
  _rev: "v1",
  price: 60000,
};
const line = {
  productId: "p",
  quantity: 1,
  alphaSize: "M" as const,
  unitPrice: 60000,
  name: "Trousers",
};
test("family navigation keeps unstocked categories and leaves dresses independent", () => {
  const menu = collections(
    ["trousers", "gowns", "jorts", "ties", "corsets"].map((slug) => ({
      slug,
      title: slug,
      _id: slug,
    })),
  );
  assert.deepEqual(
    menu.map((x) => x.slug),
    ["bottoms", "tops", "accessories", "gowns"],
  );
  assert.deepEqual(
    menu[0].children.map((c) => c.slug),
    ["trousers", "skirts", "shorts", "jorts"],
  );
  assert.ok(menu[2].children.some((c) => c.slug === "caps"));
  for (const slug of [
    "trousers",
    "jorts",
    "shorts",
    "skirts",
    "shirts",
    "t-shirts",
    "corsets",
    "jumpsuits",
  ])
    assert.equal(purchaseSizing({ slug }), "alpha");
  assert.equal(
    purchaseSizing({ slug: "skirts", sizingMode: "skirt" }),
    "alpha",
  );
  assert.equal(purchaseSizing({ slug: "ties" }), "none");
  assert.equal(purchaseSizing({ slug: "shirts", sizingMode: "none" }), "alpha");
});
test("height is per piece, integral and required for both custom paths", () => {
  assert.ok(needsHeight({ customOnly: true }, undefined));
  assert.ok(needsHeight({}, {}));
  assert.ok(!needsHeight({}, undefined));
  const rows = [160, 183].map((heightCm) => ({
    productId: "p",
    name: "Trousers",
    quantity: 1,
    price: 60000,
    alphaSize: "M",
    heightCm,
    lineId: createCartLineId("p", undefined, "M", undefined, heightCm),
  }));
  assert.equal(checkoutItemsSchema.parse(rows).length, 2);
  for (const heightCm of [0, 75, 160.5, 260])
    assert.equal(validHeight(heightCm), false);
  assert.equal(
    checkoutItemsSchema.safeParse([{ ...rows[0], heightCm: 181 }]).success,
    false,
  );
  assert.equal(
    checkoutRequestSchema.safeParse({
      items: rows,
      address: { ...address, country: "US" },
    }).success,
    false,
  );
});
test("height cannot bypass size capacity, and different sizes debit one revision", () => {
  const m = { ...line, lineId: "one" };
  const l = { ...line, lineId: "two", alphaSize: "L" };
  assert.equal(available(product, "S"), 0);
  assert.equal(consumeSizes(product, [m, m]), null);
  assert.equal(
    assessCartAvailability([m, { ...m, lineId: "three" }], [product], [])[0]
      .exceedsStock,
    true,
  );
  assert.equal(
    assessCartAvailability([m, l], [product], [])[0].exceedsStock,
    false,
  );
  assert.equal(planOrderInventory([m, m], [product], []).products.length, 0);
  assert.deepEqual(planOrderInventory([m, l], [product], []).products, [
    { id: "p", revision: "v1", stock: 2, sizeStock: { sizeM: 0, sizeL: 2 } },
  ]);
});
test("made to order without a slot limit never consumes finished stock", () => {
  const custom = {
    _id: "p",
    _rev: "rev",
    stock: 0,
    customOnly: true,
    openOrders: true,
  };
  assert.ok(available(custom, "M") > 0);
  assert.deepEqual(planOrderInventory([line], [custom], []), {
    products: [],
    materials: [],
    shortages: [],
  });
  assert.equal(available({ ...custom, openOrders: false }, "M"), 0);
});
test("quotes use route, area and explicit Lagos estimates, then state and African overrides", () => {
  const r = {
    ...defaults,
    rates: [
      { zone: "NG", fee: 1000, days: 0 },
      { zone: "Africa", fee: 2000, days: 0 },
      { zone: "GH", fee: 5500, days: 3 },
      { zone: "Rivers", fee: 3500, days: 1 },
    ],
  };
  assert.equal(calculateQuote(address, r, 5.1)?.fee, 2800);
  assert.equal(calculateQuote(address, r)?.fee, 2000);
  assert.equal(
    calculateQuote(
      { ...address, line1: "1 Victoria Island Road", city: "Ikeja" },
      r,
    )?.fee,
    4000,
  );
  assert.equal(
    calculateQuote(
      { ...address, city: "Elsewhere", line1: "10 Lekki Road" },
      r,
    ),
    null,
  );
  assert.equal(calculateQuote({ ...address, city: "Lekki" }, r)?.fee, 6400);
  assert.equal(
    calculateQuote({ ...address, city: "Ibeju-Lekki" }, r)?.fee,
    15000,
  );
  assert.equal(
    calculateQuote({ ...address, city: "Lekki Epe Expressway" }, r),
    null,
  );
  assert.equal(calculateQuote(address, r, 251), null);
  assert.equal(calculateQuote(address, r, 0.5)?.fee, 2000);
  assert.equal(
    calculateQuote({ ...address, city: "Ajah" }, r, 40.3)?.fee,
    9800,
  );
  assert.equal(calculateQuote({ ...address, state: "Kano" }, r)?.fee, 1000);
  assert.equal(calculateQuote({ ...address, state: "Rivers" }, r)?.fee, 3500);
  assert.equal(calculateQuote({ ...address, country: "GH" }, r)?.days, 3);
  assert.equal(calculateQuote({ ...address, country: "KE" }, r)?.fee, 2000);
  assert.equal(calculateQuote({ ...address, country: "GB" }, r), null);
  assert.ok(validateDestination({ ...address, state: "Other" }));
});
test("payment metadata and tracking preserve custom fit and additional transit", () => {
  const returned = paystackReturnedMetadataSchema.parse({
    version: "4",
    clerkUserId: "clerk",
    userEmail: address.email,
    sanityCustomerId: "c",
    address,
    expectedAmountKobo: "6200000",
    deliveryDays: "2",
    shippingFee: "2000",
    serviceCharge: "0",
    items: [
      { ...line, fulfilment: "custom", heightCm: "155", colour: "Black" },
    ],
  });
  assert.equal(returned.items[0].heightCm, 155);
  assert.equal(
    estimate({ ...returned, createdAt: "2026-01-01T00:00:00Z" }),
    "10 Jan – 17 Jan",
  );
  assert.equal(estimate({ createdAt: "2026-01-01T00:00:00Z" }), "4 Jan");
  assert.equal(estimate({ status: "delivered" }), "Delivered");
});
test("Lagos day boundaries, buyer deduplication and cancelled orders", () => {
  const end = Date.parse("2026-12-27T23:30:00Z");
  const day = lagosDay(end);
  assert.equal(day, "2026-12-28");
  const order = {
    createdAt: new Date(end).toISOString(),
    buyer: "a",
    status: "paid",
    total: 61000,
    items: [{ ...line, price: 60000 }],
  };
  const result = insights(
    [{ day, views: 3, clicks: 6 }],
    [order, order, { ...order, status: "cancelled" }],
    end,
  );
  assert.deepEqual(result.daily[0], {
    day,
    visitors: 1,
    views: 3,
    clicks: 6,
    sales: 2,
    total: 122000,
  });
  assert.equal(result.products[0].buyers, 1);
  assert.equal(result.products[0].units, 2);
});

test("Paystack receives a short receipt and fulfilment only reads the original private checkout", () => {
  const snapshot = {
    version: 4 as const,
    userEmail: address.email,
    clerkUserId: "clerk",
    sanityCustomerId: "cust",
    items: [{ ...line, heightCm: 164 }],
    expectedAmountKobo: 6200000,
    address,
    shippingFee: 2000,
    serviceCharge: 0,
  };
  const receipt = gatewayFields(snapshot);
  assert.deepEqual(receipt, {
    version: 5,
    expectedAmountKobo: 6200000,
    clerkUserId: "clerk",
  });
  const metadata = gatewayReceiptSchema.parse({
    ...receipt,
    version: "5",
    expectedAmountKobo: "6200000",
    address: "ignored",
    items: [],
  });
  const payment = {
    amount: 6200000,
    customer: { email: address.email },
    metadata,
  };
  const json = JSON.stringify(snapshot);
  assert.equal(readCheckoutSnapshot(json, payment).items[0].heightCm, 164);
  assert.throws(() => readCheckoutSnapshot(json, { ...payment, amount: 2 }));
  assert.throws(() =>
    readCheckoutSnapshot(json, {
      ...payment,
      customer: { email: "other@example.com" },
    }),
  );
  assert.throws(() =>
    readCheckoutSnapshot(json, {
      ...payment,
      metadata: { ...metadata, clerkUserId: "other" },
    }),
  );
});

test("a stocked colour added from admin can be paid for without a texture photo", () => {
  const selection = describeFabric(
    {
      _id: "m",
      _rev: "r",
      colorHex: "#663322",
      colorName: "Brown",
      stockMeters: 7,
      name: "Tied cotton",
      enabled: true,
      pattern: {
        _id: "f",
        enabled: true,
        slug: "tied",
        name: "Tied",
        textureUrl: null,
      },
    },
    { _id: "p", customizationEnabled: true, fabricRequiredMeters: 1.75 },
  );
  assert.equal(selection.textureUrl, undefined);
  assert.equal(fabricSelectionSchema.parse(selection).fabricUsageCm, 175);
});

test("Lagos settings handle legacy configs, override estimates and reject ambiguous edits", () => {
  const legacy = rateSchema.parse({
    origin: defaults.origin,
    base: 2200,
    perKm: 250,
    areas: [{ area: "Ikeja", km: 13 }],
    rates: [],
    fallback: 5000,
  });
  assert.equal(legacy.minimum, 2000);
  assert.equal(distanceFare(legacy, 13.7).fee, 5700);
  assert.equal(calculateQuote({ ...address, city: "Unlisted" }, legacy), null);
  assert.equal(
    calculateQuote({ ...address, city: "Unlisted" }, legacy, 26)?.fee,
    8700,
  );
  assert.equal(
    rateSchema.safeParse({ ...defaults, customMax: 4 }).success,
    false,
  );
  assert.equal(
    rateSchema.safeParse({
      ...defaults,
      areas: [
        { area: "Ifako Gbagada", km: 3 },
        { area: "ifako-gbagada", km: 4 },
      ],
    }).success,
    false,
  );
  assert.match(
    calculateQuote({ ...address, city: "Lekki Phase 1" }, defaults)
      ?.calculation || "",
    /₦1,600 dispatch \+ 24 km × ₦200 = ₦6,400/,
  );
});
test("tailoring precedes packing and only dispatched orders can be completed", () => {
  const ready = { status: "paid", items: [{ fulfilment: "ready" }] };
  const custom = {
    ...ready,
    items: [...ready.items, { fulfilment: "custom" }],
  };
  assert.ok(!stepsFor(ready).includes("queued"));
  assert.equal(currentStep(custom), "queued");
  assert.ok(!dispatchOptions(custom).includes("packing"));
  assert.ok(
    dispatchOptions({ ...custom, tailoringStage: "ready" }).includes("packing"),
  );
  assert.equal(currentStep(dispatchUpdate(ready, "packing")), "packing");
  assert.throws(() => dispatchUpdate(ready, "delivered"));
  assert.throws(() => dispatchUpdate({ status: "unpaid" }, "paid"));
  assert.equal(
    currentStep(dispatchUpdate({ status: "shipped" }, "nearby")),
    "nearby",
  );
  assert.equal(
    currentStep(dispatchUpdate({ status: "shipped" }, "delivered")),
    "delivered",
  );
  assert.deepEqual(dispatchOptions({ status: "delivered" }), []);
  assert.equal(
    estimate({
      ...custom,
      createdAt: "2026-01-01T00:00:00Z",
      customMin: 5,
      customMax: 8,
      deliveryDays: 1,
    }),
    "7 Jan – 10 Jan",
  );
});
test("arrival estimates expire, GPS proximity uses real coordinates and manual updates count down", () => {
  const now = Date.now(),
    at = new Date(now).toISOString();
  const metres = distanceMetres(
    { lat: 6.55, lng: 3.4 },
    { lat: 6.553, lng: 3.4 },
  );
  assert.ok(metres > 320 && metres < 350);
  const fix = { at, metres, nearby: false };
  assert.equal(riderStatus(fix, now)?.nearby, true);
  assert.equal(riderStatus({ ...fix, metres: 1200 }, now)?.nearby, false);
  assert.equal(riderStatus(fix, now + 121000), null);
  assert.equal(
    riderStatus({ at, minutes: 12, nearby: false }, now + 120000)?.minutes,
    10,
  );
  assert.equal(
    riderStatus({ at, minutes: 12, nearby: false }, now + 601000),
    null,
  );
});
test("demand rankings include pieces with clicks but no sales, compare windows and decline sparse predictions", () => {
  const now = Date.parse("2026-12-24T14:00:00Z");
  const day = (i: number) => lagosDay(now - i * 86400000);
  const order = (i: number) => ({
    createdAt: day(i) + "T12:00:00Z",
    buyer: "buyer",
    status: "paid",
    total: 6600,
    items: [{ productId: "one", name: "Piece", quantity: 2, price: 3000 }],
  });
  const data = {
    orders: [order(1), order(8), { ...order(2), status: "cancelled" }],
    catalogue: [{ key: "two", name: "Popular", stock: 0, price: 0 }],
    visits: [],
    interest: [
      { day: day(1), productId: "two", views: 10, clicks: 9, adds: 1 },
      { day: day(8), productId: "two", views: 4, clicks: 3, adds: 0 },
    ],
  };
  const result = dashboard(data, now, 7);
  assert.equal(result.pieces[0].name, "Popular");
  assert.equal(result.pieces[0].units, 0);
  assert.equal(result.pieces[0].priorClicks, 3);
  assert.equal(result.pieces[1].priorUnits, 2);
  assert.equal(result.totals.paid, 6600);
  assert.equal(result.previous.orders, 1);
  assert.equal(result.totals.merchandise, 6000);
  assert.equal(result.totals.adds, 1);
  assert.equal(result.forecast, null);
  const enough = dashboard(
    { ...data, orders: Array.from({ length: 14 }, (_, i) => order(i + 1)) },
    now,
    7,
  );
  assert.deepEqual(enough.forecast, { orders: 7, paid: 46200 });
  assert.equal(windowDays("-20"), 14);
});
test("Excel exports keep numbers numeric, escape XML, and never execute cell formulas", () => {
  const result = unzipSync(
    workbook([
      {
        name: "Sales & clicks",
        rows: [
          ["Product", "Paid"],
          ['=HYPERLINK("url")<&', 6400],
        ],
      },
      { name: "Stock", rows: [["Sizes"]] },
    ]),
  );
  assert.match(strFromU8(result["xl/workbook.xml"]), /Sales &amp; clicks/);
  const sheet = strFromU8(result["xl/worksheets/sheet1.xml"]);
  assert.match(sheet, /t="inlineStr"><is><t xml:space="preserve">=HYPERLINK/);
  assert.ok(!sheet.includes("<f>"));
  assert.match(sheet, /&lt;&amp;/);
  assert.match(sheet, /<v>6400<\/v>/);
  assert.ok(result["xl/worksheets/sheet2.xml"]);
});
