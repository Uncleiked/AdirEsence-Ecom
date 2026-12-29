import { filterCollection } from "../lib/commerce/collection.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { garmentPolicy, fixedDesign } from "../lib/commerce/garment-policy.ts";
import { isTailored, needsHeight } from "../lib/commerce/stock.ts";

import { purchaseSizing, ALPHA_SIZES } from "../lib/sizing/garment-sizing.ts";
import { customCut } from "../lib/commerce/pricing.ts";
import {
  purchaseOptions,
  listingOffer,
} from "../lib/customization/purchase.ts";
import {
  resolveFabricSelection,
  describeFabric,
  originalCapacity,
  type FabricMaterial,
} from "../lib/customization/fabrics.ts";
import { planOrderInventory } from "../lib/payments/inventory-plan.ts";
const style = { yards: 3, tailoring: 5000, packaging: 1000, profit: 7000 };
const bundle = { bundlePrice: 24000, bundleYards: 6 };
const roll: FabricMaterial = {
  _id: "green",
  _rev: "one",
  colorName: "Green",
  colorHex: "#126220",
  name: "Stone resist / Green",
  stockMeters: 5.49,
  enabled: true,
  pattern: {
    _id: "stone",
    enabled: true,
    name: "Stone resist",
    slug: "stone",
    textureUrl: null,
  },
  cuts: Object.fromEntries(
    ALPHA_SIZES.map((s) => [s, customCut(style, bundle, 274, s)]),
  ),
};
const dye = { ...roll, _id: "blue", colorName: "Blue", colorHex: "#0000ff" };
const colours = [roll, dye];
const item = {
  _id: "cargo",
  name: "Forest Adire Cargo Trousers",
  color: "green",
  previewPatternId: "stone",
  originalMaterialId: "green",
  price: 60000,
  stock: 9,
  customizationEnabled: true,
  fabricRequiredMeters: 2.74,
  category: { slug: "trousers" },
};
const pick = { patternId: "stone", colourId: "blue" };
test("tops show only listed stock and cannot be cut from cloth, including legacy unlimited flags", () => {
  for (const slug of ["t-shirts", "tops", "round-necks", "shirts"]) {
    const p = {
      ...item,
      category: { slug },
      customOnly: true,
      openOrders: true,
      stock: 1,
      hasPhoto: true,
      sampleSize: "XL",
    };
    assert.equal(listingOffer(p).price, null);
    assert.deepEqual(purchaseOptions(p, colours, [], true, true).options, []);
    const ready = { ...p, availableSizes: ["L"] };
    const state = purchaseOptions(
      ready,
      colours,
      [],
      true,
      true,
      undefined,
      "L",
    );
    assert.deepEqual(
      state.options.map((o) => o.size),
      ["L"],
    );
    assert.equal(state.current?.kind, "ready");
    assert.equal(state.current?.remaining, 1);
    assert.equal(originalCapacity(ready, "XL"), 0);
    assert.equal(state.group.colours.length, 1);
    assert.throws(
      () =>
        resolveFabricSelection(
          ready,
          describeFabric(dye, p),
          colours,
          274,
          "L",
        ),
      /unavailable/,
    );
    const sold = purchaseOptions(
      { ...ready, stock: 0 },
      colours,
      [],
      true,
      true,
      undefined,
      "L",
    );
    assert.equal(sold.group.available, false);
    if (garmentPolicy(p.category).shirt) {
      assert.deepEqual(sold.options, []);
      assert.equal(sold.current, undefined);
    } else assert.equal(sold.current?.kind, "unavailable");
  }
});
test("trousers and every set use priced fabric including the photographed colour", () => {
  for (const slug of [
    "corsets",
    "trousers",
    "jumpsuits",
    "gowns",
    "shirt-dress",
    "men-two-piece",
    "two-pieces",
    "unisex-two-piece",
    "women-two-piece",
  ]) {
    const p = { ...item, category: { slug } };
    assert.equal(garmentPolicy(p.category).madeToOrder, true, slug);
    assert.equal(purchaseSizing(p.category), "alpha");
    assert.equal(needsHeight(p, undefined), true);
    assert.equal(originalCapacity(p, "L"), 0);
    assert.equal(
      purchaseOptions(p, [], [], true, true, undefined, "L").current?.kind,
      "unavailable",
    );
    assert.equal(
      purchaseOptions(p, colours, [], true, true, undefined, "L").current
        ?.price,
      25000,
    );
    const opt = purchaseOptions(
      p,
      colours,
      [],
      true,
      true,
      pick,
      "5XL",
    ).current!;
    assert.equal(opt.price, 33000);
    assert.equal(opt.selection?.fabricUsageCm, 457);
    assert.equal(opt.kind, "tailored");
    assert.equal(
      purchaseOptions(
        p,
        [roll, { ...dye, stockMeters: 4.56 }],
        [],
        true,
        true,
        pick,
        "5XL",
      ).current?.kind,
      "unavailable",
    );
  }
});
test("mixed designs sell only the exact roll, even when another dye has the same hex", () => {
  for (const slug of [
    "skirts",
    "trousers",
    "gowns",
    "jumpsuits",
    "two-piece",
    "ties",
    "shirts",
  ]) {
    const p = { ...item, category: { slug }, color: "multicolour" };
    assert.ok(fixedDesign(p));
    assert.equal(
      purchaseOptions(p, colours, [], slug !== "ties", true).group.colours
        .length,
      1,
    );
    assert.throws(
      () => resolveFabricSelection(p, describeFabric(dye, p), colours),
      /unavailable/,
    );
    assert.equal(fixedDesign({ ...p, colourMode: "options" }), false);
  }
  assert.equal(
    purchaseOptions(
      { ...item, colourMode: "fixed" },
      [roll, { ...dye, colorHex: roll.colorHex }],
      [],
      true,
      true,
    ).group.colours.length,
    1,
  );
});
test("tie colour uses its own balance at the retail price without sizing or a tailor", () => {
  const p = {
    ...item,
    category: { slug: "ties", sizingMode: "alpha" },
    customOnly: true,
    openOrders: true,
    fabricRequiredMeters: 0.46,
  };
  assert.equal(purchaseSizing(p.category), "none");
  const state = purchaseOptions(p, colours, [], false, true, pick);
  assert.equal(state.current?.kind, "ready");
  assert.equal(state.current?.price, 60000);
  const selection = resolveFabricSelection(
    p,
    state.current!.selection!,
    colours,
    46,
  );
  assert.equal(isTailored(p, selection), false);
  assert.equal(needsHeight(p, selection), false);
  const result = planOrderInventory(
    [
      {
        name: "Tie",
        unitPrice: 60000,
        productId: p._id,
        quantity: 2,
        customization: selection,
      },
    ],
    [],
    colours,
  );
  assert.equal(result.materials[0].stockMeters, 4.57);
  assert.deepEqual(result.products, []);
});

