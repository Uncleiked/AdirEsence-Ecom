import { ProductCard } from "./ProductCard";
import { MotionLink } from "@/components/storefront/MotionLink";
import type { FILTER_PRODUCTS_BY_NAME_QUERYResult } from "@/sanity.types";
export function ProductGrid({
  products,
}: {
  products: FILTER_PRODUCTS_BY_NAME_QUERYResult;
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
      {products.map((product) => (
        <ProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}
