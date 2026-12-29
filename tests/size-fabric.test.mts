import test from "node:test";
import assert from "node:assert/strict";
import { customCut, styleFromForm } from "../lib/commerce/pricing.ts";
import { ALPHA_SIZES } from "../lib/sizing/garment-sizing.ts";
import {
  matchesOriginal,
  resolveFabricSelection,
  type FabricMaterial,
} from "../lib/customization/fabrics.ts";
import { purchaseOptions } from "../lib/customization/purchase.ts";
import { assessCartAvailability } from "../lib/customization/cart-availability.ts";

const style = { yards: 3, tailoring: 5000, packaging: 1000, profit: 7000 };
const bundle = { bundleYards: 6, bundlePrice: 24000 };
const product = {
  _id: "shorts",
  customizationEnabled: true,
  previewPatternId: "stone",
  previewPatternName: "Stone resist",
  originalColorHex: "#28634a",
  color: "green",
  category: { slug: "shorts" },
  stock: 2,
  price: 60000,
  availableSizes: ["L"],
  sizeStock: { sizeL: 2 },
  fabricRequiredMeters: 2.74,
};
const green: FabricMaterial = {
  _id: "green",
  _rev: "one",
  enabled: true,
  pattern: {
    _id: "stone",
    slug: "stone",
    name: "Stone resist",
    textureUrl: null,
    enabled: true,
  },
  colorHex: "#28634A",
  colorName: "Green",
  name: "Stone resist / Green",
  stockMeters: 5.49,
  customPrice: 25000,
  cuts: Object.fromEntries(
    ALPHA_SIZES.map((size) => [size, customCut(style, bundle, 274, size)]),
  ),
};
const brown = {
  ...green,
  _id: "brown",
  colorName: "Brown",
  colorHex: "#583725",
};
const brownChoice = { patternId: "stone", colourId: "brown" };
test("six yards at ₦24,000 give the standard 3 / 4 / 5 yard cuts with fixed fees applied once", () => {
  assert.deepEqual(
    ALPHA_SIZES.map(
      (size) =>
        customCut(
          { ...style, tailoring: 0, profit: 0, packaging: 0 },
          bundle,
          274,
          size,
        )?.price,
    ),
    [12000, 12000, 12000, 12000, 16000, 16000, 20000, 20000],
  );
  assert.deepEqual(customCut(style, bundle, 274, "2XL"), {
    price: 29000,
    usageCm: 366,
    usageYards: 4,
  });
  assert.deepEqual(customCut(style, bundle, 274, "4XL"), {
    price: 33000,
    usageCm: 457,
    usageYards: 5,
  });
  assert.equal(
    customCut({ ...style, yards: 2 }, bundle, 183, "4XL")?.price,
    21000,
  );
  assert.equal(customCut(style, bundle, 200, "S"), null);
  assert.equal(customCut(style, null, 274, "M"), null);
});
test("admin can edit, reset or turn off a cut without affecting any other size", () => {
  const form = new FormData();
  for (const [k, v] of Object.entries({
    ...style,
    cutL: "",
    cut2XL: 3.25,
    cut4XL: 0,
  }))
    form.set(k, String(v));
  const saved = styleFromForm(form);
  assert.deepEqual(saved.cuts, { size2XL: 3.25, size4XL: 0 });
  assert.equal(customCut(saved, bundle, 274, "2XL")?.price, 26000);
  assert.equal(customCut(saved, bundle, 274, "3XL")?.price, 29000);
  assert.equal(customCut(saved, bundle, 274, "4XL"), null);
  form.set("cut4XL", "-2");
  assert.throws(() => styleFromForm(form));
});
test("photo fabric has one named selector and ready stock wins even if the cloth is gone", () => {
  const stock = purchaseOptions(
    product,
    [{ ...green, stockMeters: 0 }, brown],
    [],
    true,
    true,
    undefined,
    "L",
  );
  assert.equal(stock.patternName, "Stone resist");
  assert.deepEqual(
    stock.group?.colours.map((c) => c.name),
    ["Green", "Brown"],
  );
  assert.deepEqual(stock.current, {
    size: "L",
    price: 60000,
    kind: "ready",
    remaining: 2,
  });
  assert.equal(stock.options.find((o) => o.size === "XL")?.kind, "unavailable");
  assert.equal(
    purchaseOptions(product, [green], [], true, false, undefined, "L").current
      ?.kind,
    "ready",
  );
  assert.equal(
    matchesOriginal({ ...product, originalMaterialId: "brown" }, green),
    false,
  );
  assert.equal(
    matchesOriginal(
      { ...product, originalMaterialId: "green", originalColorHex: null },
      green,
    ),
    true,
  );
});
test("sold-out sizes and alternate dyes use the same fabric only", () => {
  const large = purchaseOptions(
    product,
    [green, brown],
    [],
    true,
    true,
    undefined,
    "4XL",
  ).current!;
  assert.equal(large.kind, "tailored");
  assert.equal(large.selection?.materialId, "green");
  assert.equal(large.price, 33000);
  assert.equal(large.remaining, 1);
  assert.equal(
    purchaseOptions(product, [green, brown], [], true, true, brownChoice, "L")
      .current?.kind,
    "tailored",
  );
  const other = {
    ...brown,
    pattern: { ...brown.pattern!, _id: "star", name: "Star lattice" },
  };
  const choose = { patternId: "star", colourId: "brown" };
  assert.equal(
    purchaseOptions(
      product,
      [green, other],
      [],
      true,
      true,
      { ...choose, colourId: null },
      "L",
    ).current,
    undefined,
  );
  assert.equal(
    purchaseOptions(product, [green, other], [], true, true, choose, "L")
      .current?.selection?.patternName,
    undefined,
  );
  assert.throws(
    () => resolveFabricSelection(product, large.selection!, [green], 274, "L"),
    /back in stock/,
  );
  assert.equal(
    resolveFabricSelection(
      product,
      { ...large.selection!, fabricUsageCm: 1 },
      [green],
      457,
      "4XL",
    ).fabricUsageCm,
    457,
  );
});
test("insufficient, unconfirmed or unpriced cloth fails closed and cannot turn into an unlimited custom order", () => {
  const custom = {
    ...product,
    customOnly: true,
    openOrders: true,
    sizeStock: null,
  };
  for (const m of [
    { ...green, stockMeters: 2.73 },
    { ...green, cuts: {} },
    { ...green, enabled: false },
  ])
    assert.equal(
      purchaseOptions(custom, [m], [], true, true, undefined, "L").current
        ?.kind,
      "unavailable",
    );
  assert.equal(
    purchaseOptions(custom, [green], [], true, false, undefined, "L").current
      ?.kind,
    "unavailable",
  );
  const smallOnly = purchaseOptions(
    product,
    [{ ...brown, stockMeters: 3 }],
    [],
    true,
    true,
    brownChoice,
    "4XL",
  );
  assert.equal(smallOnly.current?.kind, "unavailable");
  assert.deepEqual(
    smallOnly.selected?.available.map((o) => o.size),
    ["S", "M", "L", "XL"],
  );
  assert.equal(
    purchaseOptions(
      { ...product, price: 0, stock: 0 },
      [brown],
      [],
      false,
      true,
      brownChoice,
    ).current?.price,
    25000,
  );
});
test("mixed sizes share the same bolt across the selector and the bag, and stale prices block checkout", () => {
  const materials = [{ ...brown, stockMeters: 7.31 }];
  const lines = (["L", "4XL"] as const).map((alphaSize) => {
    const opt = purchaseOptions(
      product,
      materials,
      [],
      true,
      true,
      brownChoice,
      alphaSize,
    ).current!;
    return {
      productId: product._id,
      quantity: 1,
      name: "Forest",
      lineId: alphaSize,
      alphaSize,
      price: opt.price,
      customization: opt.selection!,
    };
  });
  const prices = new Map(
    lines.map((l) => [
      l.lineId,
      { price: l.price, usageCm: l.customization.fabricUsageCm },
    ]),
  );
  assert.deepEqual(
    assessCartAvailability(lines, [product], materials, prices).map(
      (x) => x.currentStock,
    ),
    [1, 1],
  );
  assert.equal(
    purchaseOptions(product, materials, lines, true, true, brownChoice, "L")
      .current?.remaining,
    0,
  );
  assert.ok(
    assessCartAvailability(lines, [product], [brown], prices).every(
      (x) => x.isOutOfStock,
    ),
  );
  const [stale] = assessCartAvailability(
    [{ ...lines[0], price: 100 }],
    [product],
    materials,
    prices,
  );
  assert.ok(stale.priceChanged && stale.isOutOfStock);
});

test("an explicitly linked ready piece charges only the extra cut without reducing raw fabric", () => {
  const ready = {
    ...product,
    availableSizes: null,
    sizeStock: null,
    originalMaterialId: green._id,
  };
  for (const [size, price] of [
    ["S", 60000],
    ["2XL", 64000],
    ["4XL", 68000],
  ] as const) {
    const o = purchaseOptions(
      ready,
      [{ ...green, stockMeters: 0 }],
      [],
      true,
      true,
      undefined,
      size,
    ).current!;
    assert.equal(o.kind, "ready");
    assert.equal(o.price, price);
    assert.equal(o.selection, undefined);
  }
  assert.equal(
    purchaseOptions(
      { ...ready, customOnly: true, customizationEnabled: false },
      [],
      [],
      true,
      true,
      undefined,
      "4XL",
    ).current?.kind,
    "unavailable",
  );
});
