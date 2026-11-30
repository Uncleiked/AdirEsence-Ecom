const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@sanity/client");
const fs = require("node:fs");
loadEnvConfig(process.cwd());
const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET,
  apiVersion: "2025-12-26",
  useCdn: false,
  perspective: "published",
});
(async () => {
  const data = await client.fetch(`{
    "products":*[_type=="product"&&catalogVisible!=false]{_id,name,"slug":slug.current,price,stock,"category":category->title,customizationEnabled,previewPattern,"images":images[]{crop,asset->{_id,url,metadata{hasAlpha,isOpaque,dimensions}}}},
    "hiddenSamples":count(*[_type=="product"&&catalogVisible==false]),
    "patterns":*[_type=="fabricPattern"]{_id,name,"texture":texture.asset->url},
    "materials":*[_type=="fabricMaterial"]{_id,colorName,colorHex,stockMeters,enabled}
  }`);
  fs.mkdirSync("output/catalog", { recursive: true });
  fs.writeFileSync("output/catalog/after.json", JSON.stringify(data, null, 2));
  console.log(
    JSON.stringify(
      {
        visibleClothing: data.products.length,
        hiddenSamples: data.hiddenSamples,
        patterns: data.patterns.length,
        materials: data.materials.length,
        unconfirmedFabricStock: data.materials.filter(
          (m) => m.stockMeters === 0,
        ).length,
        allTransparent: data.products.every((p) =>
          p.images?.every(
            (i) => i.asset?.metadata?.hasAlpha && !i.asset.metadata.isOpaque,
          ),
        ),
        allCropped: data.products.every((p) => p.images?.every((i) => i.crop)),
        gowns: data.products
          .filter((p) => p.category === "Gowns")
          .map((p) => p.name),
        corsets: data.products
          .filter((p) => p.category === "Corsets")
          .map((p) => p.name),
      },
      null,
      2,
    ),
  );
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
