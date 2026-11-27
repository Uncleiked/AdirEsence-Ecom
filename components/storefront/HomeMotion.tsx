"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Pause, Play } from "lucide-react";
import { BrandMark } from "./BrandMark";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const headings = gsap.utils.toArray<HTMLElement>(
          ".sf-section-heading, .sf-story-copy h2",
          root.current,
        );
        const splits = headings.map((heading) =>
          SplitText.create(heading, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 115,
                rotation: 2,
                transformOrigin: "left bottom",
                stagger: 0.09,
                duration: 0.95,
                ease: "power4.out",
                scrollTrigger: {
                  trigger: heading,
                  start: "top 91%",
                  once: true,
                },
              });
            },
          }),
        );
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
        return () => splits.forEach((split) => split.revert());
      });
      return () => media.revert();
    },
    { scope: root },
  );
  return (
    <div ref={root} className="sf-home-experience">
      {children}
    </div>
  );
}

export function PatternRibbon() {
  const root = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const update = useRef<(() => void) | null>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    pausedRef.current = paused;
    update.current?.();
  }, [paused]);
  useGSAP(
    () => {
      const element = root.current;
      if (!element) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const loop = gsap.to(".sf-values-track", {
          xPercent: -50,
          repeat: -1,
          duration: 24,
          ease: "none",
          paused: true,
        });
        let visible = false;
        let hovered = false;
        const sync = () =>
          loop.paused(
            pausedRef.current || !visible || hovered || document.hidden,
          );
        update.current = sync;
        const observer = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          sync();
        });
        observer.observe(element);
        const enter = () => {
          hovered = true;
          sync();
        };
        const leave = () => {
          hovered = false;
          sync();
        };
        element.addEventListener("mouseenter", enter);
        element.addEventListener("mouseleave", leave);
        document.addEventListener("visibilitychange", sync);
        return () => {
          observer.disconnect();
          element.removeEventListener("mouseenter", enter);
          element.removeEventListener("mouseleave", leave);
          document.removeEventListener("visibilitychange", sync);
          update.current = null;
        };
      });
      return () => media.revert();
    },
    { scope: root },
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
        aria-label={paused ? "Play moving ribbon" : "Pause moving ribbon"}
        aria-pressed={paused}
        onClick={() => setPaused(!paused)}
      >
        {paused ? (
          <Play size={16} aria-hidden="true" />
        ) : (
          <Pause size={16} aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
