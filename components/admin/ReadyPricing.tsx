"use client";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPrice } from "@/lib/utils";

export function ReadyPricing({
  price,
  cost,
}: {
  price: number;
  cost?: number | null;
}) {
  const [retail, setRetail] = useState(String(price));
  const [amount, setAmount] = useState(cost?.toString() ?? "");
  const profit = Number(retail) - Number(amount);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor="price">
          Base price for ready stock (₦, 0 disables ready sales)
        </Label>
        <Input
          id="price"
          name="price"
          type="number"
          min="0"
          max="100000000"
          step="1"
          value={retail}
          onChange={(e) => setRetail(e.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="readyUnitCost">Ready stock cost per piece (₦)</Label>
        <Input
          id="readyUnitCost"
          name="readyUnitCost"
          type="number"
          min="0"
          max="100000000"
          step="1"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Optional"
        />
        <p className="text-xs text-muted-foreground">
          Include purchase and packing costs for ready stock and accessories.
          Leave blank if unknown.
        </p>
      </div>
      {Number(retail) > 0 && amount !== "" && Number(amount) >= 0 && (
        <p
          aria-live="polite"
          className={
            "sm:col-span-2 p-3 rounded-lg text-sm tabular-nums " +
            (profit < 0
              ? "bg-red-50 text-red-900"
              : "bg-emerald-50 text-emerald-950")
          }
        >
          Ready stock · {((100 * profit) / Number(retail)).toFixed(2)}% gross
          margin · {formatPrice(profit)} per piece
          {Number(amount) > 0 &&
            " · " + ((100 * profit) / Number(amount)).toFixed(2) + "% markup"}
        </p>
      )}
    </div>
  );
}
