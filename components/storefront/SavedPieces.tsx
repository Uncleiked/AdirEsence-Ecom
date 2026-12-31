"use client";
import { useEffect, useState, useTransition } from "react";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { getSavedProducts } from "@/lib/actions/wishlist";
import { ProductCard } from "@/components/app/ProductCard";
import { MotionLink } from "@/components/storefront/MotionLink";
import type { WISHLIST_PRODUCTS_QUERY_RESULT } from "@/sanity.types";
export function SavedPieces() {
  const ids = useWishlistStore((state) => state.ids);
  const hydrated = useWishlistStore((state) => state.hydrated);
  const [products, setProducts] = useState<WISHLIST_PRODUCTS_QUERY_RESULT>([]);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    if (!hydrated || !ids.length) return;
    let active = true;
    startTransition(async () => {
      try {
        const result = await getSavedProducts(ids);
        if (active) {
          setProducts(result);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      }
    });
    return () => {
      active = false;
    };
  }, [ids, hydrated]);
  if (!hydrated || pending)
    return (
      <p role="status" className="py-12 text-muted-foreground">
        Finding your saved pieces…
      </p>
    );
  if (!ids.length)
    return (
      <div className="sf-empty">
        <h2>Keep a little inspiration.</h2>
        <p>
          Tap the heart on a piece to save it here. Your saved pieces stay on
          this device.
        </p>
        <MotionLink href="/shop" className="sf-button">
          Explore the collection
        </MotionLink>
      </div>
    );
  if (error)
    return (
      <div className="sf-empty">
        <h2>Your pieces couldn’t load.</h2>
        <p>Check your connection, then reload this page to try again.</p>
        <button
          type="button"
          className="sf-button"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </div>
    );
  const visible = products.filter((product) => ids.includes(product._id));
  return (
    <>
      {visible.length < ids.length && (
        <p className="sf-size-help mb-6">
          Some saved pieces are no longer available in the collection.
        </p>
      )}
      <div className="sf-product-grid">
        {visible.map((product) => (
          <ProductCard product={product} key={product._id} />
        ))}
      </div>
    </>
  );
}
