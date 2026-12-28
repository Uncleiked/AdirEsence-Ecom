"use client";
import { formatPrice } from "@/lib/utils";
import { useState } from "react";
import { materialCapacity } from "@/lib/customization/fabrics";
import { useProductCustomization } from "./ProductCustomization";
export function SelectedPrice({ price }: { price: number }) {
  const state = useProductCustomization();
  const amount = state?.choice ? state.customPrice : price;
  return (
    <p className="sf-product-price" aria-live="polite">
      {amount
        ? formatPrice(amount)
        : state?.choice === "pending"
          ? "Choose a colour"
          : "Price on request"}
    </p>
  );
}
export function FabricPicker() {
  const state = useProductCustomization();
  const [pattern, setPattern] = useState("");
  if (!state?.product.customizationEnabled) return null;
  const { materials, product, choice, choose, selection, capacity, confirmed } =
    state;
  const options = materials.filter((m) => m.enabled && m.pattern?.enabled);
  const patterns = [
    ...new Map(options.map((m) => [m.pattern!._id, m.pattern!.name])).entries(),
  ];
  const colors = options.filter((m) => m.pattern?._id === pattern);
  return (
    <fieldset className="mt-5 space-y-3 border-y py-4 text-sm">
      <legend className="pr-3 font-semibold">Fabric &amp; colour</legend>
      <label className="grid gap-1.5">
        Material
        <select
          className="w-full rounded-md border bg-background p-3"
          value={pattern}
          onChange={(e) => {
            setPattern(e.target.value);
            choose(e.target.value ? "pending" : "");
          }}
        >
          <option value="">As photographed</option>
          {patterns.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      {pattern && (
        <>
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Fabric colour"
          >
            {colors.map((m) => (
              <button
                key={m._id}
                type="button"
                onClick={() => choose(m._id)}
                aria-pressed={choice === m._id}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border px-3 aria-pressed:border-current aria-pressed:font-bold"
              >
                <span
                  className="size-3 rounded-full border"
                  style={{ backgroundColor: m.colorHex }}
                />
                {m.colorName}
                {(!materialCapacity(m, product) || !m.customPrice) && (
                  <span className="text-xs font-normal">On request</span>
                )}
              </button>
            ))}
          </div>
          <p className="leading-relaxed" role="status">
            {!confirmed ? (
              "Fabric stock could not be confirmed."
            ) : selection ? (
              <>
                <strong>
                  {selection.colorName} · {selection.patternName}
                </strong>{" "}
                {capacity && state.customPrice
                  ? "is available to tailor for " +
                    formatPrice(state.customPrice) +
                    "."
                  : capacity
                    ? "needs a price confirmation."
                    : "needs a stock check."}{" "}
                Your fabric will have a different pattern from the one in the
                photo. The photo shows the cut.
              </>
            ) : (
              "Select a colour to check fabric availability."
            )}
          </p>
        </>
      )}
      {!patterns.length && (
        <p className="sf-size-help">Other fabrics are currently unavailable.</p>
      )}
    </fieldset>
  );
}
