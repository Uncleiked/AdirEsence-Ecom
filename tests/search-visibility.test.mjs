import assert from "node:assert/strict";
import test from "node:test";
import { existsSync } from "node:fs";
import { searchQuestions } from "../scripts/search-questions.mjs";
import { guideForSearch, styleGuides } from "../lib/commerce/style-guides.ts";
import { collectionMeta, collectionCopy } from "../lib/commerce/shop-search.ts";
import { siteUrl, pageMetadata } from "../lib/seo.ts";

test("the editorial bank contains 30,000 distinct questions with safe cells and real paths", () => {
  const rows = searchQuestions();
  assert.equal(rows.length, 30000);
  assert.equal(new Set(rows.map((r) => r[0].toLowerCase())).size, rows.length);
  const paths = new Set([
    "/adire",
    "/size-guide",
    "/shipping-returns",
    ...styleGuides.map((g) => "/adire/" + g.slug),
    ...Object.keys(collectionCopy).map((s) => "/shop?category=" + s),
  ]);
  for (const [question, ...fields] of rows) {
    assert.match(question, /\?$/);
    assert.ok(paths.has(fields[2]));
    assert.ok(
      [question, ...fields].every((v) => v && !/^[+@=\-]|[\r\n]/.test(v)),
    );
  }
  for (const term of [
    "Kampala",
    "cultural wear",
    "modern fashion",
    "cool",
    "aesthetic",
    "Lagos",
    "styl",
    "Ankara",
    "Adire",
    "Àdìrẹ",
  ]) {
    assert.ok(
      rows.some(([q]) => q.includes(term)),
      term,
    );
  }
});
test("specific buying guides link to existing collections and their own photographs", () => {
  for (const g of styleGuides) {
    assert.ok(existsSync("public" + g.photo));
    assert.ok(collectionCopy[g.shop]);
    assert.equal(
      pageMetadata(g.title, g.description, "/adire/" + g.slug).alternates
        .canonical,
      siteUrl("/adire/" + g.slug),
    );
  }
  assert.equal(guideForSearch("shop KAMPALA in Lagos").slug, "kampala");
  assert.equal(guideForSearch("cool modern fashion").slug, "modern-fashion");
  assert.equal(guideForSearch("indigo shirt"), undefined);
});
test("tracking parameters consolidate under the collection URL while private filters stay excluded", () => {
  const campaign = collectionMeta({
    category: "shirts",
    utm_source: "chatgpt.com",
    gclid: "123",
  });
  assert.equal(campaign.index, true);
  assert.equal(campaign.path, "/shop?category=shirts");
  assert.equal(
    collectionMeta({ q: "Kampala", utm_source: "bing" }).index,
    false,
  );
  const previous = process.env.NEXT_PUBLIC_BASE_URL;
  try {
    process.env.NEXT_PUBLIC_BASE_URL = "https://adiressence.store";
    assert.equal(siteUrl("/shop"), "https://www.adiressence.store/shop");
    process.env.NEXT_PUBLIC_BASE_URL = "http://localhost:3000";
    assert.equal(siteUrl("/shop"), "http://localhost:3000/shop");
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_BASE_URL;
    else process.env.NEXT_PUBLIC_BASE_URL = previous;
  }
});
