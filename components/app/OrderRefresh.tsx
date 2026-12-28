"use client";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
export function OrderRefresh({ seconds = 12 }: { seconds?: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  useEffect(() => {
    if (pending) return;
    function refresh() {
      if (document.visibilityState === "visible" && navigator.onLine)
        start(() => router.refresh());
    }
    const interval = setInterval(refresh, seconds * 1000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [router, seconds, pending]);
  return null;
}
