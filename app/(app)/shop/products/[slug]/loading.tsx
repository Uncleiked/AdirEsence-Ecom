import { Skeleton } from "@/components/ui/skeleton";
export default function ProductLoading() {
  return (
    <div className="sf-width pb-16" aria-label="Loading product">
      <div className="sf-breadcrumbs">
        <Skeleton className="h-4 w-48" />
      </div>
      <div className="sf-product-detail">
        <Skeleton className="aspect-[3/4] w-full rounded" />
        <div className="space-y-6 pt-10">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-3/4" />
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-20 w-full" />
          <div className="flex gap-2">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-11 w-12 rounded-sm" />
            ))}
          </div>
          <Skeleton className="h-13 w-full rounded-sm" />
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-sm" />
          ))}
        </div>
      </div>
    </div>
  );
}
