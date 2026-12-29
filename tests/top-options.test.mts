import test from "node:test";
import assert from "node:assert/strict";
import { garmentPolicy } from "../lib/commerce/garment-policy.ts";
import { isTailored, needsHeight } from "../lib/commerce/stock.ts";
import {
  purchaseSizing,
  ALPHA_SIZES,
  type AlphaSize,
} from "../lib/sizing/garment-sizing.ts";
import { purchaseOptions } from "../lib/customization/purchase.ts";
import {
  describeFabric,
  resolveFabricSelection,
  type FabricMaterial,
} from "../lib/customization/fabrics.ts";
import {
  colourPhotos,
  patternNotice,
  type PhotoProduct,
} from "../lib/customization/photos.ts";
import { assessCartAvailability } from "../lib/customization/cart-availability.ts";

const shirt = {
  _id: "shirt",
  category: { slug: "shirts" },
  material: "cotton",
  sampleSize: "L",
  originalMaterialId: "green",
  previewPatternId: "star",
  previewPatternName: "Star lattice",
  color: "green",
  customizationEnabled: true,
  stock: 2,
  sizeStock: { sizeL: 1, sizeXL: 1 },
  price: 25000,
  fabricRequiredMeters: 2,
};
const green: FabricMaterial = {
  _id: "green",
  _rev: "1",
  name: "Star lattice / Green",
  colorName: "Green",
  colorHex: "#005500",
  pattern: {
    _id: "star",
    name: "Star lattice",
    slug: "star",
    enabled: true,
    textureUrl: null,
  },
  enabled: true,
  stockMeters: 4,
  cuts: Object.fromEntries(
    ALPHA_SIZES.map((s) => [s, { price: 25000, usageCm: 200 }]),
  ),
};
const blue = { ...green, _id: "blue", colorName: "Blue", colorHex: "#0000FF" };
const wrong = {
  ...blue,
  _id: "other",
  pattern: { ...green.pattern!, _id: "stone", name: "Stone resist" },
};
const yellow = { ...green, _id: "yellow", colorName: "Yellow", stockMeters: 0 };
const options = [green, blue, yellow, wrong];
const chooseBlue = { patternId: "star", colourId: "blue" };
const original = { original: true, materialId: "green", name: "Green" };
const alternative = { original: false, materialId: "blue", name: "Blue" };
const photo = (
  key: string,
  colour: string | null = null,
  size: AlphaSize | null = null,
) => ({
  _key: key,
  asset: { _id: key, url: "https://example.com/" + key },
  photoMaterialId: colour,
  photoSize: size,
  alt: null,
  crop: null,
  hotspot: null,
});
const main = photo("front");
const gallery = {
  ...shirt,
  images: [
    main,
    photo("back"),
    photo("navy", "blue", "M"),
    photo("navy-xl", "blue", "XL"),
  ],
};

