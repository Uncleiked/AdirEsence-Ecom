"use client";
import { useId, useState } from "react";
import { toast } from "sonner";
import {
  useCartActions,
  useProductQuantity,
} from "@/lib/store/cart-store-provider";
import { SizeGuide } from "@/components/storefront/SizeGuide";
import { usePurchaseFabric } from "@/components/storefront/ProductCustomization";
import {
  GARMENT_SIZING_VERSION,
  getLengthLabel,
  getLengthType,
  getMeasurementRange,
  getMeasurementSuggestions,
  validateGarmentSizing,
  type FitProfile,
  type GarmentSizing,
  type MeasurementUnit,
  type RequiredGarmentSizingMode,
} from "@/lib/sizing/garment-sizing";

interface Props {
  productId: string;
  name: string;
  price: number;
  image?: string;
  stock: number;
  slug: string;
  mode: RequiredGarmentSizingMode;
  fitNotes?: string | null;
}

export function GarmentPurchaseForm({
  productId,
  name,
  price,
  image,
  stock: originalStock,
  slug,
  mode,
  fitNotes,
}: Props) {
  const id = useId().replaceAll(":", "");
  const { addItem, openCart } = useCartActions();
  const { stock, customization, blockedLabel, interactive } = usePurchaseFabric(
    originalStock,
    price,
  );
  const quantity = useProductQuantity(productId, customization);
  const [fit, setFit] = useState<FitProfile | "">("");
  const [unit, setUnit] = useState<MeasurementUnit>("in");
  const [waist, setWaist] = useState("");
  const [hip, setHip] = useState("");
  const [length, setLength] = useState("");
  const lengthType = getLengthType(mode);
  const fields = [
    {
      key: "waist" as const,
      label: "Natural waist",
      value: waist,
      set: setWaist,
      help: "Around your natural waist.",
    },
    {
      key: "hip" as const,
      label: "Hip / seat",
      value: hip,
      set: setHip,
      help: "Around the fullest part of your hips.",
    },
    {
      key: lengthType,
      label: getLengthLabel(lengthType),
      value: length,
      set: setLength,
      help:
        mode === "skirt"
          ? "From waist to desired hem."
          : mode === "shorts"
            ? "From crotch to desired shorts hem."
            : "From crotch to ankle, inside the leg.",
    },
  ];
  const atMax = quantity >= stock;
  return (
    <form
      className="sf-size-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (!interactive || stock <= 0 || atMax) return;
        if (!fit) {
          toast.error("Choose a fit");
          return;
        }
        const sizing: GarmentSizing = {
          version: GARMENT_SIZING_VERSION,
          mode,
          fitProfile: fit,
          unit,
          waist: Number(waist),
          hip: Number(hip),
          length: Number(length),
          lengthType,
        };
        const errors = validateGarmentSizing(sizing, mode);
        if (errors.length) {
          toast.error(errors[0]);
          return;
        }
        addItem(
          {
            productId,
            name,
            price,
            image,
            slug,
            sizing,
            ...(customization ? { customization } : {}),
          },
          1,
        );
        openCart();
        toast.success(`Added ${name} with your measurements`);
      }}
    >
      <div className="sf-size-heading">
        <h2>Make it your fit</h2>
        <SizeGuide mode={mode} notes={fitNotes} />
      </div>
      <p className="sf-size-help mb-4">
        Choose a cut, then add your measurements. Need a hand? Open the size
        guide.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor={`${id}-fit`} className="mb-1.5 block">
            Fit
          </label>
          <select
            id={`${id}-fit`}
            value={fit}
            disabled={!interactive}
            required
            onChange={(event) => setFit(event.target.value as FitProfile | "")}
            className="px-3"
          >
            <option value="">Choose a fit</option>
            <option value="men">Men’s cut</option>
            <option value="women">Women’s cut</option>
            <option value="unisex">Unisex / custom</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-unit`} className="mb-1.5 block">
            Measure in
          </label>
          <select
            id={`${id}-unit`}
            value={unit}
            disabled={!interactive}
            onChange={(event) => {
              const next = event.target.value as MeasurementUnit;
              if (next !== unit) {
                setUnit(next);
                setWaist("");
                setHip("");
                setLength("");
              }
            }}
            className="px-3"
          >
            <option value="in">Inches (in)</option>
            <option value="cm">Centimetres (cm)</option>
          </select>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 min-[420px]:grid-cols-3">
        {fields.map((field) => {
          const range = getMeasurementRange(field.key, unit);
          const list = `${id}-${field.key}-suggestions`;
          return (
            <div key={field.key}>
              <label htmlFor={`${id}-${field.key}`} className="mb-1.5 block">
                {field.label} ({unit})
              </label>
              <input
                id={`${id}-${field.key}`}
                type="number"
                inputMode="decimal"
                required
                min={range.min}
                max={range.max}
                step=".1"
                list={list}
                value={field.value}
                disabled={!interactive}
                onChange={(event) => field.set(event.target.value)}
                placeholder={`${range.min}–${range.max}`}
                aria-describedby={`${id}-${field.key}-help`}
                className="px-3"
              />
              <datalist id={list}>
                {getMeasurementSuggestions(field.key, unit).map((value) => (
                  <option key={value} value={value} />
                ))}
              </datalist>
              <p className="sf-size-help mt-1.5" id={`${id}-${field.key}-help`}>
                {field.help}
              </p>
            </div>
          );
        })}
      </div>
      <p className="sf-size-help mt-3">
        Changing units clears the fields. Your chosen fit and measurements will
        be saved with this item.
      </p>
      <button
        type="submit"
        className="sf-purchase mt-5"
        disabled={!interactive || stock <= 0 || atMax}
      >
        {blockedLabel ||
          (stock <= 0
            ? "Sold out"
            : atMax
              ? "Maximum available quantity in bag"
              : "Add to bag")}
      </button>
    </form>
  );
}
