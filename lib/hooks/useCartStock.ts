"use client";

import { useEffect, useState } from "react";
import { fetchCartAvailability } from "@/lib/actions/stock";
import type { CartItem } from "@/lib/store/cart-store";

export interface StockInfo {
  bySize?: boolean;
  priceChanged?: boolean;
  productId: string;
  currentStock: number;
  isOutOfStock: boolean;
  exceedsStock: boolean;
  availableQuantity: number;
}

export type StockMap = Map<string, StockInfo>;

type Check = {
  items: CartItem[];
  stockMap: StockMap;
  status: "verified" | "invalid" | "unavailable";
};

const empty: StockMap = new Map();

export function useCartStock(items: CartItem[], enabled = true) {
  const [check, setCheck] = useState<Check | null>(null);
  const [checking, setChecking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const active = enabled && items.length > 0;

  useEffect(() => {
    if (!active) {
      setCheck(null);
      return;
    }
    let disposed = false;
    let busy = false;
    const unavailable = () =>
      setCheck({ items, stockMap: empty, status: "unavailable" });
    const refresh = async () => {
      if (document.hidden || busy || disposed) return;
      if (!navigator.onLine) {
        unavailable();
        setChecking(false);
        return;
      }
      busy = true;
      setChecking(true);
      try {
        const result = await fetchCartAvailability(items);
        if (disposed) return;
        if (!navigator.onLine) return unavailable();
        setCheck({
          items,
          status: result.status,
          stockMap:
            result.status === "verified"
              ? new Map(result.lines.map((info) => [info.lineId, info]))
              : empty,
        });
      } catch {
        // The connection to Next itself can be interrupted before the action returns.
        if (!disposed) unavailable();
      } finally {
        busy = false;
        if (!disposed) setChecking(false);
      }
    };
    void refresh();
    const interval = window.setInterval(refresh, 20_000);
    window.addEventListener("online", refresh);
    window.addEventListener("offline", unavailable);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      disposed = true;
      window.clearInterval(interval);
      window.removeEventListener("online", refresh);
      window.removeEventListener("offline", unavailable);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active, items, attempt]);

  // A response for the previous selection must never enable checkout.
  const current = active && check?.items === items ? check : null;
  const stockMap = current?.stockMap ?? empty;
  return {
    stockMap,
    isLoading: active && (checking || !current),
    unavailable: current?.status === "unavailable",
    invalid: current?.status === "invalid",
    hasStockIssues:
      active &&
      (current?.status !== "verified" ||
        Array.from(stockMap.values()).some(
          (info) => info.isOutOfStock || info.exceedsStock || info.priceChanged,
        )),
    refetch: () => setAttempt((n) => n + 1),
  };
}
