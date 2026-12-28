"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { lagosDay } from "@/lib/commerce/insights";
function piece(path: string) {
  return /^\/shop\/products\/([a-z0-9_-]{1,150})\/?$/i.exec(path)?.[1];
}
export function Traffic() {
  const path = usePathname();
  useEffect(() => {
    if (navigator.doNotTrack === "1" || navigator.webdriver) return;
    function visitorId() {
      const day = lagosDay(Date.now());
      try {
        const cached = localStorage.getItem("ae:daily");
        if (cached?.startsWith(day + ".")) return cached.slice(11);
        const visitor = crypto.randomUUID();
        localStorage.setItem("ae:daily", day + "." + visitor);
        return visitor;
      } catch {
        return;
      }
    }
    let views = 1,
      clicks = 0,
      mounted = false;
    const items = new Map<
      string,
      { slug: string; views: number; clicks: number; adds: number }
    >();
    function mark(slug: string | undefined, key: "views" | "clicks" | "adds") {
      if (
        !slug ||
        !/^[a-z0-9_-]{1,150}$/i.test(slug) ||
        (!items.has(slug) && items.size >= 12)
      )
        return;
      const p = items.get(slug) || { slug, views: 0, clicks: 0, adds: 0 };
      p[key] = Math.min(100, p[key] + 1);
      items.set(slug, p);
    }
    mark(piece(path), "views");
    function send() {
      if (!views && !clicks && !items.size) return;
      const visitor = visitorId();
      if (!visitor) return;
      const body = JSON.stringify({
        visitor,
        views,
        clicks,
        pieces: [...items.values()],
      });
      clicks = views = 0;
      items.clear();
      void fetch("/api/visits", {
        method: "POST",
        body,
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        credentials: "omit",
      }).catch(() => {});
    }
    function click(e: MouseEvent) {
      if (!e.isTrusted || !(e.target instanceof Element)) return;
      const control = e.target.closest("a,button,select,[role=button]");
      if (!control) return;
      clicks = Math.min(100, clicks + 1);
      if (
        control instanceof HTMLAnchorElement &&
        control.origin === location.origin
      )
        mark(piece(control.pathname), "clicks");
    }
    function bag(e: Event) {
      mark((e as CustomEvent<string>).detail, "adds");
    }
    function hide() {
      if (document.visibilityState === "hidden") send();
    }
    const initial = setTimeout(() => {
      mounted = true;
    }, 0);
    const start = setTimeout(send, 650);
    const timer = setInterval(send, 12000);
    document.addEventListener("click", click, true);
    window.addEventListener("ae:bag-add", bag);
    window.addEventListener("pagehide", send);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
      clearTimeout(start);
      document.removeEventListener("click", click, true);
      window.removeEventListener("ae:bag-add", bag);
      window.removeEventListener("pagehide", send);
      document.removeEventListener("visibilitychange", hide);
      if (mounted || clicks) send();
    };
  }, [path]);
  return null;
}
