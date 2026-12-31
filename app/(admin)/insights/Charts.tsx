"use client";
import { useState, useTransition } from "react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { predictTrends } from "@/lib/actions/forecast";
import { panel, primary, field } from "@/components/admin/Operations";
import { formatPrice } from "@/lib/utils";
import type { dashboard } from "@/lib/commerce/insights";
import type { AudienceReport } from "@/lib/commerce/visit-summary";
import type { ReportPeriod } from "@/lib/commerce/report-period";
type Report = ReturnType<typeof dashboard>;
const trendFields = {
  unique: "Distinct visitors",
  signedIn: "Signed in",
  guests: "Guests",
  total: "Sales incl. delivery",
  sales: "Orders",
  visitors: "Daily visits summed",
  productClicks: "Product clicks",
  adds: "Bag adds",
};
export function Trends({
  data,
  unit,
}: {
  data: AudienceReport["trend"];
  unit: ReportPeriod["unit"];
}) {
  const [key, select] = useState<keyof typeof trendFields>("unique");
  return (
    <div className="mt-6">
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-white/20 pt-4">
        {(Object.keys(trendFields) as (keyof typeof trendFields)[]).map((k) => (
          <button
            key={k}
            onClick={() => select(k)}
            aria-pressed={key === k}
            className="text-emerald-100 py-2 text-xs font-medium aria-pressed:text-white aria-pressed:border-b-2 border-orange-400"
          >
            {trendFields[k]}
          </button>
        ))}
      </div>
      <div
        className="h-56 mt-5 min-w-0"
        aria-label={trendFields[key] + " by " + unit}
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart
            data={data}
            margin={{ right: 12, top: 10, bottom: 0, left: 0 }}
          >
            <defs>
              <linearGradient id="ae-trend" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#a7f3d0" stopOpacity={0.42} />
                <stop offset="100%" stopColor="#a7f3d0" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#ffffff24" />
            <XAxis
              dataKey="day"
              minTickGap={24}
              tickFormatter={(v) =>
                unit === "year"
                  ? String(v).slice(0, 4)
                  : unit === "month"
                    ? String(v).slice(0, 7)
                    : String(v).slice(5)
              }
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#d1fae5", fontSize: 11 }}
            />
            <YAxis
              width={49}
              tickFormatter={(v) =>
                (key === "total" ? "₦" : "") +
                Intl.NumberFormat("en", { notation: "compact" }).format(v)
              }
              allowDecimals={false}
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#d1fae5", fontSize: 11 }}
            />
            <Tooltip
              labelFormatter={(label) => {
                const point = data.find((row) => row.day === String(label));
                return point && point.day !== point.end
                  ? point.day + " – " + point.end
                  : String(label);
              }}
              contentStyle={{
                borderRadius: 12,
                color: "#022c22",
                background: "#fff",
              }}
              itemStyle={{ color: "#065f46" }}
              formatter={(v) =>
                key === "total"
                  ? formatPrice(Number(v))
                  : Number(v).toLocaleString()
              }
            />
            <Area
              type="linear"
              name={trendFields[key]}
              dataKey={key}
              stroke="#a7f3d0"
              dot={data.length === 1 ? { r: 5, fill: "#a7f3d0" } : false}
              strokeWidth={2.5}
              fill="url(#ae-trend)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
export function Outlook({
  days,
  forecast,
}: {
  days: string;
  forecast: Report["forecast"];
}) {
  const [busy, start] = useTransition();
  const [result, show] = useState("");
  return (
    <section className={panel}>
      <h2 className="text-xl font-semibold flex gap-2 items-center">
        <Sparkles size={19} />
        Next seven days
      </h2>
      {forecast ? (
        <>
          <p className="text-xl font-semibold">
            About {forecast.orders} orders · {formatPrice(forecast.paid)}
          </p>
          <p className="text-muted-foreground">
            Estimate based on the last two complete weeks, giving twice the
            weight to the latest week.
          </p>
        </>
      ) : (
        <p>
          To forecast sales, we need at least three paid orders in each of the
          last two full weeks and sales on five different days.
        </p>
      )}
      <p className="whitespace-pre-line leading-relaxed" role="status">
        {result}
      </p>
      <button
        className={primary}
        disabled={busy}
        onClick={() =>
          start(async () => {
            try {
              const r = await predictTrends(days);
              show(r.text || r.error || "Try again later.");
            } catch {
              show("Couldn’t load this report. Please try again.");
            }
          })
        }
      >
        {busy
          ? "Analysing trends…"
          : result
            ? "Refresh AI analysis"
            : "Analyse demand with AI"}
      </button>
      <p className="text-xs text-muted-foreground">
        Groq uses aggregate store and product metrics. Treat predictions as
        estimates.
      </p>
    </section>
  );
}
const sorts = {
  clicks: "Most clicked",
  views: "Most viewed",
  adds: "Added to bag",
  units: "Units sold",
  gross: "Product revenue",
};
export function Demand({ pieces }: { pieces: Report["pieces"] }) {
  const [sort, setSort] = useState<keyof typeof sorts>("clicks");
  const rows = [...pieces].sort((a, b) => b[sort] - a[sort]);
  const max = rows[0]?.[sort] || 1;
  return (
    <section className={panel}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-xl font-semibold">Product interest & sales</h2>
        <select
          aria-label="Rank pieces by"
          className={field + " sm:max-w-52"}
          value={sort}
          onChange={(e) => setSort(e.target.value as keyof typeof sorts)}
        >
          {Object.entries(sorts).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <p className="text-muted-foreground">
        Clicks open a product link. Views include direct visits. Bag additions
        count actions, and paid units count pieces. These are separate totals.
      </p>
      {rows.length === 0 ? (
        <p>No recorded product activity in this period.</p>
      ) : (
        <>
          <ul className="max-h-[32rem] overflow-y-auto divide-y md:hidden">
            {rows.map((p) => (
              <li key={p.key} className="py-3 space-y-2">
                <Link
                  className="font-semibold hover:underline"
                  href={"/admin/inventory/" + encodeURIComponent(p.key)}
                >
                  {p.name}
                </Link>
                <div className="h-1 rounded bg-muted">
                  <div
                    className="h-full rounded bg-emerald-600"
                    style={{ width: (100 * p[sort]) / max + "%" }}
                  />
                </div>
                <dl className="grid grid-cols-3 text-xs gap-2">
                  {[
                    ["Clicks", p.clicks],
                    ["Views", p.views],
                    ["Bag adds", p.adds],
                    ["Buyers", p.buyers],
                    ["Units", p.units],
                    ["Sales", formatPrice(p.gross)],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-semibold break-words">{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="text-xs text-muted-foreground">
                  Previous · {p.priorClicks} clicks · {p.priorUnits} sold
                </p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block max-h-[32rem] overflow-auto">
            <table className="w-full min-w-[690px] text-right tabular-nums">
              <thead className="sticky top-0 z-10 bg-background">
                <tr>
                  {[
                    "Piece",
                    "Clicks",
                    "Views",
                    "Bag adds",
                    "Buyers",
                    "Units",
                    "Sales",
                  ].map((s) => (
                    <th key={s} className="py-2 pr-2 first:text-left">
                      {s}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr className="border-t" key={p.key}>
                    <th className="py-3 pr-3 text-left w-[35%] font-medium">
                      <Link
                        className="hover:underline"
                        href={"/admin/inventory/" + encodeURIComponent(p.key)}
                      >
                        {p.name}
                      </Link>
                      <div className="h-1 my-1 bg-muted rounded">
                        <div
                          className="rounded h-full bg-emerald-600"
                          style={{ width: (100 * p[sort]) / max + "%" }}
                        />
                      </div>
                      <span className="font-normal text-xs text-muted-foreground">
                        Previous · {p.priorClicks} clicks · {p.priorUnits} sold
                      </span>
                    </th>
                    {[
                      p.clicks,
                      p.views,
                      p.adds,
                      p.buyers,
                      p.units,
                      formatPrice(p.gross),
                    ].map((v, i) => (
                      <td className="py-2 pr-2" key={i}>
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
