const assetPattern = /^([a-f0-9]{40})-(\d+)x(\d+)\.(png|jpe?g|webp|avif)$/i;

/** WebGL and canvas sampling require same-origin or explicitly CORS-enabled images. */
export function productTexturePath(source: string) {
  const url = new URL(source);
  if (url.protocol !== "https:" || url.hostname !== "cdn.sanity.io")
    throw new Error("Unsupported product image source");
  const asset = url.pathname.split("/").pop() || "";
  if (!assetPattern.test(asset)) throw new Error("Invalid product image asset");
  const rect = url.searchParams.get("rect");
  return `/api/product-texture/${asset}${rect ? `?rect=${encodeURIComponent(rect)}` : ""}`;
}

/** The proxy can fetch only immutable image assets from this Sanity dataset. */
export function productTextureUpstream(
  asset: string,
  rect: string | null,
  projectId: string,
  dataset: string,
) {
  const match = asset.match(assetPattern);
  if (
    !match ||
    !/^[a-z0-9]+$/.test(projectId) ||
    !/^[a-z0-9_-]+$/i.test(dataset)
  )
    return null;
  const width = Number(match[2]),
    height = Number(match[3]);
  if (width < 1 || height < 1 || width > 50_000 || height > 50_000) return null;
  const url = new URL(
    `https://cdn.sanity.io/images/${projectId}/${dataset}/${asset}`,
  );
  if (rect !== null) {
    if (!/^\d+,\d+,\d+,\d+$/.test(rect)) return null;
    const [x, y, w, h] = rect.split(",").map(Number);
    if (!w || !h || x + w > width || y + h > height) return null;
    url.searchParams.set("rect", rect);
  }
  url.searchParams.set("w", "1024");
  url.searchParams.set("h", "1400");
  url.searchParams.set("fit", "max");
  url.searchParams.set("fm", "webp");
  url.searchParams.set("q", "85");
  return url;
}
