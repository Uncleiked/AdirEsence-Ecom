"use client";
import { useState } from "react";
import {
  customCut,
  suggestedYards,
  type Style,
  type Bundle,
} from "@/lib/commerce/pricing";
import { stockUnits, cutUnits, type Balance } from "@/lib/commerce/yardage";
import { sizeKey } from "@/lib/commerce/stock";
import { ALPHA_SIZES } from "@/lib/sizing/garment-sizing";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/utils";
export function PiecePricing({
  initial,
  requiredForSale,
  enabled,
  options,
}: {
  initial: Partial<Style>;
  requiredForSale?: boolean;
  enabled: boolean;
  options: ({ name: string } & Bundle & Balance)[];
}) {
  const [active, toggle] = useState(enabled);
  const [idx, pick] = useState(0);
  const [s, edit] = useState(initial);
  const fields = ["yards", "tailoring", "packaging", "profit"] as const;
  const started =
    fields.some((k) => s[k] != null) ||
    !!Object.keys(s.cuts ?? {}).length ||
    initial.tailoring != null;
  const choice = options[idx] ? idx : 0;
  const base = customCut(s, options[choice]);
  const fixed = (s.profit ?? 0) + (s.tailoring ?? 0) + (s.packaging ?? 0);
  return (
    <fieldset className="min-w-0 space-y-3 border-y py-5">
      <legend className="font-semibold">Fabric pricing</legend>
      <label className="flex gap-2 items-center">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => toggle(e.target.checked)}
          name="customizationEnabled"
        />
        Offer tailoring from fabric inventory
      </label>
      <p className="text-sm text-muted-foreground">
        Set the base cut with allowance and the fixed costs per piece. Enter 0
        for a waived cost.{" "}
        {requiredForSale
          ? "Disabling tailoring pauses sales. A bundle cost and complete cuts are required for this style."
          : "Turn off tailoring to sell only finished stock."}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((k, i) => (
          <label className="grid gap-1" key={k}>
            {
              [
                "Base cut (yd)",
                "Sewing (₦)",
                "Packaging (₦)",
                "Profit per piece (₦)",
              ][i]
            }
            <Input
              name={k}
              disabled={!active}
              required={active && started}
              type="number"
              min={i ? 0 : 0.01}
              max={i ? 100000000 : 21.87}
              step={i ? 1 : 0.01}
              defaultValue={initial[k]}
              onChange={(e) =>
                edit({
                  ...s,
                  [k]: e.target.value ? Number(e.target.value) : undefined,
                })
              }
            />
          </label>
        ))}
      </div>
      {active && (
        <div className="space-y-4">
          <h3 className="font-semibold">Cuts by size</h3>
          <p className="text-sm text-muted-foreground">
            Leave a cut blank to use its suggested yards. For a 3 yd base, 2XL
            and 3XL use 4 yd. Both 4XL and 5XL use 5 yd. Other base cuts apply
            to all sizes. Enter 0 to turn off tailoring for a size.
          </p>
          {options.length ? (
            <label className="block text-sm font-medium">
              Preview selling prices
              <select
                className="mt-2 block w-full min-w-0 rounded-md border bg-background p-2.5"
                value={choice}
                onChange={(e) => pick(Number(e.target.value))}
              >
                {options.map((m, i) => (
                  <option value={i} key={i}>
                    {m.name} · {formatPrice(m.bundlePrice)} / {m.bundleYards} yd
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <a href="/admin/fabrics" className="underline text-sm">
              Set a bundle cost under Fabric inventory to preview a price.
            </a>
          )}
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm tabular-nums text-right">
              <thead className="bg-emerald-950 text-white">
                <tr>
                  <th className="p-2 text-left">Size</th>
                  <th className="text-left">Yards</th>
                  <th className="p-1">Fabric</th>
                  <th className="p-2">Selling price</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ALPHA_SIZES.map((size) => {
                  const key = sizeKey(size);
                  const value = s.cuts?.[key];
                  const cut = customCut(s, options[choice], undefined, size);
                  const roll = options[choice];
                  const possible =
                    cut && roll
                      ? Math.floor(
                          stockUnits(roll) /
                            cutUnits(roll, cut.usageCm, cut.usageYards),
                        )
                      : null;
                  return (
                    <tr key={size}>
                      <th scope="row" className="p-2 text-left">
                        {size}
                      </th>
                      <td className="py-1">
                        <Input
                          className="w-16 px-1.5 placeholder:text-muted-foreground sm:w-24"
                          type="number"
                          min={0}
                          max={21.87}
                          step={0.01}
                          name={"cut" + size}
                          aria-label={size + " yards"}
                          value={value ?? ""}
                          placeholder={
                            s.yards
                              ? String(suggestedYards(s.yards, size))
                              : "—"
                          }
                          onChange={(e) => {
                            const cuts = { ...s.cuts };
                            if (e.target.value === "") delete cuts[key];
                            else cuts[key] = Number(e.target.value);
                            edit({ ...s, cuts });
                          }}
                        />
                      </td>
                      <td className="px-1">
                        {cut ? formatPrice(cut.price - fixed) : "—"}
                        {possible != null && (
                          <span className="block text-xs text-muted-foreground">
                            {possible} {possible === 1 ? "cut" : "cuts"} left
                          </span>
                        )}
                      </td>
                      <td className="px-2 font-medium">
                        {cut
                          ? formatPrice(cut.price)
                          : value === 0
                            ? "Off"
                            : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {base
              ? "Counts show how many of each size would fit if you used this entire colour for that size. All styles share the balance."
              : "Tailoring requires a priced fabric and all four base values."}
          </p>
        </div>
      )}
    </fieldset>
  );
}
