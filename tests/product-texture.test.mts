import assert from "node:assert/strict";
import test from "node:test";
import {
  productTexturePath,
  productTextureUpstream,
} from "../lib/product-texture.ts";
import { isLiveContentOriginAllowed } from "../lib/storefront-live.ts";

const asset = `${"a".repeat(40)}-1792x2390.png`;
test("WebGL images use the current site origin and retain the Sanity crop", () => {
  const path = productTexturePath(
    `https://cdn.sanity.io/images/project/production/${asset}?rect=100,200,500,900&w=1200`,
  );
  const request = new URL(path, "http://192.168.1.20:3000");
  assert.equal(request.origin, "http://192.168.1.20:3000");
  assert.equal(request.pathname, `/api/product-texture/${asset}`);
  assert.equal(request.searchParams.get("rect"), "100,200,500,900");
});
test("the image endpoint targets only the configured dataset and bounds decoded dimensions", () => {
  const upstream = productTextureUpstream(
    asset,
    null,
    "project1",
    "production",
  );
  assert.ok(upstream);
  assert.equal(upstream.origin, "https://cdn.sanity.io");
  assert.equal(upstream.pathname, `/images/project1/production/${asset}`);
  assert.equal(upstream.searchParams.get("w"), "1024");
  assert.equal(upstream.searchParams.get("h"), "1400");
  assert.equal(upstream.searchParams.get("fit"), "max");
  assert.equal(upstream.searchParams.get("fm"), "webp");
});
test("malformed and out-of-image crops are rejected before fetching", () => {
  for (const rect of [
    "1,2,0,5",
    "0,0,2000,1000",
    "-1,0,100,100",
    "0,0,1,1&url=elsewhere",
    "0,0,1.5,5",
  ]) {
    assert.equal(
      productTextureUpstream(asset, rect, "project1", "production"),
      null,
    );
  }
  assert.equal(
    productTextureUpstream(
      asset,
      "100,200,500,900",
      "project1",
      "production",
    )?.searchParams.get("rect"),
    "100,200,500,900",
  );
});
test("arbitrary URLs, path traversal and excessive dimensions cannot become proxy requests", () => {
  assert.throws(() => productTexturePath(`https://example.com/${asset}`));
  for (const candidate of [
    "../../secret",
    `https://example.com/${asset}`,
    `${"a".repeat(40)}-0x20.png`,
    `${"a".repeat(40)}-99999x20.png`,
  ]) {
    assert.equal(
      productTextureUpstream(candidate, null, "project1", "production"),
      null,
    );
  }
  assert.equal(
    productTextureUpstream(asset, null, "../other", "production"),
    null,
  );
});
test("live subscriptions require an exact approved origin while LAN and previews can use server data", () => {
  const origins = "http://localhost:3000, https://shop.example.com/";
  assert.equal(
    isLiveContentOriginAllowed("http://localhost:3000", origins),
    true,
  );
  assert.equal(
    isLiveContentOriginAllowed("https://shop.example.com", origins),
    true,
  );
  assert.equal(
    isLiveContentOriginAllowed("http://localhost:3100", origins),
    false,
  );
  assert.equal(
    isLiveContentOriginAllowed("http://192.168.1.20:3000", origins),
    false,
  );
  assert.equal(
    isLiveContentOriginAllowed("https://shop.example.com.evil", origins),
    false,
  );
});
