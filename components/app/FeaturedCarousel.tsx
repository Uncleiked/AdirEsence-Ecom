"use client";
import { useRef, useState } from "react";
import Image from "@/components/storefront/SanityImage";
import { ChevronLeft, ChevronRight } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { MotionLink } from "@/components/storefront/MotionLink";
import { productImage } from "@/lib/storefront";
import { formatPrice } from "@/lib/utils";
import type { FEATURED_PRODUCTS_QUERYResult } from "@/sanity.types";

gsap.registerPlugin(useGSAP);

export function FeaturedCarousel({
  products,
}: {
  products: FEATURED_PRODUCTS_QUERYResult;
}) {
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const product = products[index] || products[0];
  const select = (next: number) =>
    setIndex((next + products.length) % products.length);
  const source = productImage(product?.images?.[0], 1000);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".sf-featured-motion", {
          autoAlpha: 0,
          y: 12,
          duration: 0.55,
          ease: "power3.out",
          stagger: 0.04,
        });
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [index], revertOnUpdate: true },
  );
  if (!product) return null;
  return (
    <section
      className="sf-shop-hero"
      ref={root}
      aria-label="Featured pieces"
      aria-roledescription="carousel"
      onTouchStart={(event) => {
        const p = event.touches[0];
        swipe.current = { x: p.clientX, y: p.clientY };
      }}
      onTouchEnd={(event) => {
        const start = swipe.current,
          end = event.changedTouches[0];
        if (
          start &&
          Math.abs(end.clientX - start.x) > 45 &&
          Math.abs(end.clientX - start.x) > Math.abs(end.clientY - start.y)
        )
          select(index + (end.clientX < start.x ? 1 : -1));
        swipe.current = null;
      }}
    >
      <div className="sf-width sf-featured">
        <div className="sf-featured-media sf-featured-motion">
          {source && (
            <Image
              src={source}
              alt={product.name || "Featured Adire piece"}
              fill
              sizes="(max-width: 767px) 100vw, 50vw"
              priority
            />
          )}
        </div>
        <div className="sf-featured-copy">
          <div
            className="sf-featured-motion"
            aria-live="polite"
            aria-atomic="true"
          >
            <p className="text-sm text-muted-foreground">
              In the pattern · {product.category?.title}
            </p>
            <h2 className="sf-display">{product.name}</h2>
            <p className="sf-featured-price">{formatPrice(product.price)}</p>
            <MotionLink
              href={`/shop/products/${product.slug}`}
              className="sf-button"
            >
              Discover this piece
            </MotionLink>
          </div>
          {products.length > 1 && (
            <div className="sf-featured-controls">
              <button
                type="button"
                className="sf-icon-button"
                aria-label="Previous featured piece"
                onClick={() => select(index - 1)}
              >
                <ChevronLeft />
              </button>
              <span>
                {index + 1} / {products.length}
              </span>
              <button
                type="button"
                className="sf-icon-button"
                aria-label="Next featured piece"
                onClick={() => select(index + 1)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
