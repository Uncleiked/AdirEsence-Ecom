"use client";
import { useAuth } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, PackageCheck } from "lucide-react";

export function DeliveryNotice() {
  const { userId } = useAuth();
  const path = usePathname();
  if (
    !userId ||
    path.startsWith("/shop/orders") ||
    path.startsWith("/shop/checkout") ||
    path.startsWith("/shop/success")
  )
    return null;
  return <ActiveNotice key={userId} />;
}
function ActiveNotice() {
  const [notice, set] = useState<{ href: string; message: string } | null>(
    null,
  );
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    async function check() {
      if (pending || document.hidden || !navigator.onLine) return;
      pending = true;
      try {
        const r = await fetch("/api/delivery/notice", {
          cache: "no-store",
          signal: AbortSignal.any([
            controller.signal,
            AbortSignal.timeout(8000),
          ]),
        });
        const next = r.status === 200 ? await r.json() : null;
        if (!controller.signal.aborted) set(next);
      } catch {
        // A notification failure should never block shopping.
      } finally {
        pending = false;
      }
    }
    void check();
    const timer = setInterval(check, 60000);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return (
    <div role="status">
      {notice && (
        <Link
          href={notice.href}
          prefetch={false}
          className="flex items-center justify-center gap-3 bg-emerald-950 px-5 py-3 text-sm font-medium text-white hover:underline"
        >
          <PackageCheck size={18} className="shrink-0" aria-hidden />
          {notice.message}
          <ArrowRight className="shrink-0" size={16} aria-hidden />
        </Link>
      )}
    </div>
  );
}
