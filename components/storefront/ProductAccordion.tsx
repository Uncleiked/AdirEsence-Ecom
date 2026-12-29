"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useStorefrontMotion } from "./MotionProvider";

gsap.registerPlugin(useGSAP);

export function ProductAccordion({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const { enabled } = useStorefrontMotion();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const icon = useRef<SVGSVGElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const { contextSafe } = useGSAP({ scope: root });
  const toggle = () => {
    const element = panel.current;
    if (!element) return;
    const next = !open;
    setOpen(next);
    if (!next && element.contains(document.activeElement))
      button.current?.focus();
    element.inert = !next;
    gsap.killTweensOf([element, icon.current]);
    if (!enabled) {
      element.hidden = !next;
      gsap.set(element, { height: "auto", opacity: 1 });
      gsap.set(icon.current, { rotation: next ? 45 : 0 });
      return;
    }
    if (element.hidden) {
      element.hidden = false;
      gsap.set(element, { height: 0, opacity: 0 });
    }
    gsap.to(element, {
      height: next ? "auto" : 0,
      opacity: next ? 1 : 0,
      duration: 0.35,
      ease: "power2.inOut",
      onComplete: () => {
        element.hidden = !next;
      },
    });
    gsap.to(icon.current, {
      rotation: next ? 45 : 0,
      duration: 0.3,
      ease: "power2.out",
    });
  };
  return (
    <div className="sf-accordion" ref={root}>
      <h3>
        <button
          type="button"
          ref={button}
          className="sf-accordion-button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => contextSafe(toggle)()}
        >
          {title}
          <Plus ref={icon} aria-hidden="true" />
        </button>
      </h3>
      <div
        ref={panel}
        id={id}
        className="sf-accordion-content"
        hidden={!defaultOpen}
      >
        <div className="sf-accordion-body">{children}</div>
      </div>
    </div>
  );
}
