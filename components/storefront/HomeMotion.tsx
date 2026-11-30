"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Pause, Play } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useStorefrontMotion } from "./MotionProvider";
import { useElementActivity } from "@/hooks/use-element-activity";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const { enabled } = useStorefrontMotion();
  useGSAP(
    () => {
      if (!enabled) return;
      const media = gsap.matchMedia();
      media.add("(min-width: 0px)", () => {
        const headings = gsap.utils.toArray<HTMLElement>(
          ".sf-section-heading, .sf-story-copy h2",
          root.current,
        );
        // Preserve React's server markup while streamed sections hydrate.
        // A masked reveal avoids splitting/reparenting text in the live DOM.
        headings.forEach((heading) => {
          gsap.fromTo(
            heading,
            { y: 45, clipPath: "inset(100% 0% 0% 0%)" },
            {
              y: 0,
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 0.95,
              ease: "power4.out",
              scrollTrigger: { trigger: heading, start: "top 91%", once: true },
            },
          );
        });
        gsap.utils
          .toArray<HTMLElement>(".sf-product-grid", root.current)
          .forEach((grid) => {
            gsap.from(grid.querySelectorAll(".sf-card-media"), {
              y: 70,
              rotation: (index) => (index % 2 ? 3 : -3),
              stagger: 0.1,
              duration: 1,
              ease: "power3.out",
              scrollTrigger: { trigger: grid, start: "top 88%", once: true },
            });
          });
        gsap.fromTo(
          ".sf-story-visual img",
          { scale: 1.16, yPercent: 6 },
          {
            scale: 1.06,
            yPercent: -6,
            ease: "none",
            scrollTrigger: {
              trigger: ".sf-story",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.8,
            },
          },
        );
        gsap.from(".sf-category-card", {
          y: 75,
          rotation: (index) => (index % 2 ? 2 : -2),
          stagger: 0.07,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: {
            trigger: ".sf-category-grid",
            start: "top 87%",
            once: true,
          },
        });
        gsap.utils
          .toArray<HTMLElement>(".sf-category-image", root.current)
          .forEach((image) => {
            gsap.fromTo(
              image.querySelector("img"),
              { yPercent: 9, scale: 1.05 },
              {
                yPercent: -9,
                scale: 1.1,
                ease: "none",
                scrollTrigger: {
                  trigger: image,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.65,
                  invalidateOnRefresh: true,
                },
              },
            );
          });
      });
      return () => media.revert();
    },
    { scope: root, dependencies: [enabled], revertOnUpdate: true },
  );
  return (
    <div ref={root} className="sf-home-experience">
      {children}
    </div>
  );
}

export function PatternRibbon() {
  const root = useRef<HTMLDivElement>(null);
  const loop = useRef<gsap.core.Tween | null>(null);
  const { enabled, toggle } = useStorefrontMotion();
  const [paused, setPaused] = useState(false);
  const active = useElementActivity(root, enabled && !paused);
  useEffect(() => {
    loop.current?.paused(!active);
  }, [active, enabled]);
  useGSAP(
    () => {
      if (!root.current || !enabled) return;
      loop.current = gsap.to(".sf-values-track", {
        xPercent: -50,
        repeat: -1,
        duration: 24,
        ease: "none",
        paused: true,
      });
      return () => {
        loop.current = null;
      };
    },
    { scope: root, dependencies: [enabled], revertOnUpdate: true },
  );
  return (
    <div ref={root} className="sf-values">
      <p className="sr-only">
        Heritage patterns. Everyday expression. Always your own.
      </p>
      <div className="sf-values-track" aria-hidden="true">
        {[0, 1].map((copy) => (
          <div className="sf-values-group" key={copy}>
            <span>Heritage patterns</span>
            <BrandMark />
            <span>Everyday expression</span>
            <BrandMark />
            <span>Always your own</span>
            <BrandMark />
          </div>
        ))}
      </div>
      <button
        className="sf-values-pause"
        type="button"
        aria-label={
          !enabled || paused ? "Play moving ribbon" : "Pause moving ribbon"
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
          <Play size={16} aria-hidden="true" />
        ) : (
          <Pause size={16} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
