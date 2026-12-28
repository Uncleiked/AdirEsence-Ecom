import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import {
  metresToCentimetres,
  materialCapacity,
  describeFabric,
  resolveFabricSelection,
  aggregateFabricDemand,
  findFabricShortages,
  remainingFabricMeters,
  isOriginalFabricPreview,
  type FabricMaterial,
} from "../lib/customization/fabrics.ts";
import { assessCartAvailability } from "../lib/customization/cart-availability.ts";
import { planOrderInventory } from "../lib/payments/inventory-plan.ts";
import { createCartLineId } from "../lib/sizing/garment-sizing.ts";
import {
  checkoutItemsSchema,
  fabricSelectionSchema,
} from "../lib/validation/checkout.ts";
import { paystackReturnedMetadataSchema } from "../lib/payments/paystack-validation.ts";
import {
  dyePixel,
  createPhotographicDye,
} from "../lib/customization/render-preview.ts";

const product = {
  _id: "jorts",
  _rev: "garment-revision",
  name: "Stone Jorts",
  price: 35_000,
  stock: 10,
  customizationEnabled: true,
  fabricRequiredMeters: 1.5,
  previewPatternId: "pattern-stone",
};
const material: FabricMaterial = {
  _id: "fabric-stone-red",
  _rev: "fabric-revision",
  name: "Stone / Red",
  colorName: "Red",
  colorHex: "#b42938",
  stockMeters: 6,
  enabled: true,
  pattern: {
    _id: "pattern-stone",
    name: "Stone resist",
    slug: "stone",
    textureUrl:
      "https://cdn.sanity.io/images/75x584bc/production/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa-1024x1024.png",
    enabled: true,
  },
};
const selection = describeFabric(material, product);
const line = (
  productId = "jorts",
  quantity = 1,
  customization = selection,
) => ({
  lineId: createCartLineId(productId, undefined, "M", customization),
  productId,
  name: "Adire piece",
  price: 35_000,
  unitPrice: 35_000,
  quantity,
  alphaSize: "M" as const,
  customization,
});

test("fabric lengths use whole centimetres without rounding away overselling", () => {
  assert.equal(metresToCentimetres(1.01), 101);
  assert.equal(remainingFabricMeters(1.01, 60), 0.41);
  assert.equal(metresToCentimetres(1.001), null);
  assert.equal(metresToCentimetres(-1), null);
  assert.equal(metresToCentimetres(Number.NaN), null);
  assert.throws(() => remainingFabricMeters(1, 101));
  assert.throws(() => remainingFabricMeters(1, -1));
});

test("unconfirmed stock, consumption, disabled patterns and retired garments stay unavailable", () => {
  assert.equal(materialCapacity(material, product), 4);
  assert.equal(materialCapacity({ ...material, stockMeters: 0 }, product), 0);
  assert.equal(
    materialCapacity({ ...material, stockMeters: null }, product),
    0,
  );
  assert.equal(
    materialCapacity(material, { ...product, fabricRequiredMeters: null }),
    0,
  );
  assert.equal(
    materialCapacity(material, { ...product, customizationEnabled: false }),
    0,
  );
  assert.equal(
    materialCapacity(material, { ...product, catalogVisible: false }),
    0,
  );
  assert.equal(materialCapacity({ ...material, enabled: false }, product), 0);
  assert.equal(
    materialCapacity(
      { ...material, pattern: { ...material.pattern!, enabled: false } },
      product,
    ),
    0,
  );
});

test("checkout rebuilds fabric names, textures and consumption from Sanity", () => {
  const forged = {
    ...selection,
    patternName: "False pattern",
    colorName: "False colour",
    fabricUsageCm: 1,
    textureUrl: "https://cdn.sanity.io/incorrect.png",
  };
  assert.deepEqual(
    resolveFabricSelection(product, forged, [material]),
    selection,
  );
  assert.equal(selection.fabricUsageCm, 150);
  assert.equal(
    selection.textureUrl,
    undefined,
    "the original pattern keeps the photograph",
  );
  const otherPattern = {
    ...material,
    pattern: { ...material.pattern!, _id: "pattern-stars" },
  };
  assert.equal(
    describeFabric(otherPattern, product).textureUrl,
    material.pattern!.textureUrl,
  );
});

test("unknown, changed and out-of-stock material choices cannot reach a purchase", () => {
  assert.throws(() =>
    resolveFabricSelection(product, { ...selection, materialId: "invented" }, [
      material,
    ]),
  );
  assert.throws(() =>
    resolveFabricSelection(product, { ...selection, colorHex: "#000000" }, [
      material,
    ]),
  );
  assert.throws(() =>
    resolveFabricSelection(product, { ...selection, patternId: "different" }, [
      material,
    ]),
  );
  assert.throws(() =>
    resolveFabricSelection(product, selection, [
      { ...material, stockMeters: 0 },
    ]),
  );
});

