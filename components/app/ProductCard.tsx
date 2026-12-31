"use client";

import { useRef } from "react";
import Image from "@/components/storefront/SanityImage";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { listingOffer } from "@/lib/customization/purchase";
import { formatPrice } from "@/lib/utils";
import { productImage } from "@/lib/storefront";
import { AddToCartButton } from "@/components/app/AddToCartButton";
import { purchaseSizing } from "@/lib/sizing/garment-sizing";
import { WishlistButton } from "@/components/storefront/WishlistButton";
import { MotionLink } from "@/components/storefront/MotionLink";
import { useStorefrontMotion } from "@/components/storefront/MotionProvider";
import type { FILTER_PRODUCTS_BY_NAME_QUERY_RESULT } from "@/sanity.types";

gsap.registerPlugin(useGSAP);
type Product = FILTER_PRODUCTS_BY_NAME_QUERY_RESULT[number];

export function ProductCard({ product }: { product: Product }) {
  const { enabled } = useStorefrontMotion();
  const root = useRef<HTMLElement>(null);
  const images = (product.images ?? []).filter((image) => image.asset?.url);
  const main = productImage(images[0], 750);
  const alternate = productImage(images[1], 750);
  const sizingMode = purchaseSizing(product.category);
  const stock = product.stock ?? 0;
  const offer = listingOffer(product);
  useGSAP(
    (_context, contextSafe) => {
      if (!contextSafe || !enabled) return;
      const element = root.current;
      if (!element) return;
      const media = gsap.matchMedia();
      media.add("(min-width: 0px)", () => {
        const timeline = gsap
          .timeline({
            paused: true,
            defaults: { duration: 0.55, ease: "power3.out" },
          })
          .to(".sf-card-image-main", { scale: 1.085, y: -8 }, 0)
          .to(
            ".sf-card-view",
            { autoAlpha: 1, scale: 1, y: 0, duration: 0.35 },
            0.05,
          );
        if (alternate)
          timeline.to(
            ".sf-card-image--alternate",
            { opacity: 1, scale: 1.085, y: -8 },
            0,
          );
        const enter = contextSafe(() => {
          timeline.play();
        });
        const leave = contextSafe(() => {
          timeline.reverse();
        });
        element.addEventListener("mouseenter", enter);
        element.addEventListener("mouseleave", leave);
        element.addEventListener("focusin", enter);
        element.addEventListener("focusout", leave);
        return () => {
          element.removeEventListener("mouseenter", enter);
          element.removeEventListener("mouseleave", leave);
          element.removeEventListener("focusin", enter);
          element.removeEventListener("focusout", leave);
        };
      });
      media.add("(hover: hover) and (pointer: fine)", () => {
        const image = element.querySelector(".sf-card-media-link");
        if (!image) return;
        const rotate = gsap.quickTo(image, "rotation", {
          duration: 0.65,
          ease: "power3.out",
        });
        const move = (event: PointerEvent) => {
          const rect = element.getBoundingClientRect();
          rotate(
            gsap.utils.clamp(
              -1,
              1,
              ((event.clientX - rect.left) / rect.width - 0.5) * 2,
            ) * 5,
          );
        };
        const reset = () => rotate(0);
        element.addEventListener("pointermove", move);
        element.addEventListener("pointerleave", reset);
        return () => {
          element.removeEventListener("pointermove", move);
          element.removeEventListener("pointerleave", reset);
        };
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [alternate, enabled], revertOnUpdate: true },
  );
  return (
    <article className="sf-product-card" ref={root}>
      <div className="sf-card-media">
        <Link
          href={`/shop/products/${product.slug}`}
          className="sf-card-media-link"
          aria-label={`View ${product.name}`}
        >
          {main ? (
            <>
              <div className="sf-card-image sf-card-image-main">
                <Image
                  src={main}
                  alt={images[0]?.alt || product.name || "Adire piece"}
                  fill
                  sizes="(max-width: 767px) 48vw, (max-width: 1100px) 33vw, 25vw"
                />
              </div>
              {alternate && (
                <div className="sf-card-image sf-card-image--alternate">
                  <Image
                    src={alternate}
                    alt={images[1]?.alt || `${product.name} — alternative view`}
                    fill
                    sizes="(max-width: 767px) 48vw, 25vw"
                  />
                </div>
              )}
            </>
          ) : (
            <span className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-muted-foreground">
              Photograph coming soon
            </span>
          )}
        </Link>
        <span className="sf-card-view" aria-hidden="true">
          Meet your next favourite
        </span>
        <div className="sf-card-wishlist">
          <WishlistButton
            productId={product._id}
            name={product.name || "piece"}
          />
        </div>
        {!offer.price && !product.price && (
          <span className="sf-card-status">New design</span>
        )}
      </div>
      <p className="sf-card-category">
        {product.category?.title || "The collection"}
        {product.previewPatternName && " · " + product.previewPatternName}
      </p>
      <div className="sf-card-description">
        <Link href={`/shop/products/${product.slug}`}>
          <h3>{product.name}</h3>
        </Link>
        <p>
          {offer.price
            ? (offer.variable ? "From " : "") + formatPrice(offer.price)
            : offer.hasCuts
              ? "Check colours"
              : "Not available"}
        </p>
      </div>
      <div className="sf-card-purchase">
        {!offer.price || product.customOnly || offer.hasCuts ? (
          <MotionLink href={`/shop/products/${product.slug}`}>
            {offer.hasCuts || offer.price
              ? sizingMode === "none"
                ? "Choose colour"
                : "Choose your fit"
              : "Explore this design"}
          </MotionLink>
        ) : sizingMode === "none" ? (
          <AddToCartButton
            productId={product._id}
            name={product.name || "Adire piece"}
            price={offer.price}
            image={main}
            stock={stock}
            slug={product.slug || ""}
          />
        ) : (
          <MotionLink href={`/shop/products/${product.slug}`}>
            {sizingMode === "alpha" ? "Choose your size" : "Choose your fit"}
          </MotionLink>
        )}
      </div>
    </article>
  );
}
