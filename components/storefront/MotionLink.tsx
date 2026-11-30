"use client";

import Link from "next/link";
import { useRef, type ComponentProps, type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useStorefrontMotion } from "./MotionProvider";

gsap.registerPlugin(useGSAP);

export function RollText({ children }: { children: string }) {
  return (
    <>
      <span className="sr-only">{children}</span>
      <span className="roll-label" aria-hidden="true">
        {Array.from(children).map((letter, index) => (
          <span key={index} className="roll-letter">
            <span className="roll-letter-inner">
              <span>{letter === " " ? "\u00a0" : letter}</span>
              <span className="roll-letter-copy">
                {letter === " " ? "\u00a0" : letter}
              </span>
            </span>
          </span>
        ))}
      </span>
    </>
  );
}

function useRollingText(ref: RefObject<HTMLElement | null>) {
  const { enabled } = useStorefrontMotion();
  useGSAP(
    (_context, contextSafe) => {
      if (!contextSafe || !enabled) return;
      const element = ref.current;
      if (!element) return;
      const media = gsap.matchMedia();
      media.add("(min-width: 0px)", () => {
        const timeline = gsap
          .timeline({
            paused: true,
            defaults: { duration: 0.38, ease: "power3.inOut" },
          })
          .to(element.querySelectorAll(".roll-letter-inner"), {
            yPercent: -100,
            stagger: 0.012,
          });
        const enter = contextSafe(() => {
          timeline.play();
        });
        const leave = contextSafe(() => {
          if (!element.matches(":focus-visible")) timeline.reverse();
        });
        const blur = contextSafe(() => {
          timeline.reverse();
        });
        element.addEventListener("mouseenter", enter);
        element.addEventListener("mouseleave", leave);
        element.addEventListener("focus", enter);
        element.addEventListener("blur", blur);
        return () => {
          element.removeEventListener("mouseenter", enter);
          element.removeEventListener("mouseleave", leave);
          element.removeEventListener("focus", enter);
          element.removeEventListener("blur", blur);
        };
      });
      return () => media.revert();
    },
    { scope: ref, dependencies: [enabled], revertOnUpdate: true },
  );
}

export function MotionLink({
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, "children"> & { children: string }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useRollingText(ref);
  const pathname = (
    typeof props.href === "string" ? props.href : props.href.pathname || ""
  ).split(/[?#]/)[0];
  const protectedRoute = /^\/(?:admin|shop\/(?:orders|checkout))(?:\/|$)/.test(
    pathname,
  );
  return (
    <Link
      {...props}
      prefetch={props.prefetch ?? (protectedRoute ? false : undefined)}
      ref={ref}
    >
      <RollText>{children}</RollText>
    </Link>
  );
}

export function MotionButton({
  children,
  ...props
}: Omit<ComponentProps<"button">, "children"> & { children: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useRollingText(ref);
  return (
    <button type="button" {...props} ref={ref}>
      <RollText>{children}</RollText>
    </button>
  );
}
