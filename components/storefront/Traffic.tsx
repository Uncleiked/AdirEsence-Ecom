"use client";
import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent } from "react";
import { useAuth } from "@clerk/nextjs";
import { lagosDay } from "@/lib/commerce/report-period";
import { dailyIdentity, visitSource } from "@/lib/commerce/visitor";
let resumeAt = 0;
function piece(path: string) {
  return /^\/shop\/products\/([a-z0-9_-]{1,150})\/?$/i.exec(path)?.[1];
}
export function Traffic() {
  const path = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  const audience = useEffectEvent(() =>
    !isLoaded ? "unknown" : isSignedIn ? "signedIn" : "guest",
  );
  useEffect(() => {
    if (
      navigator.doNotTrack === "1" ||
      navigator.webdriver ||
      ("globalPrivacyControl" in navigator &&
        navigator.globalPrivacyControl === true)
    )
      return;
    const channel = visitSource(window.location.href, document.referrer);
    function visitorId() {
      try {
        if (localStorage.getItem("ae:no-analytics") === "1") return;
        const cached = localStorage.getItem("ae:daily");
        const id = dailyIdentity(cached, lagosDay(Date.now()), () =>
          crypto.randomUUID(),
        );
        if (cached !== id.value) localStorage.setItem("ae:daily", id.value);
        return id;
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
      if (
        (!views && !clicks && !items.size) ||
        Date.now() < resumeAt ||
        !navigator.onLine
      )
        return;
      const id = visitorId();
      if (!id) return;
      const body = JSON.stringify({
        visitor: id.visitor,
        previousDay: id.previousDay,
        audience: audience(),
        channel,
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
      })
        .then((response) => {
          if (!response.ok) resumeAt = Date.now() + 60_000;
        })
        .catch(() => {
          resumeAt = Date.now() + 60_000;
        });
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
    // Allow a moment for Clerk to report session state, but count visitors
    // even if its script is unavailable.
    const start = setTimeout(() => {
      if (audience() !== "unknown") send();
    }, 650);
    const delayed = setTimeout(send, 3000);
    const timer = setInterval(send, 12000);
    document.addEventListener("click", click, true);
    window.addEventListener("ae:bag-add", bag);
    window.addEventListener("pagehide", send);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(timer);
      clearTimeout(initial);
      clearTimeout(start);
      clearTimeout(delayed);
      document.removeEventListener("click", click, true);
      window.removeEventListener("ae:bag-add", bag);
      window.removeEventListener("pagehide", send);
      document.removeEventListener("visibilitychange", hide);
      if (mounted || clicks) send();
    };
  }, [path]);
  return null;
}
