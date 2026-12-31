import { AlertTriangle } from "lucide-react";
import type { useCartStock } from "@/lib/hooks/useCartStock";

export function StockNotice({
  stock,
}: {
  stock: ReturnType<typeof useCartStock>;
}) {
  if (!stock.hasStockIssues || stock.isLoading) return null;
  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-3 text-sm text-orange-900 dark:border-orange-800 dark:bg-orange-950/50 dark:text-orange-200"
    >
      <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        {stock.unavailable ? (
          <>
            <p>We couldn’t verify prices and stock. Your bag is saved.</p>
            <button
              type="button"
              onClick={stock.refetch}
              className="mt-2 font-semibold underline underline-offset-4"
            >
              Try again
            </button>
          </>
        ) : stock.invalid ? (
          "Some bag details are out of date. Please remove and add those pieces again."
        ) : (
          "Some prices or quantities have changed. Review your bag before checkout."
        )}
      </div>
    </div>
  );
}
