"use client";
import { collections } from "@/lib/commerce/categories";
import { useCallback, useId, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { COLORS, MATERIALS, SORT_OPTIONS } from "@/lib/constants/filters";
import type { ALL_CATEGORIES_QUERY_RESULT } from "@/sanity.types";

const MAX_PRICE = 1_000_000;
function PriceRange({
  min,
  max,
  onCommit,
}: {
  min: number;
  max: number;
  onCommit: (value: number[]) => void;
}) {
  const [value, setValue] = useState([min, max]);
  return (
    <div>
      <p className="mb-4 text-sm font-medium">Price range</p>
      <Slider
        min={0}
        max={MAX_PRICE}
        step={100}
        value={value}
        onValueChange={setValue}
        onValueCommit={onCommit}
        aria-label="Price range"
      />
      <p className="mt-3 text-xs text-muted-foreground">
        {formatPrice(value[0])} – {formatPrice(value[1])}
      </p>
    </div>
  );
}
export function ProductFilters({
  categories,
}: {
  categories: ALL_CATEGORIES_QUERY_RESULT;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const id = useId();
  const search = params.get("q") || "",
    category = params.get("category") || "",
    color = params.get("color") || "",
    material = params.get("material") || "",
    sort = params.get("sort") || "name";
  const min = Number(params.get("minPrice")) || 0,
    max = Number(params.get("maxPrice")) || MAX_PRICE,
    inStock = params.get("inStock") === "true";
  const active = [
    !!search,
    !!category,
    !!color,
    !!material,
    min > 0 || max < MAX_PRICE,
    inStock,
  ].filter(Boolean).length;
  const update = useCallback(
    (updates: Record<string, string | number | null>) => {
      const next = new URLSearchParams(params.toString());
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "" || value === 0) next.delete(key);
        else next.set(key, String(value));
      });
      router.push(`/shop${next.size ? "?" + next.toString() : ""}`, {
        scroll: false,
      });
    },
    [params, router],
  );
  const select = (
    label: string,
    key: string,
    value: string,
    options: ReadonlyArray<{ value: string; label: string }>,
  ) => (
    <div>
      <p className="mb-2 text-sm font-medium">{label}</p>
      <Select
        value={value || "all"}
        onValueChange={(v) => update({ [key]: v === "all" ? null : v })}
      >
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">
            All{" "}
            {label === "Category" ? "categories" : label.toLowerCase() + "s"}
          </SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
  return (
    <div className="sf-filter-panel space-y-6">
      {active > 0 && (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span>
            {active} {active === 1 ? "filter" : "filters"} applied
          </span>
          <button
            type="button"
            className="sf-link"
            onClick={() => router.push("/shop", { scroll: false })}
          >
            <X className="h-3.5 w-3.5" />
            Clear all
          </button>
        </div>
      )}
      <div>
        <label htmlFor={id} className="mb-2 block text-sm font-medium">
          Find a piece
        </label>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            update({ q: new FormData(event.currentTarget).get("q") as string });
          }}
          className="flex gap-2"
        >
          <input
            id={id}
            type="search"
            name="q"
            key={search}
            defaultValue={search}
            placeholder="Search the collection"
            className="rounded border border-border bg-transparent px-3 text-sm"
          />
          <button
            type="submit"
            className="inline-flex min-h-10 items-center gap-2 text-sm"
          >
            <Search className="h-4 w-4" />
            Search
          </button>
        </form>
      </div>
      {select(
        "Category",
        "category",
        category,
        collections(categories).flatMap((g) => [
          { value: g.slug, label: g.title },
          ...g.children.map((c) => ({ value: c.slug, label: "  " + c.title })),
        ]),
      )}
      {select("Colour", "color", color, COLORS)}
      {select("Material", "material", material, MATERIALS)}
      <PriceRange
        key={`${min}-${max}`}
        min={min}
        max={max}
        onCommit={([low, high]) =>
          update({
            minPrice: low > 0 ? low : null,
            maxPrice: high < MAX_PRICE ? high : null,
          })
        }
      />
      <div>
        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(event) =>
              update({ inStock: event.target.checked ? "true" : null })
            }
          />
          Ready-made pieces only
        </label>
      </div>
      <div>
        <p className="mb-2 text-sm font-medium">Sort by</p>
        <Select value={sort} onValueChange={(value) => update({ sort: value })}>
          <SelectTrigger aria-label="Sort by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
