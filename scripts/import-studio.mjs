/* Run with node scripts/import-studio.mjs to preview. --apply publishes only missing pieces. */
import fs from "node:fs";
import path from "node:path";
import pieces from "./studio-pieces.mjs";
import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
import { createClient } from "@sanity/client";
import sharp from "sharp";
loadEnvConfig(process.cwd());
const apply = process.argv.includes("--apply");
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2025-02-19",
  useCdn: false,
  token: process.env.SANITY_API_WRITE_TOKEN,
  perspective: "raw",
});
const ref = (_ref) => ({ _type: "reference", _ref });
const slug = (current) => ({ _type: "slug", current });
function source(folder, view) {
  if (view === "corporate")
    return source("adire-corporate-look-2026-12-17", "01");
  const dir = path.join("output", folder);
  const matches = fs
    .readdirSync(dir)
    .filter(
      (n) =>
        n === view + ".png" || (n.startsWith(view + "-") && n.endsWith(".png")),
    );
  if (matches.length !== 1) throw Error(folder + " / " + view);
  return path.join(dir, matches[0]);
}
async function run() {
  const files = new Set();
  for (const p of pieces) {
    p.slug =
      "adire-" +
      p.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-+$/, "");
    p.files = p.views.map((v) => source(p.folder, v));
    for (const file of p.files) {
      if (files.has(file) || file.includes("and-pleat-outfit"))
        throw Error(file);
      const { width, height } = await sharp(file).metadata();
      if (!width || !height) throw Error(file);
      files.add(file);
    }
  }
  console.log({
    pieces: pieces.length,
    photos: files.size,
    custom: pieces.filter((p) => p.customOnly).length,
  });
  if (new Set(pieces.map((p) => p.slug)).size !== pieces.length)
    throw Error("Duplicate slugs");
  if (!apply) return;
  if (!process.env.SANITY_API_WRITE_TOKEN) throw Error("Missing write token");
  const docs = await client.fetch(
    '*[_type in ["product","category"]]{_id,_rev,_type,"slug":slug.current,title,"category":category._ref}',
  );
  const products = docs.filter((p) => p._type === "product");
  const categories = new Map(
    docs
      .filter((c) => c._type === "category" && !c._id.startsWith("drafts."))
      .map((c) => [c.slug, c._id]),
  );
  for (const [s, title] of [
    ["jumpsuits", "Jumpsuits"],
    ["jorts", "Jorts"],
    ["t-shirts", "T-shirts"],
    ["hats", "Hats"],
    ["caps", "Caps"],
  ]) {
    if (!categories.has(s)) {
      const c = await client.create({
        _type: "category",
        title,
        slug: slug(s),
        sizingMode: ["hats", "caps"].includes(s) ? "none" : "alpha",
      });
      categories.set(s, c._id);
    }
  }
  const old = products.find(
    (p) =>
      p.slug === "adire-jort" &&
      p.category === categories.get("shorts") &&
      !p._id.startsWith("drafts."),
  );
  const cat = docs.find((c) => c._id === categories.get("shorts"));
  let tx = client.transaction();
  if (old)
    tx = tx.patch(old._id, (p) =>
      p.ifRevisionId(old._rev).set({ category: ref(categories.get("jorts")) }),
    );
  if (cat?.title === "Jorts")
    tx = tx.patch(cat._id, (p) =>
      p.ifRevisionId(cat._rev).set({ title: "Shorts" }),
    );
  let added = 0;
  for (const p of pieces) {
    if (products.some((d) => d.slug === p.slug)) continue;
    if (!categories.has(p.category))
      throw Error("Missing category " + p.category);
    const images = [];
    for (const file of p.files) {
      const bytes = await sharp(file).rotate().webp({ quality: 91 }).toBuffer();
      const asset = await client.assets.upload("image", bytes, {
        filename: path.basename(file, ".png") + ".webp",
        contentType: "image/webp",
      });
      images.push({
        _type: "image",
        _key: "studio" + images.length,
        asset: ref(asset._id),
        alt: p.name + " on a black studio mannequin",
      });
    }
    tx = tx.create({
      _type: "product",
      slug: slug(p.slug),
      name: p.name,
      category: ref(categories.get(p.category)),
      description: p.description,
      material: "fabric",
      color: p.color,
      customOnly: p.customOnly,
      ...(p.category === "trousers" ? { price: 60000, openOrders: true } : {}),
      customizationEnabled: true,
      catalogVisible: true,
      featured: false,
      stock: 0,
      images,
      studioEdition: "2026-12",
    });
    added++;
  }
  if (added || old || cat?.title === "Jorts")
    await tx.commit({ visibility: "sync" });
  console.log({
    added,
    verified: await client.fetch(
      'count(*[_type=="product" && slug.current in $pieces && catalogVisible != false && defined(images[0].asset->url)])',
      { pieces: pieces.map((p) => p.slug) },
      { perspective: "published" },
    ),
  });
}
run().catch((e) => {
  console.error(
    e.statusCode || e.code || "Import failed",
    String(e.message).slice(0, 200),
  );
  process.exitCode = 1;
});
