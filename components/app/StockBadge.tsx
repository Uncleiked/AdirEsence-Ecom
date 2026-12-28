"use client";

import { Badge } from "@/components/ui/badge";
import { useProductQuantity } from "@/lib/store/cart-store-provider";
import { cn } from "@/lib/utils";
import { isLowStock as checkLowStock } from "@/lib/constants/stock";

interface StockBadgeProps {
  productId: string;
  stock: number;
  className?: string;
  size?: string;
}

export function StockBadge({
  productId,
  stock,
  className,
  size,
}: StockBadgeProps) {
  const quantityInCart = useProductQuantity(productId, undefined, size);
  const isAtMax = quantityInCart >= stock && stock > 0;
  const lowStock = checkLowStock(stock);

  if (isAtMax) {
    return (
      <Badge
        variant="secondary"
        className={cn("w-fit bg-blue-100 text-blue-800", className)}
      >
        Max in cart
      </Badge>
    );
  }

  if (lowStock) {
    return (
      <Badge
        variant="secondary"
        className={cn("w-fit bg-orange-100 text-orange-800", className)}
      >
        Only {stock} left
      </Badge>
    );
  }

  return null;
}
