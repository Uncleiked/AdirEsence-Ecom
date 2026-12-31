// Signed-out smoke check. Read a small sample only. Never submit URLs or follow redirects.
import assert from "node:assert/strict";
import { styleGuides } from "../lib/commerce/style-guides.ts";

const site = "https://www.adiressence.store";
const origin = new URL(process.argv[2] || site);
assert.ok(
  origin.origin === site ||
    (origin.protocol === "http:" &&
      ["localhost", "127.0.0.1"].includes(origin.hostname)),
  "Use the production origin or a local test server.",
);
const expected = new URL(process.argv[3] || site).origin;
async function read(path) {
  const url = new URL(path, origin);
  assert.equal(url.origin, origin.origin);
  const res = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(30000),
  });
  assert.equal(res.status, 200, path + " returned HTTP " + res.status);
  assert.doesNotMatch(
    res.headers.get("x-robots-tag") || "",
    /noindex|none/i,
    path + " blocked by HTTP header",
  );
  return res.text();
}
function attr(tag, key) {
  return tag
    .match(new RegExp("\\s" + key + '="([^"]*)"', "i"))?.[1]
    ?.replaceAll("&amp;", "&");
}
async function checkPage(path, expectedType) {
  const html = await read(path);
  const tags = html.match(/<(?:meta|link)\s[^>]*>/gi) || [];
  const canon = tags.filter((t) => attr(t, "rel") === "canonical");
  const resolved = new URL(path, expected).href;
  assert.equal(canon.length, 1, path + " needs one canonical link");
  assert.equal(
    new URL(attr(canon[0], "href")).href,
    resolved,
    path + " has the wrong canonical link",
  );
  assert.ok(
    tags.some((t) => attr(t, "name") === "description" && attr(t, "content")),
    path + " missing description",
  );
  for (const t of tags)
    if (["robots", "googlebot"].includes(attr(t, "name")))
      assert.doesNotMatch(
        attr(t, "content") || "",
        /noindex|none/i,
        path + " excludes search",
      );
  assert.match(html, /<title>[^<]+<\/title>/i, path + " missing title");
  assert.match(html, /<h1[\s>]/i, path + " missing main heading");
  const data = [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]+?)<\/script>/gi,
    ),
  ].flatMap((m) => {
    const doc = JSON.parse(m[1]);
    return doc["@graph"] || [doc];
  });
  const node = data.find((n) => n["@type"] === expectedType);
  assert.ok(
    node,
    path +
      " missing " +
      expectedType +
      " structured data. Check the live catalogue.",
  );
  assert.equal(
    new URL(node.url).href,
    resolved,
    path + " inconsistent structured data URL",
  );
  if (expectedType === "Product") {
    assert.ok(
      node.name && node.image?.length,
      path + " needs a name and photo",
    );
    if (node.offers) {
      assert.ok(
        node.offers.price > 0 &&
          node.offers.priceCurrency === "NGN" &&
          node.offers.url === resolved &&
          node.offers.availability,
        path + " invalid offer",
      );
    } else
      console.warn(
        "No priced offer on this sample. Review stock and pricing in Inventory.",
        path,
      );
  }
  console.log("OK", path, expectedType);
}
const robots = await read("/robots.txt");
assert.match(robots, /^User-Agent:\s*\*\s*$/im);
assert.match(robots, /^Allow:\s*\/\s*$/im);
assert.ok(
  robots.includes("Sitemap: " + expected + "/sitemap.xml"),
  "Check robots sitemap host",
);
assert.doesNotMatch(robots, /^Disallow:\s*\/(?:shop|adire)?\/?\s*$/im);
for (const path of [
  "/admin",
  "/insights",
  "/shop/checkout",
  "/shop/orders",
  "/api/",
])
  assert.ok(
    robots.toLowerCase().includes("disallow: " + path),
    "Missing crawler exclusion " + path,
  );
const xml = await read("/sitemap.xml");
const paths = new Set();
for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const url = new URL(m[1].replaceAll("&amp;", "&"));
  assert.equal(url.origin, expected, "Sitemap points to a different origin");
  assert.doesNotMatch(
    url.pathname,
    /^\/(?:api|insights|admin|studio|tailors|rider|shop\/(?:orders|checkout))\b/,
  );
  paths.add(url.pathname + url.search);
}
const product = [...paths].find((p) => p.startsWith("/shop/products/"));
const category = [...paths].find((p) => p.startsWith("/shop?category="));
assert.ok(
  product && category,
  "No published categories or products. Check Sanity and refresh the sitemap.",
);
console.log("OK", paths.size, "sitemap URLs and robots.txt");
for (const [path, type] of [
  ["/", "WebSite"],
  ["/shop", "CollectionPage"],
  ["/adire", "WebPage"],
  ...styleGuides.map((g) => ["/adire/" + g.slug, "WebPage"]),
  [category, "CollectionPage"],
  [product, "Product"],
]) {
  assert.ok(paths.has(path), "Missing from sitemap " + path);
  await checkPage(path, type);
}
console.log(
  "Public sample passed. Inspect live URLs in Search Console to confirm indexing.",
);
