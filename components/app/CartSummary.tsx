"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import {
  useTotalPrice,
  useTotalItems,
  useCartActions,
} from "@/lib/store/cart-store-provider";

interface CartSummaryProps {
  hasStockIssues?: boolean;
  checking?: boolean;
  unavailable?: boolean;
}

export function CartSummary({
  hasStockIssues = false,
  checking,
  unavailable,
}: CartSummaryProps) {
  const totalPrice = useTotalPrice();
  const totalItems = useTotalItems();
  const { closeCart } = useCartActions();

  if (totalItems === 0) return null;

  return (
    <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex justify-between text-base font-medium text-zinc-900 dark:text-zinc-100">
        <span>Subtotal</span>
        <span>{formatPrice(totalPrice)}</span>
      </div>
      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
        Delivery is extra. Check payment timing at checkout.
      </p>
      <div className="mt-4">
        {checking || hasStockIssues ? (
          <Button disabled className="w-full">
            {checking
              ? "Checking availability…"
              : unavailable
                ? "Waiting for stock check"
                : "Review bag before checkout"}
          </Button>
        ) : (
          <Button asChild className="w-full">
            <Link
              href="/shop/checkout"
              prefetch={false}
              onClick={() => closeCart()}
            >
              Checkout
            </Link>
          </Button>
        )}
      </div>
      <div className="mt-3 text-center">
        <Link
          href="/shop"
          onClick={closeCart}
          className="text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}