test("a 12 yd roll supports three separate 4 yd orders, including mixed bag checks", () => {
  let m = { ...roll, stockYards: 12, stockMeters: 10.97 };
  for (const n of [3, 2, 1]) {
    const choice = purchaseOptions(
      item,
      [m],
      [],
      true,
      true,
      undefined,
      "2XL",
    ).current!;
    assert.equal(choice.remaining, n);
    assert.equal(choice.selection?.fabricUsageYards, 4);
    const line = {
      productId: "cargo",
      name: "Trousers",
      quantity: 1,
      alphaSize: "2XL" as const,
      unitPrice: 29000,
      customization: choice.selection,
    };
    assert.equal(
      purchaseOptions(item, [m], [line], true, true, undefined, "3XL").current
        ?.remaining,
      n - 1,
    );
    const update = planOrderInventory([line], [], [m]).materials[0];
    assert.ok("stockYards" in update);
    m = { ...m, ...update };
    assert.equal(m.stockYards, (n - 1) * 4);
  }
  assert.equal(m.stockMeters, 0);
  assert.equal(
    purchaseOptions(item, [m], [], true, true, undefined, "L").current?.kind,
    "unavailable",
  );
});

test("shop filters and prices follow purchasable cuts and explicitly offered ready sizes", () => {
  const shirt = {
    ...item,
    _id: "shirt",
    hasPhoto: true,
    category: { slug: "shirts" },
    availableSizes: ["L"],
    price: 30000,
  };
  const all = [shirt, item, { ...shirt, _id: "unknown", availableSizes: null }];
  const available = () => colours;
  const ordered = filterCollection(all, available, { sort: "price_asc" });
  assert.deepEqual(
    ordered.map((p) => p.offer.price),
    [25000, 30000, null],
  );
  assert.ok(ordered[0].offer.variable && ordered[0].offer.tailored);
  assert.deepEqual(
    filterCollection(all, available, { readyOnly: true }).map((p) => p._id),
    ["shirt"],
  );
  assert.deepEqual(
    filterCollection(all, available, { colour: "blue", minPrice: 33000 }).map(
      (p) => p._id,
    ),
    ["cargo"],
  );
  assert.equal(
    filterCollection([{ ...item, colourMode: "fixed" }], available, {
      colour: "blue",
    }).length,
    0,
  );
  assert.equal(filterCollection(all, available, { minPrice: 34000 }).length, 0);
  assert.equal(filterCollection([item], () => [])[0].offer.price, null);
});
