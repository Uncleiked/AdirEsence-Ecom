"use client";
import Link from "next/link";
import Image from "@/components/storefront/SanityImage";
import { useSearchParams } from "next/navigation";
import { DyeMark } from "@/components/storefront/DyeMark";
import { productImage } from "@/lib/storefront";
import type { ALL_CATEGORIES_QUERYResult } from "@/sanity.types";

export function CategoryTiles({
  categories,
  activeCategory,
}: {
  categories: ALL_CATEGORIES_QUERYResult;
  activeCategory?: string;
}) {
  const current = useSearchParams();
  const href = (slug?: string | null) => {
    const params = new URLSearchParams(current.toString());
    if (slug) params.set("category", slug);
    else params.delete("category");
    return `/shop${params.size ? "?" + params.toString() : ""}`;
  };
  return (
    <nav className="sf-width sf-category-strip" aria-label="Shop by category">
      <Link
        href={href()}
        className="sf-category-chip"
        aria-current={!activeCategory ? "page" : undefined}
      >
        <span className="sf-category-chip-image grid place-items-center">
          <DyeMark className="h-6 w-6 text-brand-green" />
        </span>
        All pieces
      </Link>
      {categories
        .filter((c) => c.slug)
        .map((category) => {
          const src = productImage(category.image, 120);
          return (
            <Link
              key={category._id}
              href={href(category.slug)}
              className="sf-category-chip"
              aria-current={
                activeCategory === category.slug ? "page" : undefined
              }
            >
              <span className="sf-category-chip-image">
                {src && <Image src={src} alt="" fill sizes="42px" />}
              </span>
              {category.title}
            </Link>
          );
        })}
    </nav>
  );
}
