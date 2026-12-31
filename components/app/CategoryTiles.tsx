"use client";
import { collections } from "@/lib/commerce/categories";
import Link from "next/link";
import Image from "@/components/storefront/SanityImage";
import { useSearchParams } from "next/navigation";
import { DyeMark } from "@/components/storefront/DyeMark";
import { productImage } from "@/lib/storefront";
import type { ALL_CATEGORIES_QUERY_RESULT } from "@/sanity.types";

export function CategoryTiles({
  categories,
  activeCategory,
}: {
  categories: ALL_CATEGORIES_QUERY_RESULT;
  activeCategory?: string;
}) {
  const current = useSearchParams();
  const href = (slug?: string | null) => {
    if (!slug) return "/shop";
    const params = new URLSearchParams(current.toString());
    params.delete("view");
    params.set("category", slug);
    return `/shop${params.size ? "?" + params.toString() : ""}`;
  };
  const menu = collections(categories);
  const currentGroup = menu.find(
    (g) =>
      g.slug === activeCategory ||
      g.children.some((c) => c.slug === activeCategory),
  );
  return (
    <>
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
        {menu.map((category) => {
          const src = productImage(category.image, 120);
          return (
            <Link
              key={category._id}
              href={href(category.slug)}
              className="sf-category-chip"
              aria-current={
                currentGroup?.slug === category.slug ? "page" : undefined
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
      {!!currentGroup?.children.length && (
        <nav
          aria-label={currentGroup.title + " styles"}
          className="sf-width flex flex-wrap items-center gap-x-6 gap-y-1 py-3 text-sm"
        >
          {[
            { slug: currentGroup.slug, title: "All " + currentGroup.title },
            ...currentGroup.children,
          ].map((c) => (
            <Link
              key={c.slug}
              href={href(c.slug)}
              className="py-2 underline-offset-8 aria-[current=page]:font-semibold aria-[current=page]:underline"
              aria-current={activeCategory === c.slug ? "page" : undefined}
            >
              {c.title}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
