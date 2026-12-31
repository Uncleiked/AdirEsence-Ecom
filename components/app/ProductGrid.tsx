import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ProductCard } from "./ProductCard";
import { MotionLink } from "@/components/storefront/MotionLink";
import type { FILTER_PRODUCTS_BY_NAME_QUERY_RESULT } from "@/sanity.types";
export function ProductGrid({
  products,
  overview,
}: {
  products: FILTER_PRODUCTS_BY_NAME_QUERY_RESULT;
  overview?: boolean;
}) {
  if (!products.length)
    return (
      <div className="sf-empty">
        <h2>No pieces found.</h2>
        <p>
          Try a different search or clear your filters to explore the full
          collection.
        </p>
        <MotionLink href="/shop" className="sf-button">
          See all pieces
        </MotionLink>
      </div>
    );
  return (
    <div className="sf-shop-grid">
      {products.map((product) =>
        overview && product.category?.slug ? (
          <div className="min-w-0" key={product._id}>
            <Link
              className="mb-2 flex min-h-11 items-center justify-between gap-1 border-b text-sm font-medium hover:text-brand-green focus-visible:underline"
              href={
                "/shop?category=" + encodeURIComponent(product.category.slug)
              }
            >
              <span>All {product.category.title || product.category.slug}</span>
              <ArrowUpRight size={17} className="shrink-0" aria-hidden="true" />
            </Link>
            <ProductCard product={product} />
          </div>
        ) : (
          <ProductCard key={product._id} product={product} />
        ),
      )}
    </div>
  );
}
