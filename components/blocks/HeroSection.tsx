"use client";

import Image from "@/components/storefront/SanityImage";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionLink } from "@/components/storefront/MotionLink";
import { DyeMark } from "@/components/storefront/DyeMark";
import { productImage } from "@/lib/storefront";
import type { STOREFRONT_QUERYResult } from "@/sanity.types";

gsap.registerPlugin(useGSAP, ScrollTrigger);
type HeroProduct = NonNullable<
  NonNullable<STOREFRONT_QUERYResult["content"]>["heroProduct"]
>;

export function HeroSection({
  heading,
  copy,
  primary,
  secondary,
}: {
  heading?: string | null;
  copy?: string | null;
  primary: HeroProduct | null;
  secondary: HeroProduct | null;
}) {
  const root = useRef<HTMLElement>(null);
  const primaryImage = productImage(primary?.image, 1400);
  const secondaryImage = productImage(secondary?.image, 850);
  useGSAP(
    (_context, contextSafe) => {
      if (!contextSafe) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power3.out", duration: 1 } })
          .from(".sf-hero-line>span", { yPercent: 110, stagger: 0.08 }, 0)
          .from(
            ".sf-hero-product-image",
            { autoAlpha: 0, scale: 0.86, duration: 1.2, stagger: 0.1 },
            0.15,
          )
          .from(".sf-hero-copy", { autoAlpha: 0, y: 15, duration: 0.6 }, 0.45);
      });
      media.add(
        "(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          const art = root.current?.querySelector<HTMLElement>(".sf-hero-art");
          const pointer =
            root.current?.querySelector<HTMLElement>(".sf-hero-pointer");
          if (!art || !pointer) return;
          const xTo = gsap.quickTo(pointer, "x", {
            duration: 0.7,
            ease: "power3.out",
          });
          const yTo = gsap.quickTo(pointer, "y", {
            duration: 0.7,
            ease: "power3.out",
          });
          const move = (event: PointerEvent) => {
            const bounds = art.getBoundingClientRect();
            xTo(((event.clientX - bounds.left) / bounds.width - 0.5) * 20);
            yTo(((event.clientY - bounds.top) / bounds.height - 0.5) * 16);
          };
          const leave = () => {
            xTo(0);
            yTo(0);
          };
          art.addEventListener("pointermove", move);
          art.addEventListener("pointerleave", leave);
          gsap.to(".sf-hero-float", {
            yPercent: -9,
            rotation: -3,
            ease: "none",
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom top",
              scrub: 1,
            },
          });
          const refresh = contextSafe(() => ScrollTrigger.refresh());
          root.current
            ?.querySelectorAll("img")
            .forEach((img) =>
              img.addEventListener("load", refresh, { once: true }),
            );
          return () => {
            art.removeEventListener("pointermove", move);
            art.removeEventListener("pointerleave", leave);
            root.current
              ?.querySelectorAll("img")
              .forEach((img) => img.removeEventListener("load", refresh));
          };
        },
      );
      return () => media.revert();
    },
    { scope: root },
  );
  const lines = (heading || "Culture.\nWorn your\nway.")
    .split("\n")
    .filter(Boolean);
  return (
    <section ref={root} className="sf-hero" aria-label="Adire, reimagined">
      <div className="sf-width sf-hero-inner">
        <h1 className="sf-display sf-hero-title">
          {lines.map((line, i) => (
            <span className="sf-hero-line" key={i}>
              <span>{line}</span>
            </span>
          ))}
        </h1>
        <div className="sf-hero-art">
          <DyeMark className="sf-hero-mark" />
          <div className="sf-hero-pointer absolute inset-0">
            <div className="sf-hero-float absolute inset-0">
              {secondaryImage && (
                <div className="sf-hero-secondary">
                  <div className="sf-hero-product-image absolute inset-0">
                    <Image
                      src={secondaryImage}
                      alt={
                        secondary?.image?.alt ||
                        secondary?.name ||
                        "Adire shirt"
                      }
                      fill
                      sizes="(max-width: 767px) 50vw, 28vw"
                      priority
                      quality={85}
                    />
                  </div>
                </div>
              )}
              {primaryImage && (
                <div className="sf-hero-primary">
                  <div className="sf-hero-product-image absolute inset-0">
                    <Image
                      src={primaryImage}
                      alt={
                        primary?.image?.alt ||
                        primary?.name ||
                        "Adire matching set"
                      }
                      fill
                      sizes="(max-width: 767px) 85vw, 50vw"
                      priority
                      quality={85}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="sf-hero-caption">
            <span>Adire, reimagined.</span>
            {primary?.slug && (
              <a href={`/shop/products/${primary.slug}`}>{primary.name}</a>
            )}
          </div>
        </div>
        <div className="sf-hero-copy">
          <p>
            {copy ||
              "Heritage in the pattern. A little you in every piece. Discover Adire made for your everyday."}
          </p>
          <MotionLink href="/shop" className="sf-button">
            Find your next piece
          </MotionLink>
        </div>
      </div>
    </section>
  );
}