test("different fabrics and sizes create distinct cart lines and remain validated", () => {
  const { unitPrice, ...item } = line();
  assert.equal(item.price, unitPrice);
  assert.equal(checkoutItemsSchema.safeParse([item]).success, true);
  assert.notEqual(
    item.lineId,
    createCartLineId("jorts", undefined, "L", selection),
  );
  assert.notEqual(
    item.lineId,
    createCartLineId("jorts", undefined, "M", {
      ...selection,
      materialId: "fabric-stone-black",
    }),
  );
  assert.notEqual(item.lineId, createCartLineId("jorts", undefined, "M"));
  assert.equal(
    checkoutItemsSchema.safeParse([
      { ...item, customization: { ...selection, fabricUsageCm: 0 } },
    ]).success,
    false,
  );
  assert.equal(
    checkoutItemsSchema.safeParse([
      { ...item, customization: { ...selection, arbitraryStock: 999 } },
    ]).success,
    false,
  );
  assert.equal(
    checkoutItemsSchema.safeParse([{ ...item, lineId: "forged-line" }]).success,
    false,
  );
});

test("fabric demand is pooled across garment categories and quantities", () => {
  const gown = { ...selection, fabricUsageCm: 300 };
  const items = [line("jorts", 2), line("gown", 1, gown)];
  assert.equal(aggregateFabricDemand(items)[0].requestedCm, 600);
  assert.equal(findFabricShortages(items, [material]).length, 0);
  const shortages = findFabricShortages(items, [
    { ...material, stockMeters: 5 },
  ]);
  assert.equal(shortages[0].requested, 6);
  assert.equal(shortages[0].available, 5);
  assert.equal(shortages[0].unit, "m");
});

test("a mixed paid order updates both stock sources with revision guards", () => {
  const items = [
    line(),
    {
      productId: "jorts",
      name: "Original jorts",
      quantity: 2,
      unitPrice: 35_000,
    },
  ];
  const plan = planOrderInventory(items, [product], [material]);
  assert.equal(plan.shortages.length, 0);
  assert.deepEqual(plan.products, [
    { id: "jorts", revision: "garment-revision", stock: 8 },
  ]);
  assert.deepEqual(plan.materials, [
    { id: material._id, revision: "fabric-revision", stockMeters: 4.5 },
  ]);
});

test("a shortage in either stock source prevents all inventory updates", () => {
  const items = [
    line("jorts", 5),
    {
      productId: "jorts",
      name: "Original jorts",
      quantity: 1,
      unitPrice: 35_000,
    },
  ];
  const plan = planOrderInventory(items, [product], [material]);
  assert.ok(plan.shortages.length);
  assert.deepEqual(plan.products, []);
  assert.deepEqual(plan.materials, []);
  const missingFinishedStock = planOrderInventory(
    [
      line(),
      { productId: "jorts", name: "Original", quantity: 11, unitPrice: 35_000 },
    ],
    [product],
    [material],
  );
  assert.deepEqual(missingFinishedStock.materials, []);
});

test("a disabled or changed fabric after payment is recorded as an inventory issue", () => {
  assert.ok(
    planOrderInventory([line()], [product], [{ ...material, enabled: false }])
      .shortages.length,
  );
  assert.ok(
    planOrderInventory(
      [line()],
      [product],
      [{ ...material, colorHex: "#000000" }],
    ).shortages.length,
  );
  assert.throws(() => aggregateFabricDemand([line("jorts", -1)]));
  assert.throws(() =>
    aggregateFabricDemand([
      line("jorts", 1, { ...selection, fabricUsageCm: -1 }),
    ]),
  );
});

test("cart availability checks pooled demand and ignores forged browser consumption", () => {
  const gown = { ...product, _id: "gown", fabricRequiredMeters: 3, stock: 0 };
  const gownSelection = describeFabric(material, gown);
  const items = [
    line("jorts", 2, { ...selection, fabricUsageCm: 1 }),
    line("gown", 1, gownSelection),
  ];
  const unavailable = assessCartAvailability(
    items,
    [product, gown],
    [{ ...material, stockMeters: 5 }],
  );
  assert.ok(unavailable.every((row) => row.isOutOfStock || row.exceedsStock));
  const available = assessCartAvailability(items, [product, gown], [material]);
  assert.ok(available.every((row) => !row.isOutOfStock && !row.exceedsStock));
  assert.equal(
    available.find((row) => row.productId === "gown")?.currentStock,
    1,
    "custom pieces do not need finished garment stock",
  );
});

test("Paystack string metadata retains validated fabric choices and usage", () => {
  const result = paystackReturnedMetadataSchema.parse({
    version: "4",
    clerkUserId: "test-user",
    userEmail: "qa@example.test",
    sanityCustomerId: "customer-test",
    shippingFee: "0",
    serviceCharge: "0",
    expectedAmountKobo: "3500000",
    address: {
      name: "Test Shopper",
      email: "qa@example.test",
      phone: "+2348000000000",
      line1: "1 Test Road",
      city: "Lagos",
      state: "Lagos",
      postcode: "100001",
      country: "NG",
    },
    items: [
      {
        productId: "jorts",
        name: "Stone Jorts",
        quantity: "1",
        unitPrice: "35000",
        customization: {
          ...selection,
          originalColorHex: "#24528b",
          version: "1",
          fabricUsageCm: "150",
        },
      },
    ],
  });
  assert.equal(result.version, 4);
  assert.equal(result.items[0].customization?.fabricUsageCm, 150);
  assert.equal(result.items[0].customization?.colorName, "Red");
  assert.equal(result.items[0].customization?.originalColorHex, "#24528b");
});

