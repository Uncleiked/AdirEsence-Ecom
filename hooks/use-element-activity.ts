"use client";

import { useEffect, useState, type RefObject } from "react";

/** Touch never becomes a persistent hover pause, including iOS compatibility events. */
export function useElementActivity(
  ref: RefObject<HTMLElement | null>,
  enabled: boolean,
) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !enabled) return;
    let visible = false;
    let hovered = false;
    let touching = false;
    let keyboardFocus = false;
    const sync = () =>
      setActive(
        visible && !hovered && !touching && !keyboardFocus && !document.hidden,
      );
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.01 },
    );
    observer.observe(element);
    const enter = (event: PointerEvent) => {
      if (
        event.pointerType === "mouse" &&
        matchMedia("(any-hover: hover)").matches
      ) {
        hovered = true;
        sync();
      }
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        hovered = false;
        sync();
      }
    };
    const down = () => {
      touching = true;
      sync();
    };
    const up = () => {
      touching = false;
      sync();
    };
    const focus = () => {
      keyboardFocus = Boolean(element.querySelector(":focus-visible"));
      sync();
    };
    const blur = () => {
      queueMicrotask(focus);
    };
    element.addEventListener("pointerenter", enter);
    element.addEventListener("pointerleave", leave);
    element.addEventListener("pointerdown", down);
    element.addEventListener("focusin", focus);
    element.addEventListener("focusout", blur);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      element.removeEventListener("pointerenter", enter);
      element.removeEventListener("pointerleave", leave);
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("focusin", focus);
      element.removeEventListener("focusout", blur);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [ref, enabled]);
  return enabled && active;
}
