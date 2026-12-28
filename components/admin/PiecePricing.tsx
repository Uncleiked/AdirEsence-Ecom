"use client";
import { useState } from "react";
import {
  customPrice,
  cutCm,
  type Style,
  type Bundle,
} from "@/lib/commerce/pricing";
import { Input } from "@/components/ui/input";
import { formatPrice } from "@/lib/utils";
export function PiecePricing({
  initial,
  enabled,
  options,
}: {
  initial: Partial<Style>;
  enabled: boolean;
  options: ({ name: string } & Bundle)[];
}) {
  const [active, toggle] = useState(enabled);
  const [idx, pick] = useState(0);
  const [s, edit] = useState(initial);
  const total = customPrice(s, options[idx]);
  return (
    <fieldset className="space-y-3 border-y py-5">
      <legend className="font-semibold">Custom pricing</legend>
      <label className="flex gap-2 items-center">
        <input
          type="checkbox"
          checked={active}
          onChange={(e) => toggle(e.target.checked)}
          name="customizationEnabled"
        />
        Offer alternative fabrics
      </label>
      <p className="text-sm text-muted-foreground">
        Set the cut including allowance and fixed costs for one piece. Customers
        see only the final price.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(["yards", "tailoring", "packaging", "profit"] as const).map(
          (k, i) => (
            <label className="grid gap-1" key={k}>
              {
                [
                  "Fabric per piece (yd)",
                  "Sewing (₦)",
                  "Packaging (₦)",
                  "Profit per piece (₦)",
                ][i]
              }
              <Input
                name={k}
                disabled={!active}
                required={active}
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
          ),
        )}
      </div>
      {active && (
        <div className="space-y-2 rounded-lg p-4 bg-emerald-950 text-white">
          {options.length ? (
            <>
              <label className="block text-sm">
                Preview a fabric price
                <select
                  className="block w-full rounded bg-white mt-2 text-zinc-900 p-2"
                  value={idx}
                  onChange={(e) => pick(Number(e.target.value))}
                >
                  {options.map((m, i) => (
                    <option value={i} key={m.name}>
                      {m.name} · {formatPrice(m.bundlePrice)} / {m.bundleYards}{" "}
                      yd
                    </option>
                  ))}
                </select>
              </label>
              <p className="text-sm" aria-live="polite">
                {total && s.yards ? (
                  <>
                    {cutCm(s.yards) / 100} m per piece · fabric{" "}
                    {formatPrice(
                      total -
                        (s.profit || 0) -
                        (s.packaging || 0) -
                        (s.tailoring || 0),
                    )}
                    <strong className="block text-lg">
                      Selling price {formatPrice(total)}
                    </strong>
                  </>
                ) : (
                  "Enter all four amounts. Enter 0 for a waived cost."
                )}
              </p>
            </>
          ) : (
            <a href="/admin/fabrics" className="underline text-sm">
              Set a bundle cost under Fabric inventory to preview a price.
            </a>
          )}
        </div>
      )}
    </fieldset>
  );
}
