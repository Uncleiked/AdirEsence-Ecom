"use client";
import Link from "next/link";
import {
  fitFor,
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
    [75, 81, 89, 97, 107, 120, 133, 146, 159],
    [86, 92, 100, 108, 117, 126, 136, 146, 156],
    [88, 96, 104, 112, 122, 134, 146, 158, 170],
  ],
  curved: [
    [66, 73, 80, 88, 98, 108, 116, 125, 134],
    [90, 98, 104, 112, 120, 127, 137, 146, 155],
    [83, 90, 97, 105, 115, 125, 135, 145, 155],
  ],
};

export function FitChart({
  fitProfile,
  category,
  skirt = false,
  selected,
}: {
  skirt?: boolean;
  category?: GarmentCategory | null;
  fitProfile?: string | null;
  selected?: string;
}) {
  const { top, corset, dress, jumpsuit, twoPiece, madeToOrder } =
    garmentPolicy(category);
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [cut, setCut] = useState<keyof typeof cuts>(
    (skirt && !fitProfile) || fitFor(category, fitProfile) === "women"
      ? "curved"
      : "straight",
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
        {corset
          ? "Measure around your fullest bust and natural waist. Check your underbust and torso length with the tailor for a close fit."
          : top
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
            {(top || corset
              ? ["Size", corset ? "Bust" : "Chest", "Waist"]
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
              {(top || corset ? [cuts[cut][2], cuts[cut][0]] : cuts[cut]).map(
                (row) => (
                  <td key={row[0]}>
                    {value(row[i])}–{value(row[i + 1])}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!top && !corset && !dress && !twoPiece && !jumpsuit && (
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
      {corset && (
        <p>Enter your barefoot height in centimetres for tailoring.</p>
      )}
      {!top && !corset && (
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
            {twoPiece
              ? "Use the chest for the top and the waist and hips for the bottoms. Choose the larger size if they differ."
              : jumpsuit
                ? "Measure shoulder to waist and inside leg for length. Share any extra fit information with the shop before paying."
                : dress
                  ? "For dress length, measure from the top of your shoulder to the desired hem."
                  : "Trouser length runs from crotch to ankle. For shorts and jorts, measure to the desired hem. Measure skirts from the waist down."}{" "}
            {madeToOrder
              ? "Enter your barefoot height in centimetres for tailoring."
              : category
                ? "Height is required for tailoring and optional for ready stock."
                : "Ready shirts only need a letter size. Corsets require height for tailoring. For dresses and bottoms, height is required for tailoring and optional for ready stock."}
          </p>
        </>
      )}
    </section>
  );
}
export function SizeGuide({
  fitProfile,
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
  fitProfile?: string | null;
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
          <FitChart
            fitProfile={fitProfile}
            category={category}
            skirt={skirt}
            selected={selected}
          />
        )}
        <Link href="/contact" className="sf-link text-sm">
          Ask us about sizing
        </Link>
      </DialogContent>
    </Dialog>
  );
}

export function GarmentChart({
  category,
  fitProfile,
  selected,
  skirt,
  onSize,
  disabledSizes = [],
  notes,
}: {
  category?: GarmentCategory | null;
  fitProfile?: string | null;
  selected?: (typeof ALPHA_SIZES)[number];
  skirt?: boolean;
  disabledSizes?: readonly string[];
  onSize: (size: (typeof ALPHA_SIZES)[number]) => void;
  notes?: string | null;
}) {
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const { twoPiece, jumpsuit, dress, corset } = garmentPolicy(category);
  const label = corset
    ? "Corset"
    : twoPiece
      ? "Two-piece"
      : jumpsuit
        ? "Jumpsuit"
        : dress
          ? "Gown"
          : "Bottoms";
  const profile = fitFor(category, fitProfile);
  const [cut, setCut] = useState<keyof typeof cuts>(
    profile === "women" || (skirt && !fitProfile) ? "curved" : "straight",
  );
  const full = twoPiece || jumpsuit || dress;
  const columns = corset ? [2, 0] : full ? [2, 0, 1] : [0, 1];
  const headers = ["Waist", "Hip", cut === "curved" ? "Bust" : "Chest"];
  const range = (col: number, i: number) =>
    cuts[cut][col]
      .slice(i, i + 2)
      .map((x) => (unit === "cm" ? x : Math.round((x / 2.54) * 10) / 10))
      .join("–");
  const idx = selected ? ALPHA_SIZES.indexOf(selected) : -1;
  return (
    <section
      aria-label={label + " size chart"}
      className="mt-4 min-w-0 rounded-xl border border-emerald-900/15 p-3 text-sm sm:p-4"
    >
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">{label} size chart</h3>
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
      {full || corset || fitProfile ? (
        <p className="text-xs font-medium">
          {profile === "women"
            ? "Women’s cut"
            : profile === "men"
              ? "Men’s cut"
              : "Unisex cut"}{" "}
          · Body measurements ({unit})
        </p>
      ) : (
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
      )}
      <p aria-live="polite" className="my-2 text-xs leading-5">
        {idx >= 0 ? (
          <>
            <strong>Size {selected}</strong>
            {columns.map((c) => (
              <span key={c}>
                {" "}
                · {headers[c]} {range(c, idx)} {unit}
              </span>
            ))}
          </>
        ) : disabledSizes.length === ALPHA_SIZES.length ? (
          "Size reference · currently unavailable"
        ) : (
          "Choose a size above or tap an available row."
        )}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs tabular-nums sm:text-sm">
          <thead className="text-muted-foreground">
            {twoPiece && (
              <tr>
                <th />
                <th scope="col">Top</th>
                <th scope="colgroup" colSpan={2}>
                  Bottoms
                </th>
              </tr>
            )}
            <tr>
              <th className="py-2">Size</th>
              {columns.map((c) => (
                <th scope="col" className="px-1" key={c}>
                  {headers[c]} ({unit})
                </th>
              ))}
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
                <th className="py-2 pl-1 text-left" scope="row">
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
                {columns.map((c) => (
                  <td className="whitespace-nowrap px-1" key={c}>
                    {range(c, i)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Approximate body ranges.{" "}
        {corset
          ? "Measure the fullest bust and natural waist. For a close fit, confirm underbust and torso length with the tailor before ordering."
          : twoPiece
            ? "Choose one size for both pieces. Compare your upper and lower measurements and use the larger size."
            : jumpsuit
              ? "Measure at the fullest chest and hips and at the natural waist. Allow room to sit. Check torso and inside leg length with us for a close fit."
              : dress
                ? "Measure your fullest bust, natural waist and fullest hip. Height helps place the hem. Check shoulder-to-hem length with us if needed."
                : "Measure your natural waist and fullest hip. For elastic waists, fit the hips first. For fixed waistbands choose the larger size if between rows."}
      </p>
      {notes && <p className="mt-2 whitespace-pre-wrap text-xs">{notes}</p>}
    </section>
  );
}
