/* Idempotent, scoped catalogue migration. Dry-run by default; --apply publishes the reviewed plan. */
const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@sanity/client");
const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");
const manifest = require("./catalog-manifest.cjs");
loadEnvConfig(process.cwd());
const apply = process.argv.includes("--apply");
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2025-12-26",
  useCdn: false,
  perspective: "published",
  ...(apply ? { token: process.env.SANITY_API_WRITE_TOKEN } : {}),
});
const ref = (id) => ({ _type: "reference", _ref: id });
const patternId = (slug) => `fabric-pattern-${slug}`;

async function cropFor(buffer) {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let left = info.width,
    right = 0,
    top = info.height,
    bottom = 0;
  for (let y = 0; y < info.height; y++)
    for (let x = 0; x < info.width; x++)
      if (data[(y * info.width + x) * 4 + 3] > 20) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
  if (right <= left || bottom <= top)
    throw new Error("A garment image is empty.");
  const pad = Math.ceil(Math.max(right - left, bottom - top) * 0.02);
  left = Math.max(0, left - pad);
  right = Math.min(info.width - 1, right + pad);
  top = Math.max(0, top - pad);
  bottom = Math.min(info.height - 1, bottom + pad);
  return {
    _type: "sanity.imageCrop",
    left: left / info.width,
    right: (info.width - 1 - right) / info.width,
    top: top / info.height,
    bottom: (info.height - 1 - bottom) / info.height,
  };
}
async function imageFor(file, alt) {
  const buffer = fs.readFileSync(file),
    meta = await sharp(buffer).metadata();
  if (!meta.hasAlpha) throw new Error(`Garment lacks transparency: ${file}`);
  const crop = await cropFor(buffer);
  if (!apply)
    return {
      _type: "image",
      _key: "front",
      asset: ref("image.dry-run"),
      alt,
      crop,
    };
  const asset = await client.assets.upload("image", buffer, {
    filename: path.basename(file),
  });
  return { _type: "image", _key: "front", asset: ref(asset._id), alt, crop };
}
async function main() {
  const docs = await client.fetch(
    '*[_type in ["product","category","storefront","fabricPattern","fabricMaterial"]]',
  );
  const byId = new Map(docs.map((doc) => [doc._id, doc]));
  const plan = {
    mode: apply ? "apply" : "dry-run",
    archive: manifest.archiveIds.filter(
      (id) => byId.get(id)?.catalogVisible !== false,
    ),
    existingClothing: manifest.existing.map((p) => ({
      id: p.id,
      name: p.name,
      retainPrice: byId.get(p.id)?.price,
      retainReadyStock: byId.get(p.id)?.stock,
    })),
    newProducts: manifest.additions.map((p) => ({
      name: p.name,
      category: p.category,
      price: null,
      readyStock: 0,
    })),
    patterns: manifest.patterns.length,
    fabricCombinations: manifest.patterns.length * manifest.colors.length,
    newFabricStockMeters: 0,
    unconfirmedGarmentConsumption:
      "left unset; custom purchasing stays unavailable",
  };
  console.log(JSON.stringify(plan, null, 2));
  if (apply && !process.env.SANITY_API_WRITE_TOKEN)
    throw new Error(
      "SANITY_API_WRITE_TOKEN is required to apply this migration.",
    );
  fs.mkdirSync("output/catalog", { recursive: true });
  if (apply)
    fs.writeFileSync(
      `output/catalog/backup-${Date.now()}.json`,
      JSON.stringify(docs, null, 2),
    );
  let transaction = client.transaction();
  const images = new Map();
  for (const pattern of manifest.patterns) {
    if (!byId.has(pattern._id)) {
      const texture = apply
        ? await client.assets.upload("image", fs.readFileSync(pattern.file), {
            filename: `pattern-${pattern.slug}.png`,
          })
        : { _id: "image.dry-run" };
      transaction = transaction.createIfNotExists({
        _id: pattern._id,
        _type: "fabricPattern",
        name: pattern.name,
        slug: { _type: "slug", current: pattern.slug },
        enabled: true,
        sortOrder: manifest.patterns.indexOf(pattern),
        texture: { _type: "image", asset: ref(texture._id) },
      });
    }
    for (const color of manifest.colors) {
      const id = `fabric-${pattern.slug}-${color.slug}`;
      if (!byId.has(id))
        transaction = transaction.createIfNotExists({
          _id: id,
          _type: "fabricMaterial",
          name: `${pattern.name} / ${color.name}`,
          pattern: ref(pattern._id),
          colorName: color.name,
          colorHex: color.hex,
          stockMeters: 0,
          enabled: true,
          notes:
            "Starting quantity is unconfirmed. Enter measured available fabric before accepting custom orders.",
        });
    }
  }
  for (const item of manifest.existing) {
    const doc = byId.get(item.id);
    if (!doc) throw new Error(`Expected clothing record missing: ${item.id}`);
    if (doc.clothingCatalogVersion === 1) {
      images.set(item.id, doc.images[0]);
      continue;
    }
    const gallery = [];
    for (const [index, image] of (doc.images || []).entries()) {
      const asset = await client.getDocument(image.asset._ref);
      const response = await fetch(asset.url);
      if (!response.ok)
        throw new Error("Existing garment image could not be read.");
      const buffer = Buffer.from(await response.arrayBuffer());
      gallery.push({
        ...image,
        alt: `${item.name} — ${index === 0 ? "front view" : "alternative view"}`,
        crop: await cropFor(buffer),
      });
    }
    images.set(item.id, gallery[0]);
    transaction = transaction.patch(item.id, (patch) =>
      patch
        .ifRevisionId(doc._rev)
        .set({
          name: item.name,
          description: item.description,
          material: "fabric",
          color: item.color === "multicolor" ? "multicolour" : item.color,
          catalogVisible: true,
          customizationEnabled: true,
          previewPattern: ref(patternId(item.pattern)),
          ...(item.hex ? { originalColorHex: item.hex } : {}),
          images: gallery,
          clothingCatalogVersion: 1,
        })
        .unset([
          "dimensions",
          "assemblyRequired",
          ...(!item.hex ? ["originalColorHex"] : []),
        ]),
    );
  }
  for (const item of manifest.additions) {
    const id = `product-${item.slug}`;
    if (byId.has(id)) {
      images.set(id, byId.get(id).images[0]);
      continue;
    }
    const image = await imageFor(item.file, `${item.name} — front view`);
    images.set(id, image);
    transaction = transaction.createIfNotExists({
      _id: id,
      _type: "product",
      name: item.name,
      slug: { _type: "slug", current: item.slug },
      description: item.description,
      category: ref(`category-${item.category}`),
      images: [image],
      material: "fabric",
      color: item.color === "multicolor" ? "multicolour" : item.color,
      stock: 0,
      featured: false,
      catalogVisible: true,
      customizationEnabled: true,
      previewPattern: ref(patternId(item.pattern)),
      ...(item.hex ? { originalColorHex: item.hex } : {}),
      availableSizes: ["S", "M", "L", "XL"],
      sizeAndFit:
        "Choose a letter size and contact us to confirm the exact finished garment measurements before ordering.",
      seo: { title: item.name, description: item.description.slice(0, 165) },
      clothingCatalogVersion: 1,
    });
  }
  for (const id of manifest.archiveIds) {
    const doc = byId.get(id);
    if (doc && doc.catalogVisible !== false)
      transaction = transaction.patch(id, (p) =>
        p.ifRevisionId(doc._rev).set({
          catalogVisible: false,
          featured: false,
          archiveReason:
            "Legacy non-clothing sample, removed from storefront. Order references retained.",
        }),
      );
  }
  const categories = [
    ["category-beds", "Jorts", "shorts", "shorts", "product-four-poster-bed"],
    [
      "category-chairs",
      "Shirts",
      "shirts",
      "alpha",
      "product-ergonomic-office-chair",
    ],
    [
      "category-lighting",
      "Trousers",
      "trousers",
      "trouser",
      "product-arc-floor-lamp",
    ],
    [
      "category-sofas",
      "Skirts",
      "skirts",
      "skirt",
      "product-leather-chesterfield",
    ],
    [
      "category-storage",
      "Two Piece",
      "two-piece",
      "alpha",
      "product-industrial-bookshelf",
    ],
    ["category-tables", "Ties", "ties", "none", "product-marble-coffee-table"],
    [
      "category-gowns",
      "Gowns",
      "gowns",
      "alpha",
      "product-sunrise-pocket-gown",
    ],
    [
      "category-corsets",
      "Corsets",
      "corsets",
      "alpha",
      "product-contour-adire-corset",
    ],
  ];
  for (const [id, title, slug, sizingMode, productId] of categories) {
    const image = images.get(productId);
    if (byId.has(id)) {
      const doc = byId.get(id);
      if (doc.clothingCatalogVersion !== 1)
        transaction = transaction.patch(id, (p) =>
          p.ifRevisionId(doc._rev).set({ image, clothingCatalogVersion: 1 }),
        );
    } else
      transaction = transaction.createIfNotExists({
        _id: id,
        _type: "category",
        title,
        slug: { _type: "slug", current: slug },
        sizingMode,
        image,
        clothingCatalogVersion: 1,
      });
  }
  if (!byId.has("storefront"))
    transaction = transaction.createIfNotExists({
      _id: "storefront",
      _type: "storefront",
      heroHeading: "Culture.\nWorn your\nway.",
      heroCopy:
        "Heritage in the pattern. A little you in every piece. Adire made to move with you.",
      heroProduct: ref("product-four-poster-bed"),
      storyImage: images.get("product-festival-pocket-gown"),
      featuredProducts: [
        "product-four-poster-bed",
        "product-ergonomic-office-chair",
        "product-sunrise-pocket-gown",
        "product-contour-adire-corset",
        "product-leather-chesterfield",
        "product-festival-pocket-gown",
        "product-arc-floor-lamp",
        "product-lattice-lace-up-corset",
      ].map((id, index) => ({ ...ref(id), _key: `featured-${index}` })),
    });
  if (apply) {
    if (!transaction.serialize().length) {
      console.log(
        "Catalogue is already up to date; no stock or prices were changed.",
      );
      return;
    }
    await transaction.commit({ visibility: "sync" });
    console.log(
      "Clothing catalogue, patterns and fabric inventory published. Existing garment prices/stock and all order references preserved.",
    );
  } else console.log("Dry-run complete. No remote changes made.");
}
main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
