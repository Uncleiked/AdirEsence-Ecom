"use client";
import { useRef, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import {
  useCartActions,
  useProductQuantity,
} from "@/lib/store/cart-store-provider";
import {
  getAvailableAlphaSizes,
  type AlphaSize,
} from "@/lib/sizing/garment-sizing";
import { SizeGuide } from "@/components/storefront/SizeGuide";
import { usePurchaseFabric } from "@/components/storefront/ProductCustomization";

interface Props {
  productId: string;
  name: string;
  price: number;
  image?: string;
  stock: number;
  slug: string;
  availableSizes?: string[] | null;
  fitNotes?: string | null;
}

export function AlphaSizePurchaseForm({
  productId,
  name,
  price,
  image,
  stock: originalStock,
  slug,
  availableSizes,
  fitNotes,
}: Props) {
  const { addItem, openCart } = useCartActions();
  const { stock, customization, blockedLabel, interactive } = usePurchaseFabric(
    originalStock,
    price,
  );
  const quantity = useProductQuantity(productId, customization);
  const [selected, setSelected] = useState<AlphaSize | null>(null);
  const group = useRef<HTMLDivElement>(null);
  const sizes = getAvailableAlphaSizes(availableSizes);
  const atMax = quantity >= stock;
  const keyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next = index;
    if (["ArrowRight", "ArrowDown"].includes(event.key))
      next = (index + 1) % sizes.length;
    else if (["ArrowLeft", "ArrowUp"].includes(event.key))
      next = (index - 1 + sizes.length) % sizes.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = sizes.length - 1;
    else return;
    event.preventDefault();
    setSelected(sizes[next]);
    group.current
      ?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
      [next]?.focus();
  };
  return (
    <section className="sf-size-form" aria-label="Choose your size">
      <div className="sf-size-heading">
        <h2>Select your size{selected ? ` — ${selected}` : ""}</h2>
        <SizeGuide mode="alpha" notes={fitNotes} />
      </div>
      <div
        className="sf-size-choices"
        role="radiogroup"
        aria-label="Garment size"
        ref={group}
      >
        {sizes.map((size, i) => (
          <button
            key={size}
            type="button"
            role="radio"
            disabled={!interactive}
            aria-checked={selected === size}
            tabIndex={selected === size || (!selected && i === 0) ? 0 : -1}
            onClick={() => setSelected(size)}
            onKeyDown={(event) => keyDown(event, i)}
            className="sf-size-choice"
          >
            {size}
          </button>
        ))}
      </div>
      {!sizes.length && (
        <p className="sf-size-help">
          Sizing is currently unavailable. Contact us about this piece.
        </p>
      )}
      <button
        type="button"
        disabled={
          !interactive ||
          stock <= 0 ||
          atMax ||
          !selected ||
          !sizes.includes(selected)
        }
        className="sf-purchase mt-5"
        onClick={() => {
          if (
            !interactive ||
            !selected ||
            !sizes.includes(selected) ||
            stock <= 0 ||
            atMax
          )
            return;
          addItem(
            {
              productId,
              name,
              price,
              image,
              slug,
              alphaSize: selected,
              ...(customization ? { customization } : {}),
            },
            1,
          );
          openCart();
          toast.success(`Added ${name} in size ${selected}`);
        }}
      >
        {blockedLabel ||
          (stock <= 0
            ? "Sold out"
            : atMax
              ? "Maximum available quantity in bag"
              : selected
                ? `Add size ${selected} to bag`
                : "Choose a size")}
      </button>
    </section>
  );
}
