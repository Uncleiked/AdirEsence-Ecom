import assert from "node:assert/strict";
import test from "node:test";
import { cutCm, customPrice } from "../lib/commerce/pricing.ts";
import {
  estimate,
  milestone,
  stepsFor,
  dispatchOptions,
} from "../lib/commerce/tracking.ts";
import {
  courierAddress,
  offers,
  parcelItems,
} from "../lib/commerce/terminal-rates.ts";

test("only courier addresses translate Gbagada aliases, retaining the neighbourhood", () => {
  const original = {
    country: "NG",
    state: "Lagos",
    line1: "12 Example Street",
    city: "Ifako-Gbagada",
  };
  for (const city of [
    "Ifako Gbagada",
    "Ifako-Gbagada",
    "Lagos Gbagada",
    "gbagada, Lagos",
  ]) {
    const out = courierAddress({ ...original, city });
    assert.equal(out.city, "Gbagada");
    assert.equal(
      out.line1,
      city.startsWith("Ifako")
        ? "12 Example Street, Ifako-Gbagada"
        : original.line1,
    );
    assert.deepEqual(courierAddress(out), out);
  }
  assert.equal(original.city, "Ifako-Gbagada");
  const detailed = "1 Example Street, Ifako Gbagada";
  assert.equal(
    courierAddress({ ...original, line1: detailed }).line1,
    detailed,
  );
  for (const city of ["Ifako", "Ifako-Ijaiye", "Ibeju Lekki", "Lagos Island"]) {
    assert.equal(courierAddress({ ...original, city }).city, city);
  }
  assert.equal(
    courierAddress({ ...original, state: "Ogun" }).city,
    original.city,
  );
  assert.equal(
    courierAddress({ ...original, country: "GH" }).city,
    original.city,
  );
  assert.equal(
    courierAddress({ ...original, state: "FCT Abuja", city: "Abuja" }).state,
    "Abuja",
  );
});

test("temporary Terminal quotes can price checkout but never identify a saved pickup", () => {
  const preview = {
    id: "rate_123Abc",
    amount: 2500.2,
    carrier_name: "Test Carrier",
    currency: "NGN",
    pickup_options: [{ type: "pickup" }],
    delivery_eta: 1440,
  };
  const rows = [
    preview,
    { ...preview, id: "wrong" },
    { ...preview, id: undefined },
    { ...preview, rate_id: "" },
    { ...preview, currency: "USD" },
    { ...preview, dropoff_required: true },
    { ...preview, pickup_options: [{ type: "dropoff" }] },
  ];
  const priced = offers(rows);
  assert.equal(priced.length, 1);
  assert.equal(priced[0].fee, 2501);
  assert.equal(priced[0].rateId, undefined);
  assert.deepEqual(offers(rows, true), []);
  const [saved] = offers([{ ...preview, rate_id: "RT-real" }], true);
  assert.equal(saved.service, priced[0].service);
  assert.equal(saved.rateId, "RT-real");
});

test("bundle price scales with consumption, fixed costs stay private, incomplete prices fail closed", () => {
  const style = { yards: 3, tailoring: 5000, packaging: 1000, profit: 7000 };
  const batch = { bundleYards: 6, bundlePrice: 24000 };
  assert.equal(cutCm(3), 274);
  assert.equal(customPrice(style, batch, 274), 25000);
  assert.equal(customPrice({ ...style, yards: 4 }, batch), 29000);
  assert.equal(customPrice(style, { ...batch, bundlePrice: 36000 }), 31000);
  assert.equal(customPrice(style, undefined), null);
  assert.equal(customPrice(style, batch, 251), null);
  assert.equal(customPrice(style, { ...batch, bundleYards: 0 }), null);
  assert.equal(customPrice({ ...style, profit: -2 }, batch), null);
});
test("ready, custom and mixed customer journeys expose one tailoring step only", () => {
  const ready = { fulfilment: "ready" },
    custom = { fulfilment: "custom" };
  const path = ["paid", "packing", "packed", "shipped", "nearby", "delivered"];
  assert.deepEqual(stepsFor({ items: [ready] }), path);
  for (const items of [
    [custom],
    [ready, custom],
    [ready, { customization: {} }],
  ]) {
    assert.deepEqual(stepsFor({ items }), ["paid", "queued", ...path.slice(1)]);
    for (const tailoringStage of ["queued", "cutting", "sewing", "ready"])
      assert.equal(
        milestone({ status: "paid", items, tailoringStage }),
        "queued",
      );
  }
  assert.deepEqual(
    dispatchOptions({
      terminalShipmentId: "SH-1",
      status: "paid",
      packageStage: "packed",
    }),
    ["packed"],
  );
  assert.ok(
    !dispatchOptions({
      terminalShipmentId: "SH-1",
      status: "shipped",
    }).includes("cancelled"),
  );
  assert.equal(
    estimate({
      createdAt: "2026-01-02T11:00:00Z",
      items: [custom],
      workingDays: true,
      customMin: 5,
      customMax: 7,
      deliveryDays: 2,
    }),
    "11 Jan – 15 Jan",
  );
});
test("only available NGN pickup options compete, including priority charges and remote area disclosures", () => {
  const base = {
    rate_id: "RT-1",
    amount: 6300.2,
    currency: "NGN",
    carrier_name: "Express",
    delivery_eta: 2700,
  };
  const quote = offers([
    base,
    { ...base, currency: "USD" },
    { ...base, used: true },
    { ...base, dropoff_required: true },
    { ...base, amount: null },
    {
      ...base,
      pickup_options: [{ type: "dropoff" }, { type: "scheduled_pickup" }],
    },
    {
      ...base,
      amount: 4300,
      pickup_options: [
        { type: "priority_pickup", amount: 1200, currency: "NGN" },
      ],
      metadata: { remote_area: { amount: 200, collection_required: true } },
    },
  ]);
  assert.equal(quote.length, 2);
  assert.equal(quote[0].fee, 5500);
  assert.equal(quote[1].fee, 6301);
  assert.equal(quote[0].days, 2);
  assert.match(quote[0].description, /Remote fee included/);
});
test("oversized and unweighed bags pause checkout, stored weight and value are used", () => {
  const line = {
    name: "Trousers",
    unitPrice: 25000,
    quantity: 2,
    shippingGrams: 500,
  };
  assert.equal(parcelItems([line], 999), null);
  assert.equal(
    parcelItems([{ ...line, shippingGrams: undefined }], 5000),
    null,
  );
  assert.equal(parcelItems([line], 1000)?.[0].value, 50000);
  assert.equal(parcelItems([line], 1000)?.[0].weight, 0.5);
});
