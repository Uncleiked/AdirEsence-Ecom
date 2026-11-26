"use client";
import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { ProductFilters } from "./ProductFilters";
import { ProductGrid } from "./ProductGrid";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import type {
  ALL_CATEGORIES_QUERYResult,
  FILTER_PRODUCTS_BY_NAME_QUERYResult,
} from "@/sanity.types";

export function ProductSection({
  categories,
  products,
  searchQuery,
}: {
  categories: ALL_CATEGORIES_QUERYResult;
  products: FILTER_PRODUCTS_BY_NAME_QUERYResult;
  searchQuery: string;
}) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <section aria-label="Shop products">
      <div className="sf-products-toolbar">
        <p aria-live="polite">
          {products.length} {products.length === 1 ? "piece" : "pieces"}
          {searchQuery && <> for “{searchQuery}”</>}
        </p>
        <button
          type="button"
          className="sf-link sf-desktop-filter-toggle"
          onClick={() => setDesktopOpen(!desktopOpen)}
          aria-expanded={desktopOpen}
          aria-controls="desktop-product-filters"
        >
          <SlidersHorizontal className="h-4 w-4" />
          {desktopOpen ? "Hide filters" : "Show filters"}
        </button>
        <button
          type="button"
          className="sf-link sf-mobile-filter-toggle"
          onClick={() => setMobileOpen(true)}
        >
          <SlidersHorizontal className="h-4 w-4" />
          Filter & sort
        </button>
      </div>
      <div
        className={`sf-products-layout ${desktopOpen ? "" : "sf-products-layout--full"}`}
      >
        {desktopOpen && (
          <aside id="desktop-product-filters" className="sf-desktop-filters">
            <ProductFilters categories={categories} />
          </aside>
        )}
        <div className="min-w-0">
          <ProductGrid products={products} />
        </div>
      </div>
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent className="sf-menu overflow-y-auto">
          <SheetTitle>Find your piece</SheetTitle>
          <SheetDescription>
            Search, filter and sort the collection.
          </SheetDescription>
          <div className="mt-7">
            <ProductFilters categories={categories} />
          </div>
          <button
            type="button"
            className="sf-button mt-6 w-full"
            onClick={() => setMobileOpen(false)}
          >
            Show pieces
          </button>
        </SheetContent>
      </Sheet>
    </section>
  );
}
