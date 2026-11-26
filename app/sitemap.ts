import type { MetadataRoute } from "next";
import { client } from "@/sanity/lib/client";
import { SITEMAP_PRODUCTS_QUERY } from "@/lib/sanity/queries/storefront";
import { siteUrl } from "@/lib/seo";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    "/",
    "/shop",
    "/about",
    "/contact",
    "/size-guide",
    "/faq",
    "/shipping-returns",
  ].map((path) => ({
    url: siteUrl(path),
    changeFrequency:
      path === "/shop" ? ("daily" as const) : ("monthly" as const),
    priority: path === "/" ? 1 : path === "/shop" ? 0.9 : 0.6,
  }));
  try {
    const products = await client.fetch(SITEMAP_PRODUCTS_QUERY);
    return [
      ...pages,
      ...products
        .filter((p) => p.slug)
        .map((p) => ({
          url: siteUrl(`/shop/products/${p.slug}`),
          lastModified: p._updatedAt,
          changeFrequency: "weekly" as const,
          priority: 0.8,
        })),
    ];
  } catch {
    return pages;
  }
}
