"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { isLiveContentOriginAllowed } from "@/lib/storefront-live";

const subscribe = () => () => {};

/** LAN and preview origins need not be registered with Sanity to shop normally. */
export function LiveContentGate({ children }: { children: ReactNode }) {
  const allowed = useSyncExternalStore(
    subscribe,
    () => {
      const configured =
        process.env.NEXT_PUBLIC_SANITY_LIVE_ORIGINS ||
        process.env.NEXT_PUBLIC_BASE_URL ||
        "http://localhost:3000";
      return isLiveContentOriginAllowed(window.location.origin, configured);
    },
    () => false,
  );
  return allowed ? children : null;
}
