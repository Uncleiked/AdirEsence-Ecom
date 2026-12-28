import assert from "node:assert/strict";
import test from "node:test";
import { cutCm, customPrice } from "../lib/commerce/pricing.ts";
import {
  estimate,
  milestone,
  stepsFor,
  dispatchOptions,
} from "../lib/commerce/tracking.ts";
import { offers, parcelItems } from "../lib/commerce/terminal-rates.ts";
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
