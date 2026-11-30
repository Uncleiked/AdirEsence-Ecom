const { loadEnvConfig } = require("@next/env");
const { createClient } = require("@sanity/client");
const fs = require("node:fs");
const path = require("node:path");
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
    "products": *[_type == "product"]{_id,_rev,name,"slug":slug.current,price,stock,featured,catalogVisible,material,color,description,"category":category->{_id,title,"slug":slug.current,sizingMode},"images":images[]{_key,alt,crop,asset->{_id,url,metadata{dimensions,hasAlpha,isOpaque}}}},
    "categories": *[_type == "category"]{_id,title,"slug":slug.current,sizingMode,"image":image.asset->url},
    "storefront": *[_type in ["storefront","hero","about"]]{_id,_type,title,"image":image.asset->url,"storyImage":storyImage.asset->url,heroProduct,featuredProducts}
  }`);
  fs.mkdirSync("output/catalog", { recursive: true });
  const baselinePath = "output/catalog/before.json";
  if (!fs.existsSync(baselinePath))
    fs.writeFileSync(baselinePath, JSON.stringify(data, null, 2));
  fs.writeFileSync(
    "output/catalog/latest-audit.json",
    JSON.stringify(data, null, 2),
  );
  console.log(
    JSON.stringify(
      {
        products: data.products.length,
        visible: data.products.filter((p) => p.catalogVisible !== false).length,
        categories: data.categories.length,
        report: "output/catalog/latest-audit.json",
        baselinePreserved: true,
      },
      null,
      2,
    ),
  );
})().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
