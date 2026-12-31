import { collectionFabrics } from "@/lib/commerce/costs";
import {
  categoryHighlights,
  filterCollection,
} from "@/lib/commerce/collection";
import { collections } from "@/lib/commerce/categories";
import type { Metadata } from "next";
import { optionalContent, storefrontCategories } from "@/sanity/lib/live";
import {
  FEATURED_PRODUCTS_QUERY,
  FILTER_PRODUCTS_BY_NAME_QUERY,
  FILTER_PRODUCTS_BY_RELEVANCE_QUERY,
} from "@/lib/sanity/queries/products";
import { CatalogueUnavailable } from "@/components/storefront/CatalogueUnavailable";
import { ProductSection } from "@/components/app/ProductSection";
import { CategoryTiles } from "@/components/app/CategoryTiles";
import { FeaturedCarousel } from "@/components/app/FeaturedCarousel";
import { pageMetadata, structuredData, siteUrl } from "@/lib/seo";
import { collectionMeta } from "@/lib/commerce/shop-search";
import { cache } from "react";
import { guideForSearch, styleGuides } from "@/lib/commerce/style-guides";
import Link from "next/link";

interface Props {
  searchParams: Promise<{
    q?: string;
    view?: string;
    category?: string;
    color?: string;
    material?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
    inStock?: string;
  }>;
}

// Next can supply an array for repeated query parameters. Normalise before
// passing values to GROQ, filters or metadata.
function normalise(input: Awaited<Props["searchParams"]>) {
  return Object.fromEntries(
    Object.entries(input).map(([k, v]) => [
      k,
      String(Array.isArray(v) ? v[0] : v)
        .trim()
        .slice(0, 200),
    ]),
  );
}
const productsFor = cache(
  async (
    searchQuery: string,
    categorySlug: string,
    material: string,
    sort: string,
  ) => {
    const query =
      sort === "relevance" && searchQuery
        ? FILTER_PRODUCTS_BY_RELEVANCE_QUERY
        : FILTER_PRODUCTS_BY_NAME_QUERY;
    return (
      await optionalContent({
        query,
        params: { searchQuery, categorySlug, material },
      })
    ).data;
  },
);

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const input = await searchParams;
  const params = normalise(input);
  const meta = collectionMeta(params);
  const hasProducts =
    meta.index &&
    (!params.category ||
      ((await productsFor("", params.category, "", ""))?.length ?? 0) > 0);
  return {
    ...pageMetadata(meta.title, meta.description, meta.path),
    robots: {
      index: hasProducts && !Object.values(input).some(Array.isArray),
      follow: true,
    },
  };
}

export default async function ShopPage({ searchParams }: Props) {
  const params = normalise(await searchParams);
  const searchQuery = params.q || "";
  const relatedGuide = guideForSearch(searchQuery);
  const categorySlug = params.category || "";
  const [products, categories, featuredResult] = await Promise.all([
    productsFor(
      searchQuery,
      categorySlug,
      params.material || "",
      params.sort || "",
    ),
    storefrontCategories(),
    optionalContent({ query: FEATURED_PRODUCTS_QUERY }),
  ]);
  if (products === null) return <CatalogueUnavailable />;
  const featured = featuredResult.data ?? [];
  const fabrics = await collectionFabrics([...products, ...featured]);
  const filtered = filterCollection(products, fabrics, {
    colour: params.color,
    minPrice: Math.max(0, Number(params.minPrice) || 0),
    maxPrice: Math.max(0, Number(params.maxPrice) || 0),
    readyOnly: params.inStock === "true",
    sort: params.sort,
  });
  const overview =
    !categorySlug &&
    !searchQuery.trim() &&
    !params.color &&
    !params.material &&
    !params.minPrice &&
    !params.maxPrice &&
    params.inStock !== "true" &&
    params.view !== "all";
  const active = collections(categories)
    .flatMap((g) => [{ slug: g.slug, title: g.title }, ...g.children])
    .find((c) => c.slug === categorySlug);
  const visible = overview
    ? categoryHighlights(filtered, new Set(featured.map((item) => item._id)))
    : filtered;
  const meta = collectionMeta(params, visible.length > 0);
  return (
    <>
      {meta.index && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: structuredData({
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              name: meta.title,
              url: siteUrl(meta.path),
              description: meta.description,
              mainEntity: {
                "@type": "ItemList",
                itemListElement: visible
                  .filter((p) => p.slug)
                  .map((piece, i) => ({
                    "@type": "ListItem",
                    position: i + 1,
                    name: piece.name,
                    url: siteUrl("/shop/products/" + piece.slug),
                  })),
              },
            }),
          }}
        />
      )}
      {featured.length > 0 &&
        params.view === "all" &&
        !categorySlug &&
        !searchQuery &&
        !params.color &&
        !params.material &&
        !params.minPrice &&
        !params.maxPrice &&
        params.inStock !== "true" && (
          <FeaturedCarousel products={filterCollection(featured, fabrics)} />
        )}
      <div className="sf-width sf-shop-heading">
        <h1 className="sf-display">{active?.title || "The collection."}</h1>
        <p>
          {overview
            ? "One piece from each category. Explore a style to see the full range."
            : meta.index
              ? meta.description
              : "Explore the pieces that match your selection."}
        </p>
        {relatedGuide && (
          <Link
            href={"/adire/" + relatedGuide.slug}
            className="inline-flex mt-4 font-semibold underline underline-offset-4"
          >
            {relatedGuide.link}
          </Link>
        )}
      </div>
      <CategoryTiles categories={categories} activeCategory={categorySlug} />
      <div className="sf-width pb-20 pt-3">
        <ProductSection
          categories={categories}
          overview={overview}
          products={visible}
          searchQuery={searchQuery}
        />
        <nav
          aria-label="More ways to shop"
          className="mt-12 flex flex-wrap items-center gap-6 border-t pt-6 text-sm font-semibold underline underline-offset-4"
        >
          <Link href="/adire">How to choose Adire clothing</Link>
          {styleGuides.map((g) => (
            <Link key={g.slug} href={"/adire/" + g.slug}>
              {g.link}
            </Link>
          ))}
          <Link href="/size-guide">Size guide</Link>
          <Link href="/shop?view=all">Browse all pieces</Link>
        </nav>
      </div>
    </>
  );
}
