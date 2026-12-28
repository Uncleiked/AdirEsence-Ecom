"use client";
import { useState, useTransition } from "react";
import {
  defaults,
  distanceFare,
  rateSchema,
  type Rates,
  states,
  countries,
} from "@/lib/commerce/delivery";
import { updateRates } from "@/lib/actions/operations";
import { field, panel, primary } from "@/components/admin/Operations";
export function RateEditor({ rev, config }: { rev: string; config: Rates }) {
  const [data, set] = useState(config);
  const [preview, choose] = useState(
    Math.max(
      0,
      config.areas.findIndex((a) => a.area === "Lekki"),
    ),
  );
  const example = data.areas[preview] || data.areas[0];
  const [status, report] = useState("");
  const [busy, start] = useTransition();
  const options = [
    { code: "NG", name: "Rest of Nigeria" },
    { code: "Africa", name: "Other African countries" },
    ...states
      .filter((s) => s !== "Lagos")
      .map((s) => ({ code: s, name: s + " · NG" })),
    ...countries.filter((c) => c.code !== "NG"),
  ];
  function update(p: Partial<Rates>) {
    set({ ...data, ...p });
    report("");
  }
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (
          !rateSchema.safeParse(data).success ||
          new Set(data.areas.map((a) => a.area.trim().toLowerCase())).size !==
            data.areas.length ||
          new Set(data.rates.map((r) => r.zone)).size !== data.rates.length
        ) {
          report("Check for duplicate zones, rates and delivery windows.");
          return;
        }
        const fd = new FormData();
        fd.set("rev", rev);
        fd.set("config", JSON.stringify(data));
        start(async () => {
          try {
            await updateRates(fd);
            report("Delivery rates saved.");
          } catch {
            report("Could not save. Reload to check the latest rates.");
          }
        });
      }}
    >
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Lagos dispatch</h2>
          <button
            className="underline text-sm"
            type="button"
            onClick={() => {
              update({
                base: defaults.base,
                perKm: defaults.perKm,
                minimum: defaults.minimum,
              });
              report(
                "Suggested amounts loaded. Review the preview and save to apply.",
              );
            }}
          >
            Load suggested amounts
          </button>
        </div>
        <label className="block">
          Collection point
          <input
            className={field}
            required
            value={data.origin}
            onChange={(e) => update({ origin: e.target.value })}
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          {(["base", "perKm", "minimum"] as const).map((k, i) => (
            <label key={k}>
              {
                ["Dispatch fee (₦)", "Each started km (₦)", "Minimum fare (₦)"][
                  i
                ]
              }
              <input
                className={field}
                required
                type="number"
                min="0"
                value={data[k]}
                onChange={(e) => update({ [k]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
        <section className="rounded-xl bg-emerald-950 p-5 text-emerald-50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold">Fare preview</h3>
            {example && (
              <select
                aria-label="Preview destination"
                className="max-w-full rounded-lg px-3 py-2 text-sm bg-white text-black"
                value={data.areas.indexOf(example)}
                onChange={(e) => choose(Number(e.target.value))}
              >
                {data.areas.map((a, i) => (
                  <option key={i} value={i}>
                    {a.area} · {a.km} km
                  </option>
                ))}
              </select>
            )}
          </div>
          {example && (
            <p className="text-xl font-semibold tabular-nums">
              {distanceFare(data, example.km).calculation}
            </p>
          )}
          <p className="text-sm leading-relaxed text-emerald-100">
            A driving route takes priority when available. Otherwise we use your
            area estimate. There’s no cap. If neither is available the customer
            needs a confirmed rate before payment.
          </p>
        </section>
        <details>
          <summary className="cursor-pointer font-semibold">
            Neighbourhood distance estimates ({data.areas.length})
          </summary>
          <p className="py-2 text-muted-foreground">
            Used if no driving route is available. Review distances when
            changing the collection point.
          </p>
          {data.areas.map((a, i) => (
            <div
              key={i}
              className="mb-2 grid grid-cols-[minmax(0,1fr)_4rem_auto] items-end gap-2 border-b pb-3"
            >
              <label className="min-w-0">
                Area
                <input
                  required
                  className={field}
                  value={a.area}
                  onChange={(e) =>
                    update({
                      areas: data.areas.map((r, j) =>
                        j === i ? { ...r, area: e.target.value } : r,
                      ),
                    })
                  }
                />
              </label>
              <label>
                km
                <input
                  className={field}
                  type="number"
                  required
                  min="0.1"
                  max="250"
                  step="0.1"
                  value={a.km}
                  onChange={(e) =>
                    update({
                      areas: data.areas.map((r, j) =>
                        j === i ? { ...r, km: Number(e.target.value) } : r,
                      ),
                    })
                  }
                />
              </label>
              <button
                type="button"
                className="py-2 underline"
                onClick={() =>
                  update({ areas: data.areas.filter((_, j) => j !== i) })
                }
              >
                Remove
              </button>
              <span className="col-span-full text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {distanceFare(data, a.km).calculation}
              </span>
            </div>
          ))}
          <button
            type="button"
            className="py-2 font-semibold underline"
            onClick={() =>
              update({ areas: [...data.areas, { area: "", km: 0 }] })
            }
          >
            Add area
          </button>
        </details>
      </div>
      <div className={panel}>
        <h2 className="text-lg font-semibold">Delivery windows</h2>
        <p>
          Ready pieces use calendar days. Tailoring uses working days (Monday to
          Friday). Mixed orders ship together. For busy weeks set 7–10 or up to
          14. Courier transit is added after preparation.
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {(["readyDays", "customMin", "customMax"] as const).map((k, i) => (
            <label key={k}>
              {["In stock", "Tailored · earliest", "Tailored · latest"][i]}
              <input
                type="number"
                className={field}
                min={1}
                max={90}
                required
                value={data[k]}
                onChange={(e) => update({ [k]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
      </div>
      <div className={panel}>
        <h2 className="text-lg font-semibold">Outside Lagos</h2>
        <p>
          Extra transit days are added to the normal estimate. Removing a
          default blocks payment for unmatched addresses.
        </p>
        {data.rates.map((r, i) => {
          const change = (p: Partial<typeof r>) =>
            update({
              rates: data.rates.map((v, j) => (i === j ? { ...v, ...p } : v)),
            });
          return (
            <div
              key={i}
              className="grid grid-cols-2 items-end gap-2 border-t pt-3 sm:grid-cols-[2fr_1fr_1fr_auto]"
            >
              <label className="col-span-2 min-w-0 sm:col-span-1">
                Destination
                <select
                  className={field}
                  required
                  value={r.zone}
                  onChange={(e) => change({ zone: e.target.value })}
                >
                  <option value="">Select destination</option>
                  {options.map((o) => (
                    <option key={o.code} value={o.code}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Fee
                <input
                  className={field}
                  type="number"
                  required
                  min="0"
                  value={r.fee}
                  onChange={(e) => change({ fee: Number(e.target.value) })}
                />
              </label>
              <label>
                Extra days
                <input
                  className={field}
                  type="number"
                  required
                  min="0"
                  max="90"
                  value={r.days}
                  onChange={(e) => change({ days: Number(e.target.value) })}
                />
              </label>
              <button
                type="button"
                className="py-2 text-left underline"
                onClick={() =>
                  update({ rates: data.rates.filter((_, j) => j !== i) })
                }
              >
                Remove
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() =>
            update({ rates: [...data.rates, { zone: "", fee: 0, days: 0 }] })
          }
        >
          Add a rate
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className={primary}>
          {busy ? "Saving…" : "Save delivery rates"}
        </button>
        <p role="status">{status}</p>
      </div>
    </form>
  );
}