test("recolouring keeps white fabric white and replaces the blue dye hue", () => {
  assert.deepEqual(dyePixel(245, 244, 242, "#b42938"), [245, 244, 242]);
  const red = dyePixel(30, 70, 150, "#b42938");
  assert.ok(red[0] > red[1] * 2 && red[0] > red[2] * 2);
  const black = dyePixel(30, 70, 150, "#17191c");
  assert.ok(Math.max(...black) < 60);
});

test("public catalogue IDs avoid the private dotted namespaces", () => {
  const require = createRequire(import.meta.url);
  const manifest = require("../scripts/catalog-manifest.cjs") as {
    patterns: Array<{ _id: string; slug: string }>;
    colors: Array<{ slug: string }>;
  };
  for (const pattern of manifest.patterns) {
    assert.match(pattern._id, /^[a-z0-9-]+$/);
    for (const color of manifest.colors)
      assert.match(`fabric-${pattern.slug}-${color.slug}`, /^[a-z0-9-]+$/);
  }
});

test("the original photograph is selected even when finished stock and fabric are unavailable", () => {
  const unavailableProduct = {
    ...product,
    stock: 0,
    fabricRequiredMeters: null,
    originalColorHex: material.colorHex,
  };
  const original = describeFabric(
    { ...material, stockMeters: 0 },
    unavailableProduct,
  );
  assert.equal(isOriginalFabricPreview(original), true);
  assert.equal(materialCapacity({ ...material, stockMeters: 0 }, product), 0);
  assert.equal(
    isOriginalFabricPreview({ ...original, colorHex: "#24528b" }),
    false,
  );
  assert.equal(
    isOriginalFabricPreview({
      ...original,
      textureUrl: material.pattern!.textureUrl ?? undefined,
    }),
    false,
  );
});

test("checkout restores the photographed dye from Sanity and retains it in validated metadata", () => {
  const canonical = resolveFabricSelection(
    { ...product, originalColorHex: "#24528b" },
    { ...selection, originalColorHex: material.colorHex },
    [material],
  );
  assert.equal(canonical.originalColorHex, "#24528b");
  assert.equal(isOriginalFabricPreview(canonical), false);
  assert.equal(
    fabricSelectionSchema.parse(canonical).originalColorHex,
    "#24528b",
  );
});

test("photographic recolouring preserves fold contrast, neutral stitching and white resist marks", () => {
  const samples = [
    [80, 55, 8],
    [115, 80, 13],
    [155, 108, 17],
    [190, 132, 21],
    [230, 160, 25],
  ];
  const rgba = new Uint8ClampedArray(
    samples.flatMap((rgb) =>
      Array.from({ length: 4 }, () => [...rgb, 255]).flat(),
    ),
  );
  const recolour = createPhotographicDye(rgba, "#b42938");
  const outputs = samples.map(([r, g, b]) => {
    const out = [0, 0, 0];
    recolour(r, g, b, out);
    return out;
  });
  assert.ok(
    outputs.at(-1)![0] - outputs[0][0] > 65,
    "folds must retain a broad tonal range",
  );
  assert.ok(
    outputs.every(
      (rgb, i) =>
        rgb[0] > rgb[1] * 1.8 && (i === 0 || rgb[0] > outputs[i - 1][0]),
    ),
  );
  for (const rgb of [
    [245, 244, 242],
    [110, 111, 109],
    [22, 22, 22],
  ]) {
    const out = [0, 0, 0];
    recolour(rgb[0], rgb[1], rgb[2], out);
    assert.deepEqual(out, rgb);
  }
});

test("black and white photographs retain dye grain when changed to another colour", () => {
  const samples = [
    [18, 18, 18],
    [28, 28, 28],
    [45, 45, 45],
    [65, 65, 65],
    [245, 244, 242],
  ];
  const rgba = new Uint8ClampedArray(
    samples.flatMap((rgb) =>
      Array.from({ length: 4 }, () => [...rgb, 255]).flat(),
    ),
  );
  const recolour = createPhotographicDye(rgba, "#24528b");
  const dark = [0, 0, 0],
    light = [0, 0, 0],
    white = [0, 0, 0];
  recolour(18, 18, 18, dark);
  recolour(65, 65, 65, light);
  recolour(245, 244, 242, white);
  assert.ok(light[2] - dark[2] > 35);
  assert.ok(light[2] > light[0] * 1.5);
  assert.deepEqual(white, [245, 244, 242]);
});