test("ready tops use only finished sizes and never require a height or tailoring", () => {
  for (const slug of [
    "tops",
    "shirts",
    "T-Shirts",
    "tshirt",
    "tee",
    "tank-tops",
    "round necks",
    "roundneck",
    "blouses",
    "short-sleeve-shirts",
  ]) {
    const p = { ...shirt, category: { slug, sizingMode: "none" } };
    assert.ok(garmentPolicy(p.category).singleFabric, slug);
    assert.equal(purchaseSizing(p.category), "alpha");
    assert.equal(needsHeight(p, blue), false);
    assert.equal(needsHeight({ ...p, customOnly: true }, undefined), false);
    assert.equal(isTailored(p, blue), false);
    assert.equal(isTailored({ ...p, customOnly: true }, undefined), false);
    assert.equal(isTailored(p, undefined), false);
  }
});
test("gowns of different lengths use the original fabric and always need height and tailoring", () => {
  for (const slug of [
    "short-gown",
    "maxi-dresses",
    "dress",
    "gowns",
    "shirt-dress",
    "long_gowns",
  ]) {
    const p = { ...shirt, category: { slug } };
    assert.equal(purchaseSizing(p.category), "alpha");
    assert.ok(garmentPolicy(p.category).dress, slug);
    assert.equal(needsHeight(p, undefined), true);
    assert.equal(needsHeight(p, blue), true);
    assert.equal(needsHeight({ ...p, customOnly: true }, undefined), true);
  }
  assert.equal(purchaseSizing({ slug: "ties" }), "none");
  assert.equal(garmentPolicy({ slug: "shorts" }).singleFabric, true);
});
test("made-to-order styles exclude other fabrics, disable unavailable colours and ignore old ready counts", () => {
  for (const slug of [
    "corsets",
    "corset",
    "trousers",
    "two-piece",
    "jumpsuits",
    "gowns",
    "dresses",
  ]) {
    const p = { ...shirt, category: { slug } };
    const state = purchaseOptions(p, options, [], true, true);
    assert.deepEqual(
      state.patterns.map((g) => g.id),
      ["star"],
    );
    assert.deepEqual(
      state.group?.colours.map((c) => [c.name, c.available.length]),
      [
        ["Green", 8],
        ["Blue", 8],
        ["Yellow", 0],
      ],
    );
    assert.deepEqual(
      state.options.map((o) => o.size),
      ALPHA_SIZES,
    );
    assert.equal(state.options.find((o) => o.size === "XL")?.kind, "tailored");
    assert.equal(state.options.find((o) => o.size === "2XL")?.kind, "tailored");
    assert.equal(
      purchaseOptions(p, options, [], true, true, chooseBlue, "L").current
        ?.selection?.materialId,
      "blue",
    );
    assert.equal(
      purchaseOptions(
        p,
        options,
        [],
        true,
        true,
        { patternId: "stone", colourId: "other" },
        "L",
      ).current,
      undefined,
    );
    const legacy = purchaseOptions(
      { ...p, previewPatternId: null, originalMaterialId: null },
      options,
      [],
      true,
      true,
    );
    assert.deepEqual(
      legacy.group?.colours.map((c) => c.name),
      ["Green"],
    );
    assert.equal(
      legacy.options.find((o) => o.size === "4XL")?.kind,
      "unavailable",
    );
  }
});
test("a stale or forged fabric switch fails during stock checks and server selection", () => {
  const bad = describeFabric(wrong, shirt);
  assert.throws(
    () => resolveFabricSelection(shirt, bad, options),
    /unavailable/,
  );
  assert.throws(
    () => resolveFabricSelection(shirt, describeFabric(blue, shirt), options),
    /unavailable/,
  );
  assert.throws(
    () =>
      resolveFabricSelection(
        { ...shirt, category: { slug: "shorts" } },
        bad,
        options,
      ),
    /unavailable/,
  );
  const [result] = assessCartAvailability(
    [
      {
        lineId: "line",
        productId: "shirt",
        name: "Shirt",
        quantity: 1,
        alphaSize: "L",
        customization: bad,
      },
    ],
    [shirt],
    options,
  );
  assert.equal(result.currentStock, 0);
});
test("photos follow colour and size, and the notice compares the selected size with the actual sample", () => {
  const first = colourPhotos(gallery, original, "XL");
  assert.deepEqual(
    first.images.map((i) => i._key),
    ["front", "back"],
  );
  assert.match(
    patternNotice(original, "Green", first, "XL"),
    /size L.*Green, size XL.*pattern may vary/,
  );
  const changed = colourPhotos(gallery, alternative, "2XL");
  assert.equal(changed.sampleSize, "M");
  assert.equal(changed.fallback, false);
  assert.match(
    patternNotice(alternative, "Green", changed, "2XL"),
    /size M.*Blue, size 2XL.*pattern may vary/,
  );
  const exact = colourPhotos(gallery, alternative, "XL");
  assert.equal(exact.images[0]._key, "navy-xl");
  assert.equal(exact.sampleSize, "XL");
  assert.equal(colourPhotos(gallery, alternative, "2XL", 1).sampleSize, "XL");
  assert.equal(colourPhotos(gallery, alternative, "2XL", 2).index, 0);
  assert.match(
    patternNotice(original, "Green", first, "L"),
    /hand-dyed.*pattern may vary/,
  );
});
test("a verified linked photo takes precedence over a clearly labelled fallback, without guessing the size", () => {
  const linked = {
    _id: "linked",
    name: "Blue shirt",
    slug: "blue-shirt",
    color: "blue" as const,
    sampleSize: "XL" as const,
    catalogVisible: true,
    categorySlug: "shirts",
    colourMode: null,
    price: 20000,
    stock: 1,
    availableSizes: ["XL"] as AlphaSize[],
    sizeStock: null,
    originalMaterialId: "blue",
    previewPatternId: "star",
    image: photo("linked-photo"),
  };
  const product: PhotoProduct = {
    ...shirt,
    images: [main],
    colourVariants: [linked],
  };
  const found = colourPhotos(product, alternative);
  assert.equal(found.images[0]._key, "linked-photo");
  assert.equal(found.sampleSize, "XL");
  for (const changes of [
    { catalogVisible: false },
    { originalMaterialId: "other" },
    { categorySlug: "shorts" },
  ]) {
    const fallback = colourPhotos(
      {
        ...product,
        sampleSize: null,
        colourVariants: [{ ...linked, ...changes }],
      },
      alternative,
    );
    assert.ok(fallback.fallback);
    assert.equal(fallback.images[0]._key, "front");
    assert.equal(fallback.sampleSize, null);
    const notice = patternNotice(alternative, "Green", fallback, "2XL");
    assert.match(notice, /shows Green.*Blue, size 2XL.*pattern may vary/);
    assert.doesNotMatch(notice, /size L|size XL|size M/);
  }
});
