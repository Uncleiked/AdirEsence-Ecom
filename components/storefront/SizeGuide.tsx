"use client";
import Link from "next/link";
import {
  garmentPolicy,
  type GarmentCategory,
} from "@/lib/commerce/garment-policy";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  ALPHA_SIZES,
  type GarmentSizingMode,
} from "@/lib/sizing/garment-sizing";

// Body ranges in centimetres. Reference curves adapted for the store, not garment specifications.
// adidas.com/us/help/size_charts/men-pants_shorts and nike.com/size-fit/womens-bottoms-alpha/
const cuts = {
  straight: [
    [75, 81, 89, 97, 107, 120, 133, 146],
    [86, 92, 100, 108, 117, 126, 136, 146],
    [88, 96, 104, 112, 122, 134, 146, 158],
  ],
  curved: [
    [66, 73, 80, 88, 98, 108, 116, 125],
    [90, 98, 104, 112, 120, 127, 137, 146],
    [83, 90, 97, 105, 115, 125, 135, 145],
  ],
};

export function FitChart({
  category,
  skirt = false,
  selected,
}: {
  skirt?: boolean;
  category?: GarmentCategory | null;
  selected?: string;
}) {
  const { top, dress, corset } = garmentPolicy(category);
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [cut, setCut] = useState<keyof typeof cuts>(
    skirt || dress || corset ? "curved" : "straight",
  );
  const value = (n: number) =>
    unit === "cm" ? n : Math.round((n / 2.54) * 10) / 10;
  return (
    <section
      className="space-y-4 text-sm leading-relaxed"
      aria-label="Body size chart"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2">
          Cut
          <select
            className="rounded-md border bg-background px-2 py-2"
            value={cut}
            onChange={(e) =>
              setCut(e.target.value === "curved" ? "curved" : "straight")
            }
          >
            <option value="straight">Straight / unisex</option>
            <option value="curved">Curved</option>
          </select>
        </label>
        <div className="inline-flex rounded-md border">
          {(["cm", "in"] as const).map((u) => (
            <button
              type="button"
              key={u}
              aria-pressed={unit === u}
              onClick={() => setUnit(u)}
              className="rounded px-3 py-2 aria-pressed:bg-brand-green aria-pressed:text-white"
            >
              {u}
            </button>
          ))}
        </div>
      </div>
      <p>
        {top
          ? "Measure the fullest part of your chest and your natural waist with the tape level."
          : "Measure your natural waist, fullest hip and chest with the tape level."}{" "}
        These are approximate body ranges. Check the cut of your piece before
        ordering.
      </p>
      <table className="w-full text-left text-xs tabular-nums sm:text-sm">
        <caption className="mb-2 text-left font-semibold">
          Body measurements in {unit === "cm" ? "centimetres" : "inches"}
        </caption>
        <thead>
          <tr>
            {(top
              ? ["Size", "Chest", "Waist"]
              : ["Size", "Waist", "Hip", "Chest"]
            ).map((c) => (
              <th key={c} scope="col" className="pb-2">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ALPHA_SIZES.map((s, i) => (
            <tr
              key={s}
              className={
                "border-t " +
                (selected === s ? "bg-brand-green text-white" : "")
              }
            >
              <th scope="row" className="py-2">
                {s}
              </th>
              {(top ? [cuts[cut][2], cuts[cut][0]] : cuts[cut]).map((row) => (
                <td key={row[0]}>
                  {value(row[i])}–{value(row[i + 1])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!top && !dress && (
        <>
          <p>
            <strong>Fixed waistband or belt loops</strong> · Allow room at both
            the waist and hip. If you are on a boundary or between sizes, choose
            the larger size.
          </p>
          <p>
            <strong>Elastic waist</strong> · For cargos, jorts and shorts, check
            your hips first. A stretchy waist still needs enough room through
            the seat.
          </p>
        </>
      )}
      {!top && (
        <>
          <div className="border-t pt-4">
            <h3 className="font-semibold">Height and hem length</h3>
            <p className="my-2">
              Stand barefoot against a wall. Your height helps us place the hem
              independently of your letter size.
            </p>
            <table className="w-full text-left tabular-nums">
              <thead>
                <tr>
                  <th>Length</th>
                  <th>Height ({unit})</th>
                </tr>
              </thead>
              <tbody>
                {[
                  [90, 159],
                  [160, 174],
                  [175, 189],
                  [190, 250],
                ].map(([a, b], i) => (
                  <tr key={a} className="border-t">
                    <td className="py-1.5">
                      {["Petite", "Regular", "Tall", "Extra tall"][i]}
                    </td>
                    <td>
                      {value(a)}–{value(b)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            {dress
              ? "For dress length, measure from the top of your shoulder to the desired hem."
              : "Trouser length runs from crotch to ankle. For shorts and jorts, measure to the desired hem. Measure skirts from the waist down."}{" "}
            {category
              ? "Height is required for tailoring and optional for ready stock."
              : "Tops and corsets only need a letter size. For dresses and bottoms, height is required for tailoring and optional for ready stock."}
          </p>
        </>
      )}
    </section>
  );
}
export function SizeGuide({
  category,
  mode,
  notes,
  skirt,
  selected,
}: {
  mode: GarmentSizingMode;
  notes?: string | null;
  skirt?: boolean;
  category?: GarmentCategory | null;
  selected?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="sf-link text-sm">
          Size guide
        </button>
      </DialogTrigger>
      <DialogContent className="sf-modal max-h-[88svh] overflow-y-auto px-4 sm:max-w-xl sm:px-6">
        <DialogTitle>Find your fit</DialogTitle>
        <DialogDescription>
          {mode === "none"
            ? "This piece has no letter size."
            : "Compare your measurements before choosing your size."}
        </DialogDescription>
        {notes && <p className="text-sm">{notes}</p>}
        {mode !== "none" && (
          <FitChart category={category} skirt={skirt} selected={selected} />
        )}
        <Link href="/contact" className="sf-link text-sm">
          Ask us about sizing
        </Link>
      </DialogContent>
    </Dialog>
  );
}

export function BottomChart({
  selected,
  skirt,
  onSize,
  disabledSizes = [],
  notes,
}: {
  selected?: (typeof ALPHA_SIZES)[number];
  skirt?: boolean;
  disabledSizes?: readonly string[];
  onSize: (size: (typeof ALPHA_SIZES)[number]) => void;
  notes?: string | null;
}) {
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [cut, setCut] = useState<keyof typeof cuts>(
    skirt ? "curved" : "straight",
  );
  const range = (col: number, i: number) =>
    cuts[cut][col]
      .slice(i, i + 2)
      .map((x) => (unit === "cm" ? x : Math.round((x / 2.54) * 10) / 10))
      .join("–");
  const idx = selected ? ALPHA_SIZES.indexOf(selected) : -1;
  return (
    <section
      aria-label="Bottoms size chart"
      className="mt-4 rounded-xl border border-emerald-900/15 p-3 text-sm sm:p-4"
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Bottoms size chart</h3>
        <div className="flex rounded-lg border p-0.5">
          {(["cm", "in"] as const).map((u) => (
            <button
              type="button"
              key={u}
              className="rounded-md px-3 py-1 text-xs font-medium aria-pressed:bg-brand-green aria-pressed:text-white"
              aria-pressed={unit === u}
              onClick={() => setUnit(u)}
            >
              {u}
            </button>
          ))}
        </div>
      </header>
      <label className="mb-2 flex items-center gap-2 text-xs">
        Fit
        <select
          className="min-w-0 grow rounded-md border bg-background px-2 py-1.5"
          value={cut}
          onChange={(e) =>
            setCut(e.target.value === "curved" ? "curved" : "straight")
          }
        >
          <option value="straight">Straight / unisex</option>
          <option value="curved">Curved / skirts</option>
        </select>
      </label>
      <p aria-live="polite" className="my-2 text-xs leading-5">
        {idx >= 0 ? (
          <>
            <strong>Size {selected}</strong> · Waist {range(0, idx)} {unit} ·
            Hip {range(1, idx)} {unit}
          </>
        ) : (
          "Choose a size above or tap a row below."
        )}
      </p>
      <table className="w-full text-left text-xs tabular-nums sm:text-sm">
        <thead>
          <tr className="text-muted-foreground">
            <th className="p-2">Size</th>
            <th>Waist ({unit})</th>
            <th>Hip ({unit})</th>
          </tr>
        </thead>
        <tbody>
          {ALPHA_SIZES.map((size, i) => (
            <tr
              key={size}
              className={
                "relative border-t " +
                (size === selected
                  ? "bg-brand-green font-semibold text-white"
                  : "hover:bg-muted")
              }
            >
              <th className="p-2 text-left" scope="row">
                <button
                  type="button"
                  className="after:absolute after:inset-0 disabled:cursor-not-allowed disabled:line-through disabled:opacity-50"
                  disabled={disabledSizes.includes(size)}
                  aria-label={"Select size " + size}
                  aria-pressed={selected === size}
                  onClick={() => onSize(size)}
                >
                  {size}
                </button>
              </th>
              <td>{range(0, i)}</td>
              <td>{range(1, i)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Approximate body measurements. Measure at your natural waist and fullest
        hip. For elastic waists, fit the hips first. For fixed waistbands,
        choose the larger size if between rows.
      </p>
      {notes && <p className="mt-2 text-xs">{notes}</p>}
    </section>
  );
}
