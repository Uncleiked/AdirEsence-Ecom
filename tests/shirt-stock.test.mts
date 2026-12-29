import { test } from "node:test";
import assert from "node:assert/strict";
import { garmentPolicy } from "../lib/commerce/garment-policy.ts";
import { listedSizes, originalCapacity } from "../lib/customization/fabrics.ts";
import { purchaseOptions, shirtLabel } from "../lib/customization/purchase.ts";
import {
  categoryHighlights,
  filterCollection,
} from "../lib/commerce/collection.ts";
import { shirtStockIssue, lowShirtSizes } from "../lib/commerce/shirt-stock.ts";
import { needsHeight, isTailored } from "../lib/commerce/stock.ts";
import { purchaseSizing } from "../lib/sizing/garment-sizing.ts";

const mixed = {
  _id: "sun",
  slug: "sun",
  color: "multicolour",
  price: 19500,
  category: { slug: "shirts" },
  hasPhoto: true,
  availableSizes: ["L"],
  sizeStock: { sizeL: 4 },
  stock: 4,
};
const red = {
  ...mixed,
  _id: "red",
  slug: "red",
  shirtOriginalId: "sun",
  color: "red",
  availableSizes: ["S", "XL"],
  sizeStock: { sizeS: 1, sizeXL: 0 },
  stock: 1,
};
test("only counted sizes on this particular photographed shirt are offered", () => {
  assert.equal(shirtLabel(mixed), "Original");
  assert.equal(shirtLabel(red), "Red");
  assert.deepEqual(listedSizes(red), ["S"]);
  assert.equal(originalCapacity(red, "L"), 0);
  assert.equal(originalCapacity({ ...red, hasPhoto: false }, "S"), 0);
  assert.equal(originalCapacity({ ...red, catalogVisible: false }, "S"), 0);
  assert.equal(originalCapacity({ ...red, sizeStock: null }, "S"), 0);
  assert.equal(originalCapacity({ ...mixed, sizeStock: null }, "L"), 4);
  assert.equal(
    originalCapacity({ ...mixed, availableSizes: [], sizeStock: null }, "L"),
    0,
  );
  const bag = [{ productId: "red", quantity: 1, alphaSize: "S" }];
  assert.equal(
    purchaseOptions(red, [], bag, true, true, undefined, "S").current
      ?.remaining,
    0,
  );
  assert.equal(
    purchaseOptions(mixed, [], bag, true, true, undefined, "L").current
      ?.remaining,
    4,
  );
  assert.deepEqual(
    filterCollection([mixed, red], () => [], {
      colour: "red",
      readyOnly: true,
    }).map((p) => p._id),
    ["red"],
  );
});
test("round necks are ready, shirt dresses and corset tops require a tailor", () => {
  for (const slug of [
    "round neck",
    "round-necks",
    "roundneck",
    "roundneck-shirts",
    "t-shirt",
    "tee",
    "shirts",
    "crew-necks",
  ]) {
    const p = { ...red, category: { slug }, customOnly: true };
    assert.equal(garmentPolicy(p.category).shirt, true, slug);
    assert.equal(purchaseSizing(p.category), "alpha");
    assert.equal(isTailored(p, true), false);
    assert.equal(needsHeight(p, null), false);
  }
  for (const slug of ["corsets", "corset-top", "shirt-dress", "two-piece"]) {
    const p = { ...red, category: { slug } };
    assert.ok(needsHeight(p, null));
    assert.equal(originalCapacity(p, "S"), 0);
  }
});
test("low size report distinguishes a sold size from a size never offered", () => {
  const many = {
    ...red,
    categorySlug: "shirts",
    sizeStock: { ...red.sizeStock, sizeM: 25 },
    stock: 26,
    availableSizes: ["M", "XL", "S"],
  };
  assert.equal(shirtStockIssue(many), null);
  assert.deepEqual(lowShirtSizes(many), ["S × 1", "XL × 0"]);
  assert.deepEqual(lowShirtSizes({ ...many, categorySlug: "corsets" }), []);
  assert.ok(shirtStockIssue({ ...many, stock: 28 }));
  assert.ok(shirtStockIssue({ ...many, sizeStock: null }));
  assert.ok(shirtStockIssue({ ...many, availableSizes: ["XL"] }));
});
test("all pieces chooses one per category and preserves full filter results", () => {
  const corset = {
    ...mixed,
    _id: "corset",
    slug: "corset",
    category: { slug: "corsets" },
  };
  const all = filterCollection([red, corset, mixed], () => []);
  assert.deepEqual(
    categoryHighlights(all).map((p) => p._id),
    ["corset", "sun"],
  );
  assert.deepEqual(
    categoryHighlights(all, new Set(["red"])).map((p) => p._id),
    ["red", "corset"],
  );
  assert.equal(all.length, 3);
  const stale = filterCollection([{ ...mixed, stock: 0 }, red], () => []);
  assert.equal(categoryHighlights(stale, new Set(["sun"]))[0]._id, "red");
});
