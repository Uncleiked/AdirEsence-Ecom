"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionLink } from "@/components/storefront/MotionLink";
import { FloatingJorts } from "@/components/storefront/FloatingJorts";
import { useStorefrontMotion } from "@/components/storefront/MotionProvider";
import { productImage } from "@/lib/storefront";
import type { JortsScene } from "@/components/storefront/jorts-scene";
import type { STOREFRONT_QUERY_RESULT } from "@/sanity.types";

gsap.registerPlugin(useGSAP, ScrollTrigger);
type HeroProduct = NonNullable<
  NonNullable<STOREFRONT_QUERY_RESULT["content"]>["heroProduct"]
>;

export function HeroSection({
  heading,
  copy,
  primary,
}: {
  heading?: string | null;
  copy?: string | null;
  primary: HeroProduct | null;
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<JortsScene | null>(null);
  const { enabled: motion, reduced, toggle } = useStorefrontMotion();
  const source = productImage(primary?.image, 1200);
  const backSource = productImage(primary?.backImage, 1200);

  useGSAP(
    () => {
      if (!motion) return;
      const media = gsap.matchMedia();
      media.add("(min-width: 0px)", () => {
        gsap
          .timeline({ defaults: { ease: "power4.out", duration: 1.15 } })
          .from(
            ".sf-hero-line > span",
            { yPercent: 115, rotation: 4, stagger: 0.1 },
            0.1,
          )
          .from(
            ".sf-hero-orbit",
            { scale: 0.6, rotation: -35, autoAlpha: 0, duration: 1.6 },
            0.1,
          )
          .from(
            ".sf-hero-copy, .sf-hero-product-link, .sf-hero-scroll",
            { y: 24, autoAlpha: 0, stagger: 0.09, duration: 0.75 },
            0.65,
          );
      });
      media.add(
        "(min-width: 1200px) and (min-height: 760px) and (hover: hover) and (pointer: fine)",
        () => {
          const progress = { value: 0 };
          const timeline = gsap.timeline({
            scrollTrigger: {
              trigger: root.current,
              pin: stage.current,
              start: "top 80px",
              end: () => `+=${Math.round(window.innerHeight * 0.85)}`,
              scrub: 0.8,
              invalidateOnRefresh: true,
            },
          });
          timeline
            .to(
              progress,
              {
                value: 1,
                ease: "none",
                duration: 1,
                onUpdate: () => scene.current?.setProgress(progress.value),
              },
              0,
            )
            .to(
              ".sf-hero-title",
              { xPercent: -18, opacity: 0, duration: 0.42, ease: "power2.in" },
              0,
            )
            .fromTo(
              ".sf-hero-chapter",
              { autoAlpha: 0, yPercent: 35 },
              { autoAlpha: 1, yPercent: 0, duration: 0.48, ease: "power3.out" },
              0.4,
            )
            .to(
              ".sf-hero-orbit-scroll",
              { rotation: 95, scale: 1.16, duration: 1, ease: "none" },
              0,
            )
            .to(
              ".sf-hero-scroll-line",
              { scaleX: 1, duration: 1, ease: "none" },
              0,
            );
          return () => scene.current?.setProgress(0);
        },
      );
      media.add(
        "(max-width: 1199px), (max-height: 759px), (hover: none), (pointer: coarse)",
        () => {
          const progress = { value: 0 };
          gsap
            .timeline({
              scrollTrigger: {
                trigger: root.current,
                start: "top top",
                end: "bottom top",
                scrub: 0.65,
                invalidateOnRefresh: true,
              },
            })
            .to(
              progress,
              {
                value: 1,
                ease: "none",
                onUpdate: () => scene.current?.setProgress(progress.value),
              },
              0,
            )
            .to(
              ".sf-jorts-canvas, .sf-jorts-photo",
              { yPercent: -8, ease: "none" },
              0,
            )
            .to(
              ".sf-hero-orbit-scroll",
              { rotation: 65, yPercent: -5, ease: "none" },
              0,
            )
            .to(".sf-hero-title", { yPercent: -12, ease: "none" }, 0);
          return () => scene.current?.setProgress(0);
        },
      );
      return () => media.revert();
    },
    { scope: root, dependencies: [motion], revertOnUpdate: true },
  );

  const lines = (heading || "Culture.\nWorn your\nway.")
    .split("\n")
    .filter(Boolean);
  return (
    <section ref={root} className="sf-hero-shell" aria-label="Adire, in motion">
      <div ref={stage} className="sf-hero">
        <div className="sf-width sf-hero-inner">
          <h1 className="sf-display sf-hero-title">
            {lines.map((line, i) => (
              <span className="sf-hero-line" key={i}>
                <span>{line}</span>
              </span>
            ))}
          </h1>
          <div className="sf-display sf-hero-chapter" aria-hidden="true">
            Your roots.
            <br />
            Your rules.
          </div>
          <div className="sf-hero-art">
            <div className="sf-hero-orbit-scroll">
              <svg
                className="sf-hero-orbit"
                viewBox="0 0 600 600"
                fill="none"
                aria-hidden="true"
              >
                <ellipse
                  cx="300"
                  cy="300"
                  rx="271"
                  ry="242"
                  stroke="currentColor"
                  strokeWidth="1"
                  transform="rotate(-24 300 300)"
                />
                <ellipse
                  cx="300"
                  cy="300"
                  rx="284"
                  ry="254"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="2 11"
                  transform="rotate(-24 300 300)"
                />
                <path
                  d="M108 114c67-45 126-64 192-64M491 469c-44 48-96 75-155 82"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            {source && (
              <FloatingJorts
                source={source}
                backSource={backSource}
                alt={
                  primary?.image?.alt ||
                  primary?.name ||
                  "AdirEssence blue patterned jorts"
                }
                motion={motion}
                reduced={reduced}
                controller={scene}
                onToggleMotion={toggle}
              />
            )}
            {primary?.slug && (
              <MotionLink
                href={`/shop/products/${primary.slug}`}
                className="sf-hero-product-link"
              >
                {primary.name || "Meet the jorts"}
              </MotionLink>
            )}
          </div>
          <div className="sf-hero-copy">
            <p>
              {copy ||
                "Heritage in the pattern. A little you in every piece. Adire made to move with you."}
            </p>
            <div className="sf-hero-actions">
              <MotionLink
                href={
                  primary?.slug
                    ? `/shop/products/${primary.slug}`
                    : "/shop?category=shorts"
                }
                className="sf-button sf-button--orange"
              >
                Shop the jorts
              </MotionLink>
              <MotionLink href="#collection" className="sf-link">
                Explore the collection
              </MotionLink>
            </div>
          </div>
          <a className="sf-hero-scroll" href="#collection">
            <span>Keep going. Find your pattern.</span>
            <span className="sf-hero-scroll-track">
              <span className="sf-hero-scroll-line" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
