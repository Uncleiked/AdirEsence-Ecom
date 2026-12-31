"use client";
import Link from "next/link";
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
  ALL_CATEGORIES_QUERY_RESULT,
  FILTER_PRODUCTS_BY_NAME_QUERY_RESULT,
} from "@/sanity.types";

export function ProductSection({
  categories,
  products,
  searchQuery,
  overview,
}: {
  categories: ALL_CATEGORIES_QUERY_RESULT;
  products: FILTER_PRODUCTS_BY_NAME_QUERY_RESULT;
  searchQuery: string;
  overview?: boolean;
}) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <section aria-label="Shop products">
      <div className="sf-products-toolbar">
        <p aria-live="polite">
          {products.length}{" "}
          {overview
            ? products.length === 1
              ? "category"
              : "categories"
            : products.length === 1
              ? "piece"
              : "pieces"}
          {overview && (
            <Link
              className="ml-3 inline-block underline underline-offset-4"
              href="/shop?view=all"
            >
              View every piece
            </Link>
          )}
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
          <ProductGrid products={products} overview={overview} />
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
