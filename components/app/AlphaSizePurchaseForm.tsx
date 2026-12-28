"use client";
import { useState, useTransition } from "react";
import { SignInButton, useAuth } from "@clerk/nextjs";
import { toast } from "sonner";
import {
  useCartActions,
  useProductQuantity,
} from "@/lib/store/cart-store-provider";
import {
  ALPHA_SIZES,
  getAvailableAlphaSizes,
  type AlphaSize,
} from "@/lib/sizing/garment-sizing";
import {
  available,
  needsHeight,
  validHeight,
  MIN_HEIGHT,
  MAX_HEIGHT,
  type Supply,
} from "@/lib/commerce/stock";
import { SizeGuide, BottomChart } from "@/components/storefront/SizeGuide";
import {
  useProductCustomization,
  usePurchaseFabric,
} from "@/components/storefront/ProductCustomization";
import { requestPiece } from "@/lib/actions/requests";
interface Props {
  productId: string;
  name: string;
  price: number;
  slug: string;
  image?: string;
  availableSizes?: string[] | null;
  fitNotes?: string | null;
  mode: "none" | "alpha";
  supply: Supply;
  schedule?: { readyDays: number; customMin: number; customMax: number };
  skirt?: boolean;
  bottom?: boolean;
}
export function AlphaSizePurchaseForm({
  productId,
  name,
  price: basePrice,
  slug,
  image,
  mode,
  availableSizes,
  fitNotes,
  supply,
  skirt,
  bottom,
  schedule,
}: Props) {
  const state = useProductCustomization();
  const { isSignedIn } = useAuth();
  const { addItem, openCart } = useCartActions();
  const [alphaSize, selectSize] = useState<AlphaSize>();
  const [height, setHeight] = useState("");
  const [busy, start] = useTransition();
  const sized = mode === "alpha";
  const needsSize = sized && !alphaSize;
  const fitAvailable =
    !sized ||
    (!!alphaSize && getAvailableAlphaSizes(availableSizes).includes(alphaSize));
  const { stock, customization, interactive, price } = usePurchaseFabric(
    available(supply, alphaSize),
    basePrice,
  );
  const count = useProductQuantity(
    productId,
    customization,
    supply.sizeStock && !customization ? alphaSize : undefined,
  );
  const custom = needsHeight(supply, state?.choice);
  const heightCm = height ? Number(height) : undefined;
  const valid = height ? validHeight(heightCm) : !custom;
  const soldOut = price <= 0 || (!needsSize && (!fitAvailable || !stock));
  const missingColour = !!state?.choice && !customization;
  const disabled =
    !interactive ||
    !!needsSize ||
    !valid ||
    busy ||
    missingColour ||
    (!!state?.choice && !state.confirmed);
  const canBuy = !soldOut && stock > count;
  const request = () =>
    start(async () => {
      try {
        const result = await requestPiece({
          productId,
          alphaSize,
          heightCm,
          materialId: customization?.materialId,
        });
        if (result.ok)
          toast.success("Request saved. Track it under My orders.", {
            action: {
              label: "My orders",
              onClick: () => window.location.assign("/shop/orders"),
            },
          });
        else toast.error(result.error);
      } catch {
        toast.error("Could not save your request. Please try again.");
      }
    });
  return (
    <section className="sf-size-form" aria-label="Choose your fit">
      {sized && (
        <>
          <div className="sf-size-heading">
            <h2>Select your size</h2>
            <SizeGuide
              mode="alpha"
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
                className="sf-size-choice"
                key={size}
                aria-pressed={alphaSize === size}
                data-selected={alphaSize === size}
                disabled={!interactive}
                onClick={() => selectSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
          {bottom && (
            <BottomChart
              selected={alphaSize}
              skirt={skirt}
              onSize={selectSize}
              notes={fitNotes}
            />
          )}
        </>
      )}
      {(sized || custom) && (
        <label className="mt-4 grid gap-1.5 text-sm">
          <span>
            Height in cm · {custom ? "required for tailoring" : "optional"}
          </span>
          <input
            className="w-full rounded-md border bg-background p-3"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            type="number"
            min={MIN_HEIGHT}
            max={MAX_HEIGHT}
            required={custom}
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
      <p aria-live="polite" className="mt-3 text-sm leading-relaxed">
        {missingColour
          ? "Select a fabric colour or switch back to the photograph."
          : soldOut || price <= 0
            ? "Request confirmation within 7 days. We’ll check the size, fabric and price before you pay."
            : custom
              ? `Made to order · allow ${schedule?.customMin ?? 5}–${schedule?.customMax ?? 7} working days for tailoring, plus delivery.${(schedule?.customMax ?? 7) <= 7 ? " During busy periods this may take 7–10 working days or up to 14." : ""} We’ll let you know if timing changes.`
              : !stock && !needsSize
                ? "Request a stock check."
                : alphaSize
                  ? "Available in " +
                    alphaSize +
                    (schedule
                      ? ` · allow about ${schedule.readyDays} days. Check delivery at checkout.`
                      : "")
                  : schedule
                    ? `Allow about ${schedule.readyDays} days for ready pieces. Check delivery at checkout.`
                    : "See checkout for delivery timing."}
      </p>
      {soldOut && !missingColour && !isSignedIn ? (
        <SignInButton mode="modal">
          <button
            type="button"
            className="sf-purchase mt-4"
            disabled={disabled}
          >
            Sign in to request this piece
          </button>
        </SignInButton>
      ) : (
        <button
          className="sf-purchase mt-4"
          type="button"
          disabled={disabled || (!soldOut && !canBuy)}
          onClick={() => {
            if (disabled) return;
            if (soldOut) return request();
            if (!canBuy) return;
            addItem({
              productId,
              name,
              price,
              slug,
              image,
              alphaSize,
              heightCm,
              customization,
            });
            openCart();
            toast.success("Added " + name + " to your bag");
          }}
        >
          {busy
            ? "Saving…"
            : needsSize
              ? "Choose a size"
              : missingColour
                ? "Choose a colour"
                : !valid
                  ? "Add your height"
                  : soldOut
                    ? "Ask about this piece"
                    : !canBuy
                      ? "Maximum quantity in bag"
                      : alphaSize
                        ? "Add size " +
                          alphaSize +
                          " to bag" +
                          (customization
                            ? " · ₦" + price.toLocaleString("en-NG")
                            : "")
                        : "Add to bag" +
                          (customization
                            ? " · ₦" + price.toLocaleString("en-NG")
                            : "")}
        </button>
      )}
    </section>
  );
}
