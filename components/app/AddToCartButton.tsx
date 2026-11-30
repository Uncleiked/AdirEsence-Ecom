"use client";

import { Minus, Plus, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCartActions, useCartItem } from "@/lib/store/cart-store-provider";
import { cn } from "@/lib/utils";
import { usePurchaseFabric } from "@/components/storefront/ProductCustomization";
import { createCartLineId } from "@/lib/sizing/garment-sizing";

interface AddToCartButtonProps {
  productId: string;
  name: string;
  price: number;
  image?: string;
  stock: number;
  slug: string;
  className?: string;
  openBagOnAdd?: boolean;
}

export function AddToCartButton({
  productId,
  name,
  price,
  image,
  stock: originalStock,
  slug,
  className,
  openBagOnAdd = false,
}: AddToCartButtonProps) {
  const { addItem, updateQuantity, openCart } = useCartActions();
  const { stock, customization, blockedLabel, interactive } = usePurchaseFabric(
    originalStock,
    price,
  );
  const lineId = createCartLineId(
    productId,
    undefined,
    undefined,
    customization,
  );
  const cartItem = useCartItem(lineId);

  const quantityInCart = cartItem?.quantity ?? 0;
  const isOutOfStock = stock <= 0;
  const isAtMax = quantityInCart >= stock;

  const handleAdd = () => {
    if (interactive && quantityInCart < stock) {
      addItem(
        {
          productId,
          name,
          price,
          image,
          slug,
          ...(customization ? { customization } : {}),
        },
        1,
      );
      if (openBagOnAdd) openCart();
      toast.success(`Added ${name}`);
    }
  };

  const handleDecrement = () => {
    if (interactive && quantityInCart > 0) {
      updateQuantity(lineId, quantityInCart - 1);
    }
  };

  // Out of stock
  if (isOutOfStock) {
    return (
      <Button
        disabled
        variant="secondary"
        className={cn("h-11 w-full", className)}
      >
        {blockedLabel || "Sold out"}
      </Button>
    );
  }

  // Not in the bag yet.
  if (quantityInCart === 0) {
    return (
      <Button
        onClick={handleAdd}
        disabled={!interactive}
        className={cn("h-11 w-full", className)}
      >
        <ShoppingBag className="mr-2 h-4 w-4" />
        Add to bag
      </Button>
    );
  }

  // In cart - show quantity controls
  return (
    <div
      className={cn(
        "flex h-11 w-full items-center rounded-md border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900",
        className,
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        className="h-full flex-1 rounded-r-none"
        onClick={handleDecrement}
        disabled={!interactive}
        aria-label={`Decrease ${name} quantity`}
      >
        <Minus className="h-4 w-4" />
      </Button>
      <span className="flex-1 text-center text-sm font-semibold tabular-nums">
        {quantityInCart}
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="h-full flex-1 rounded-l-none disabled:opacity-20"
        onClick={handleAdd}
        aria-label={`Increase ${name} quantity`}
        disabled={!interactive || isAtMax}
      >
        <Plus className="h-4 w-4" />
      </Button>
    </div>
  );
}
