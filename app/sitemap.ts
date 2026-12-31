import type { MetadataRoute } from "next";
import { client } from "@/sanity/lib/client";
import { SITEMAP_PRODUCTS_QUERY } from "@/lib/sanity/queries/storefront";
import { collectionCopy } from "@/lib/commerce/shop-search";
import { groupFor } from "@/lib/commerce/categories";
import { styleGuides } from "@/lib/commerce/style-guides";
import { siteUrl } from "@/lib/seo";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    "/",
    "/shop",
    "/shop?view=all",
    "/adire",
    ...styleGuides.map((g) => "/adire/" + g.slug),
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
    const categories = new Set(
      products
        .flatMap((p) => [p.category, groupFor(p.category)?.slug])
        .filter((s): s is string => !!s && Object.hasOwn(collectionCopy, s)),
    );
    return [
      ...pages,
      ...Array.from(categories, (slug) => ({
        url: siteUrl("/shop?category=" + slug),
        changeFrequency: "weekly" as const,
      })),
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
