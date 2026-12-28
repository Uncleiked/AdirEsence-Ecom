"use client";
import { useState } from "react";
import { toast } from "sonner";
import { useHydrated } from "@/hooks/use-hydrated";
import { useCartActions } from "@/lib/store/cart-store-provider";
import { ALPHA_SIZES } from "@/lib/sizing/garment-sizing";
import Image from "@/components/storefront/SanityImage";
import { productImage } from "@/lib/storefront";
import { patternNotice } from "@/lib/customization/photos";
import { garmentPolicy } from "@/lib/commerce/garment-policy";
import { validHeight, MIN_HEIGHT, MAX_HEIGHT } from "@/lib/commerce/stock";
import { formatPrice } from "@/lib/utils";
import { SizeGuide, BottomChart } from "@/components/storefront/SizeGuide";
import { useProductCustomization } from "@/components/storefront/ProductCustomization";

interface Props {
  productId: string;
  name: string;
  slug: string;
  image?: string;
  fitNotes?: string | null;
  mode: "none" | "alpha";
  schedule?: { readyDays: number; customMin: number; customMax: number };
  skirt?: boolean;
  bottom?: boolean;
}
export function AlphaSizePurchaseForm({
  productId,
  name,
  slug,
  image,
  mode,
  fitNotes,
  skirt,
  bottom,
  schedule,
}: Props) {
  const state = useProductCustomization();

  const { addItem, openCart } = useCartActions();
  const [height, setHeight] = useState("");
  const interactive = useHydrated();
  if (!state) return null;
  const { current, options, alphaSize, selectSize, selected, group } = state;
  const policy = garmentPolicy(state.product.category);
  const preview =
    policy.singleFabric &&
    selected &&
    !selected.original &&
    !state.photos.fallback
      ? productImage(state.photos.active, 180)
      : undefined;
  const sized = mode === "alpha" || policy.singleFabric;
  const tailored =
    current?.kind === "tailored" ||
    (!current &&
      !!selected?.available.length &&
      selected.available.every((o) => o.kind === "tailored"));
  const heightCm = !policy.top && height ? Number(height) : undefined;
  const valid = policy.top || (height ? validHeight(heightCm) : !tailored);
  const missingColour = !selected && group?.available;
  const unavailable =
    !selected?.available.length || current?.kind === "unavailable";
  const disabledSizes = ALPHA_SIZES.filter(
    (size) => !options.some((o) => o.size === size && o.kind !== "unavailable"),
  );
  const disabled =
    !interactive || !current || unavailable || !valid || current.remaining <= 0;
  const timing = tailored
    ? `Allow ${schedule?.customMin ?? 5}–${schedule?.customMax ?? 7} working days for tailoring, plus delivery.`
    : schedule
      ? `Allow about ${schedule.readyDays} days for ready pieces.`
      : "Check delivery timing at checkout.";
  return (
    <section className="sf-size-form" aria-label="Choose your fit">
      {sized && (
        <>
          <div className="sf-size-heading">
            <h2>Select your size</h2>
            <SizeGuide
              mode="alpha"
              category={state.product.category}
              skirt={skirt}
              selected={alphaSize}
              notes={fitNotes}
            />
          </div>
          <div
            className="sf-size-choices"
            role="group"
            aria-label="Garment size"
          >
            {ALPHA_SIZES.map((size) => (
              <button
                type="button"
                className="sf-size-choice disabled:cursor-not-allowed disabled:line-through disabled:opacity-50"
                key={size}
                aria-pressed={alphaSize === size}
                data-selected={alphaSize === size}
                disabled={!interactive || disabledSizes.includes(size)}
                onClick={() => selectSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
          {policy.singleFabric && selected && !unavailable && (
            <div className="mt-3 flex items-center gap-3 rounded-md bg-muted/60 px-3 py-2.5 text-sm leading-relaxed">
              {preview && (
                <a
                  className="shrink-0 md:hidden"
                  href="#piece-gallery"
                  aria-label={`View ${selected.name} photo`}
                >
                  <Image
                    alt=""
                    src={preview}
                    width={54}
                    height={72}
                    className="h-[72px] w-[54px] rounded bg-white object-contain"
                  />
                </a>
              )}
              <p aria-live="polite" aria-atomic="true">
                {patternNotice(
                  selected,
                  state.patterns[0].colours[0].name,
                  state.photos,
                  alphaSize,
                )}
              </p>
            </div>
          )}
          {selected && (
            <dl className="mt-3 space-y-1 text-sm" aria-live="polite">
              {(
                [
                  ["ready", "Ready to wear"],
                  ["tailored", "Made to order"],
                  ["unavailable", "Not available"],
                ] as const
              ).map(([kind, label]) => {
                const sizes = options
                  .filter((o) => o.kind === kind)
                  .map((o) => o.size);
                return sizes.length > 0 ? (
                  <div
                    key={kind}
                    className={
                      "flex flex-wrap justify-between gap-x-3 " +
                      (kind === "unavailable" ? "text-muted-foreground" : "")
                    }
                  >
                    <dt className="font-medium">{label}</dt>
                    <dd>{sizes.join(", ")}</dd>
                  </div>
                ) : null;
              })}
            </dl>
          )}
        </>
      )}
      <div className="mt-4 text-sm leading-relaxed" role="status">
        {missingColour ? (
          "Choose a colour to check availability."
        ) : unavailable ? (
          current && selected?.available.length ? (
            "Not available in this size. Choose another size or colour."
          ) : policy.singleFabric ? (
            "Not available in this colour."
          ) : (
            "Not available. Choose another fabric or colour."
          )
        ) : current ? (
          <div className="border-l-2 border-emerald-800 pl-3">
            <div className="flex flex-wrap justify-between gap-x-3 font-semibold">
              <span>
                {tailored ? "Made to order" : "Ready to wear"}
                {alphaSize && " · " + alphaSize}
              </span>
              <span>{formatPrice(current.price)}</span>
            </div>
            {tailored && selected?.original && !state.product.customOnly && (
              <p>
                {policy.singleFabric
                  ? "We can tailor this size in the same fabric."
                  : "This size is out of ready stock. We can make it in the same fabric."}
              </p>
            )}
            <p>{timing}</p>
          </div>
        ) : null}
      </div>
      {sized && bottom && (
        <BottomChart
          selected={alphaSize}
          disabledSizes={disabledSizes}
          skirt={skirt}
          onSize={selectSize}
          notes={fitNotes}
        />
      )}
      {!policy.top && (sized || tailored) && !unavailable && (
        <label className="mt-4 grid gap-1.5 text-sm">
          <span>
            Height in cm · {tailored ? "required for tailoring" : "optional"}
          </span>
          <input
            className="w-full rounded-md border bg-background p-3"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            type="number"
            min={MIN_HEIGHT}
            max={MAX_HEIGHT}
            required={tailored}
            placeholder="e.g. 168"
            inputMode="numeric"
          />
          {height && !valid && (
            <span role="alert">
              Enter a whole number from {MIN_HEIGHT} to {MAX_HEIGHT} cm.
            </span>
          )}
        </label>
      )}
      <button
        className="sf-purchase mt-4"
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled || !current) return;
          addItem({
            productId,
            name,
            price: current.price,
            slug,
            image: productImage(state.photos.active, 600) ?? image,
            alphaSize,
            heightCm,
            customization: current.selection,
          });
          openCart();
          toast.success("Added " + name + " to your bag");
        }}
      >
        {missingColour
          ? "Choose a colour"
          : unavailable
            ? "Not available"
            : !current
              ? "Choose a size"
              : !current.remaining
                ? "Maximum quantity in bag"
                : !valid
                  ? "Add your height"
                  : (alphaSize
                      ? "Add size " + alphaSize + " to bag"
                      : "Add to bag") +
                    " · " +
                    formatPrice(current.price)}
      </button>
    </section>
  );
}
