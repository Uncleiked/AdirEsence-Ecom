"use client";
import { ShirtPalette } from "./ShirtPalette";
import { fixedDesign, garmentPolicy } from "@/lib/commerce/garment-policy";
import { formatPrice } from "@/lib/utils";
import { useProductCustomization } from "./ProductCustomization";

export function SelectedPrice({ price }: { price: number }) {
  const state = useProductCustomization();
  const amount = state ? (state.current?.price ?? state.low) : price;
  const range = state && !state.current && state.high > state.low;
  const message =
    state && !state.selected && state.group?.available
      ? "Choose a colour"
      : "Not available";
  return (
    <p className="sf-product-price" aria-live="polite" aria-atomic="true">
      {amount > 0 ? (
        <>
          {range ? "From " : ""}
          {formatPrice(amount)}
        </>
      ) : (
        message
      )}
    </p>
  );
}

export function FabricPicker() {
  const state = useProductCustomization();
  if (!state) return null;
  const {
    group,
    selectedPattern,
    selected,

    choose,
    patternName,
    confirmed,
    product,
  } = state;
  const fixed = fixedDesign(product);
  const policy = garmentPolicy(product.category);
  if (policy.shirt) return <ShirtPalette product={product} />;
  const fibre = product.material?.trim().toLowerCase();
  const showFibre =
    fibre &&
    ![
      "wood",
      "metal",
      "glass",
      "fabric",
      patternName.toLowerCase().replaceAll(" ", "-"),
    ].includes(fibre);
  const disabledColours = group.colours.filter((c) => !c.available.length);
  const compact = disabledColours.length >= 3;
  const fixedLabel = (
    <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <span className="text-muted-foreground">Material</span>
      <strong className="font-medium">
        {showFibre && (
          <span className="capitalize">{fibre.replaceAll("-", " ")} · </span>
        )}
        {patternName}
      </strong>
    </p>
  );
  return (
    <fieldset className="mt-5 min-w-0 space-y-3 border-y py-4 text-sm">
      <legend className="pr-3 font-semibold">
        {fixed ? "Fabric" : "Fabric & colour"}
      </legend>
      {fixedLabel}
      {!product.previewPatternName && (
        <p className="text-xs text-muted-foreground">
          Fabric name pending confirmation.
        </p>
      )}
      {fixed ? (
        <p className="text-muted-foreground">
          Only the design shown is offered. Hand-dyed markings may vary.
        </p>
      ) : group.colours.length === 1 ? (
        <p className="flex justify-between gap-3">
          <span className="text-muted-foreground">Colour</span>
          {group.colours[0].name}
        </p>
      ) : (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Fabric colour"
        >
          {group?.colours.map((c) => {
            const unavailable = !c.available.length;
            if (compact && unavailable) return null;
            const otherSizes =
              c.current?.kind === "unavailable" && !unavailable;
            return (
              <button
                type="button"
                key={c.id}
                disabled={unavailable}
                onClick={() =>
                  choose(
                    c.original
                      ? undefined
                      : { patternId: selectedPattern, colourId: c.id },
                  )
                }
                aria-pressed={selected?.id === c.id}
                className="inline-flex min-h-11 max-w-full flex-wrap items-center gap-x-2 rounded-full border px-3 py-1.5 aria-pressed:border-current aria-pressed:font-semibold disabled:cursor-not-allowed disabled:text-muted-foreground"
              >
                {c.hex && (
                  <span
                    className="size-3 rounded-full border"
                    style={{ backgroundColor: c.hex }}
                  />
                )}
                {c.name}
                {(unavailable || otherSizes) && (
                  <span className="text-xs font-normal">
                    {unavailable ? "Not available" : "Other sizes"}
                  </span>
                )}
              </button>
            );
          })}
          {compact && (
            <div className="w-full flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-6 text-muted-foreground">
              <span className="font-medium">Not available</span>
              {disabledColours.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled
                  aria-label={c.name + " Not available"}
                  className="inline-flex items-center gap-1.5"
                >
                  {c.hex && (
                    <span
                      className="size-2.5 rounded-full border opacity-60"
                      style={{ backgroundColor: c.hex }}
                    />
                  )}
                  {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {!policy.top && product.customizationEnabled && !confirmed && (
        <p role="status" className="text-muted-foreground">
          Checking fabric availability.{" "}
          {policy.madeToOrder
            ? "Ordering requires a confirmed balance."
            : "Only ready stock can be ordered until confirmed."}
        </p>
      )}
      {policy.accessory && !fixed && selected && !selected.original && (
        <p role="status">
          Selected colour · {selected.name}.{" "}
          {state.photos.fallback && "This colour isn’t pictured. "}Hand-dyed
          markings may vary.
        </p>
      )}
    </fieldset>
  );
}
