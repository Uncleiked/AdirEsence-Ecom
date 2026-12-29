import { collectionFabrics } from "@/lib/commerce/costs";
import {
  categoryHighlights,
  filterCollection,
} from "@/lib/commerce/collection";
import { collections } from "@/lib/commerce/categories";
import type { Metadata } from "next";
import { sanityFetch } from "@/sanity/lib/live";
import {
  FEATURED_PRODUCTS_QUERY,
  FILTER_PRODUCTS_BY_NAME_QUERY,
  FILTER_PRODUCTS_BY_RELEVANCE_QUERY,
} from "@/lib/sanity/queries/products";
import { ALL_CATEGORIES_QUERY } from "@/lib/sanity/queries/categories";
import { ProductSection } from "@/components/app/ProductSection";
import { CategoryTiles } from "@/components/app/CategoryTiles";
import { FeaturedCarousel } from "@/components/app/FeaturedCarousel";
import { pageMetadata } from "@/lib/seo";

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

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const params = await searchParams;
  return {
    ...pageMetadata(
      "The collection",
      "Explore Adire shirts, jorts, trousers, skirts, ties and matching sets. Find your colour, choose your fit and make it your own.",
      "/shop",
    ),
    robots: { index: Object.keys(params).length === 0, follow: true },
  };
}

export default async function ShopPage({ searchParams }: Props) {
  const params = await searchParams;
  const searchQuery = params.q || "";
  const categorySlug = params.category || "";
  const query =
    params.sort === "relevance" && searchQuery
      ? FILTER_PRODUCTS_BY_RELEVANCE_QUERY
      : FILTER_PRODUCTS_BY_NAME_QUERY;
  const [{ data: products }, { data: categories }, { data: featured }] =
    await Promise.all([
      sanityFetch({
        query,
        params: {
          searchQuery,
          categorySlug,
          material: params.material || "",
        },
      }),
      sanityFetch({ query: ALL_CATEGORIES_QUERY }),
      sanityFetch({ query: FEATURED_PRODUCTS_QUERY }),
    ]);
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
  return (
    <>
      {params.view === "all" &&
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
            : "Heritage patterns. Everyday pieces. All you."}
        </p>
      </div>
      <CategoryTiles categories={categories} activeCategory={categorySlug} />
      <div className="sf-width pb-20 pt-3">
        <ProductSection
          categories={categories}
          overview={overview}
          products={
            overview
              ? categoryHighlights(
                  filtered,
                  new Set(featured.map((item) => item._id)),
                )
              : filtered
          }
          searchQuery={searchQuery}
        />
      </div>
    </>
  );
}
