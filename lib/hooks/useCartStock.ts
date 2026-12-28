"use client";

import { useEffect, useState, useCallback, useRef } from "react";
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

interface UseCartStockReturn {
  stockMap: StockMap;
  isLoading: boolean;
  hasStockIssues: boolean;
  refetch: () => void;
}

/**
 * Fetches current stock levels for cart items
 * Returns stock info map and loading state
 */
export function useCartStock(items: CartItem[]): UseCartStockReturn {
  const [stockMap, setStockMap] = useState<StockMap>(new Map());
  const [isLoading, setIsLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const requestVersion = useRef(0);

  const fetchStock = useCallback(async () => {
    const version = ++requestVersion.current;
    if (items.length === 0) {
      setStockMap(new Map());
      setFailed(false);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);

    try {
      const availability = await fetchCartAvailability(items);
      if (version !== requestVersion.current) return;
      setStockMap(new Map(availability.map((info) => [info.lineId, info])));
      setFailed(false);
    } catch (error) {
      console.error("Failed to fetch stock:", error);
      if (version === requestVersion.current) setFailed(true);
    } finally {
      if (version === requestVersion.current) setIsLoading(false);
    }
  }, [items]);

  useEffect(() => {
    const version = requestVersion;
    fetchStock();
    const refresh = () => {
      if (!document.hidden) void fetchStock();
    };
    const interval = items.length ? setInterval(refresh, 20_000) : null;
    window.addEventListener("focus", refresh);
    return () => {
      version.current++;
      if (interval) clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [fetchStock, items.length]);

  const hasStockIssues =
    failed ||
    Array.from(stockMap.values()).some(
      (info) => info.isOutOfStock || info.exceedsStock,
    );

  return {
    stockMap,
    isLoading,
    hasStockIssues,
    refetch: fetchStock,
  };
}
