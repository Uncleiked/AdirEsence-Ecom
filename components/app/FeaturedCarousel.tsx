"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import Autoplay from "embla-carousel-autoplay";
import Image from "@/components/storefront/SanityImage";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionLink } from "@/components/storefront/MotionLink";
import { useStorefrontMotion } from "@/components/storefront/MotionProvider";
import { useElementActivity } from "@/hooks/use-element-activity";
import { productImage } from "@/lib/storefront";
import { listingOffer } from "@/lib/customization/purchase";
import { formatPrice } from "@/lib/utils";
import type { FEATURED_PRODUCTS_QUERY_RESULT } from "@/sanity.types";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function FeaturedCarousel({
  products,
}: {
  products: FEATURED_PRODUCTS_QUERY_RESULT;
}) {
  const root = useRef<HTMLElement>(null);
  const { enabled, toggle } = useStorefrontMotion();
  const [paused, setPaused] = useState(false);
  const [index, setIndex] = useState(0);
  const autoplay = useMemo(
    () =>
      Autoplay({
        delay: 4500,
        playOnInit: false,
        stopOnInteraction: false,
        stopOnMouseEnter: false,
        stopOnFocusIn: false,
      }),
    [],
  );
  const [viewport, api] = useEmblaCarousel({ loop: true, align: "start" }, [
    autoplay,
  ]);
  const active = useElementActivity(
    root,
    enabled && !paused && products.length > 1,
  );
  const selected = useCallback(() => {
    if (api) setIndex(api.selectedScrollSnap());
  }, [api]);
  useEffect(() => {
    if (!api) return;
    selected();
    api.on("select", selected).on("reInit", selected);
    return () => {
      api.off("select", selected).off("reInit", selected);
    };
  }, [api, selected]);
  useEffect(() => {
    if (!api) return;
    const sync = () => {
      if (active) autoplay.play();
      else autoplay.stop();
    };
    sync();
    api.on("reInit", sync);
    return () => {
      api.off("reInit", sync);
    };
  }, [active, api, autoplay]);

  useGSAP(
    () => {
      if (!enabled) return;
      gsap.fromTo(
        '.sf-featured-slide[data-active="true"] .sf-featured-motion',
        { y: 30, opacity: 0.35 },
        { y: 0, opacity: 1, duration: 0.75, stagger: 0.06, ease: "power3.out" },
      );
    },
    { scope: root, dependencies: [index, enabled], revertOnUpdate: true },
  );
  useGSAP(
    () => {
      if (!enabled || !products.length) return;
      gsap.fromTo(
        ".sf-featured-photo",
        { yPercent: 7, scale: 1.04 },
        {
          yPercent: -7,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.65,
            invalidateOnRefresh: true,
          },
        },
      );
    },
    {
      scope: root,
      dependencies: [enabled, products.length],
      revertOnUpdate: true,
    },
  );

  if (!products.length) return null;
  const select = (direction: number) => {
    if (direction < 0) api?.scrollPrev(!enabled);
    else api?.scrollNext(!enabled);
  };
  return (
    <section
      className="sf-shop-hero"
      ref={root}
      aria-label="Featured pieces"
      aria-roledescription="carousel"
      onKeyDown={(event) => {
        if ((event.target as HTMLElement).tagName === "INPUT") return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          select(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <div ref={viewport} className="sf-featured-viewport">
        <div className="sf-featured-track">
          {products.map((product, slide) => {
            const source = productImage(product.images?.[0], 1000);
            const offer = listingOffer(product);
            return (
              <div
                key={product._id}
                className="sf-featured-slide"
                data-active={slide === index}
                role="group"
                aria-roledescription="slide"
                aria-label={`${slide + 1} of ${products.length}`}
                aria-hidden={slide !== index}
                inert={slide !== index}
              >
                <div className="sf-width sf-featured">
                  <div className="sf-featured-media sf-featured-motion">
                    <div className="sf-featured-photo">
                      {source && (
                        <Image
                          src={source}
                          alt={product.name || "Featured Adire piece"}
                          fill
                          sizes="(max-width: 767px) 100vw, 50vw"
                          priority={slide === 0}
                          draggable={false}
                        />
                      )}
                    </div>
                  </div>
                  <div className="sf-featured-copy sf-featured-motion">
                    <p className="text-sm text-muted-foreground">
                      In the pattern · {product.category?.title}
                    </p>
                    <h2 className="sf-display">{product.name}</h2>
                    <p className="sf-featured-price">
                      {offer.price
                        ? (offer.variable ? "From " : "") +
                          formatPrice(offer.price)
                        : offer.hasCuts
                          ? "Check fabrics"
                          : "Not available"}
                    </p>
                    <MotionLink
                      href={`/shop/products/${product.slug}`}
                      className="sf-button"
                      tabIndex={slide === index ? 0 : -1}
                    >
                      Discover this piece
                    </MotionLink>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {products.length > 1 && (
        <div className="sf-width sf-featured-controls">
          <button
            type="button"
            className="sf-icon-button"
            aria-label="Previous featured piece"
            onClick={() => select(-1)}
          >
            <ChevronLeft aria-hidden="true" />
          </button>
          <span
            role="status"
            aria-live={active ? "off" : "polite"}
            aria-atomic="true"
          >
            {index + 1} / {products.length}
          </span>
          <button
            type="button"
            className="sf-icon-button"
            aria-label="Next featured piece"
            onClick={() => select(1)}
          >
            <ChevronRight aria-hidden="true" />
          </button>
          <button
            type="button"
            className="sf-icon-button"
            aria-label={
              !enabled || paused
                ? "Play featured carousel"
                : "Pause featured carousel"
            }
            aria-pressed={!enabled || paused}
            onClick={() => {
              if (!enabled) {
                setPaused(false);
                toggle();
              } else setPaused(!paused);
            }}
          >
            {!enabled || paused ? (
              <Play aria-hidden="true" />
            ) : (
              <Pause aria-hidden="true" />
            )}
          </button>
        </div>
      )}
    </section>
  );
}
