import Link from "next/link";
import { ArrowLeft, Download, ArrowUpRight } from "lucide-react";
import { storeReport } from "@/lib/commerce/report";
import { getAdminAccess } from "@/sanity/lib/auth";
import { windowDays } from "@/lib/commerce/insights";
import { formatPrice } from "@/lib/utils";
import { panel } from "@/components/admin/Operations";
import { Demand, Outlook, Trends } from "./Charts";
export const metadata = {
  title: "Store insights",
  robots: { index: false, follow: false },
};
export default async function Insights({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  if (!(await getAdminAccess()).authorized) return null;
  const days = windowDays((await searchParams).days);
  const { daily, totals, previous, pieces, stages, forecast } =
    await storeReport(days);
  const metrics = [
    ["orders", "Paid orders"],
    ["units", "Pieces sold"],
    ["average", "Average order"],
    ["buyers", "Buyers"],
    ["visitors", "Daily visitors summed"],
    ["views", "Page views"],
    ["clicks", "All clicks"],
    ["adds", "Bag additions"],
  ] as const;
  const most = pieces[0];
  const best = [...pieces].sort((a, b) => b.units - a.units)[0];
  const gap = pieces.find((p) => p.clicks > 0 && p.units === 0);
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 text-sm sm:px-8 sm:py-12">
      <Link
        href="/admin"
        className="inline-flex items-center gap-2 font-semibold hover:underline"
      >
        <ArrowLeft size={16} />
        Back to admin dashboard
      </Link>
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Store insights
          </h1>
          <p className="mt-1 text-muted-foreground">
            {daily.at(-1)?.day} – {daily[0].day} · Lagos time · Today is still
            in progress
          </p>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          <nav
            className="flex rounded-lg border p-1"
            aria-label="Reporting period"
          >
            {[7, 14, 30, 90].map((n) => (
              <Link
                key={n}
                className="px-3 py-2 rounded-md font-medium aria-[current=page]:bg-emerald-900 aria-[current=page]:text-white"
                href={"/insights?days=" + n}
                aria-label={"Last " + n + " days"}
                aria-current={n === days ? "page" : undefined}
              >
                {n}d
              </Link>
            ))}
          </nav>
          <a
            className="inline-flex items-center justify-center gap-2 rounded-lg border font-semibold px-4 py-3 hover:bg-muted"
            href={"/api/admin/export?report=insights&days=" + days}
            download
          >
            <Download size={16} />
            Download Excel
          </a>
        </div>
      </header>
      <section className="rounded-2xl bg-emerald-950 text-white p-5 sm:p-8">
        <div className="grid gap-6 sm:grid-cols-[2fr_1fr_1fr] sm:items-end">
          <div>
            <h2 className="text-emerald-100">Paid total including delivery</h2>
            <p className="break-words text-3xl font-semibold tracking-tight sm:text-4xl mt-2">
              {formatPrice(totals.paid)}
            </p>
            <p className="mt-2 text-emerald-100">
              {formatPrice(previous.paid)} in the preceding {days} days
            </p>
          </div>
          <div>
            <p className="text-emerald-100">Product sales</p>
            <p className="text-xl font-semibold">
              {formatPrice(totals.merchandise)}
            </p>
          </div>
          <div>
            <p className="text-emerald-100">Visitors today</p>
            <p className="text-xl font-semibold">
              {daily[0].visitors.toLocaleString()}
            </p>
          </div>
        </div>
        <Trends data={daily.slice().reverse()} />
      </section>
      <section>
        <h2 className="font-semibold text-lg mb-3">
          Compared with the previous {days} days
        </h2>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {metrics.map(([key, title]) => {
            const v = totals[key],
              was = previous[key];
            const value = (n: number) =>
              key === "average" ? formatPrice(n) : n.toLocaleString("en-NG");
            return (
              <div className="rounded-xl border p-3 sm:p-4 space-y-1" key={key}>
                <dt className="text-muted-foreground">{title}</dt>
                <dd className="font-semibold text-xl sm:text-2xl tracking-tight break-words tabular-nums">
                  {value(v)}
                </dd>
                <dd className="text-xs text-muted-foreground">
                  {was > 0 && (
                    <span
                      className={
                        v >= was
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-amber-700 dark:text-amber-300"
                      }
                    >
                      {v > was ? "+" : ""}
                      {Math.round((v / was - 1) * 100)}% ·{" "}
                    </span>
                  )}
                  Was {value(was)}
                </dd>
              </div>
            );
          })}
        </dl>
        <p className="text-xs leading-relaxed mt-3 text-muted-foreground">
          Each browser counts once per day. A returning browser can count on
          multiple days. All clicks include links, buttons and selectors.
          Traffic depends on browser preferences and only appears from the day
          tracking starts.
        </p>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={panel}>
          <h2 className="text-xl font-semibold">Demand signals</h2>
          {[
            [most, "Most clicked", most?.clicks, "clicks"],
            [best, "Most purchased", best?.units, "pieces"],
            [gap, "Clicks without sales", gap?.clicks, "clicks"],
          ].map(
            ([p, title, value, unit]) =>
              typeof p === "object" &&
              !!value && (
                <div key={String(title)} className="border-t pt-3">
                  <p className="text-muted-foreground text-xs">
                    {String(title)}
                  </p>
                  <div className="flex flex-wrap justify-between gap-2">
                    <Link
                      className="inline-flex items-center gap-1 font-medium hover:underline"
                      href={"/admin/inventory/" + encodeURIComponent(p.key)}
                    >
                      {p.name}
                      <ArrowUpRight size={14} />
                    </Link>
                    <b>
                      {String(value)} {String(unit)}
                    </b>
                  </div>
                </div>
              ),
          )}
          {!most?.clicks && !best?.units && (
            <p>
              Product link clicks and paid sales will appear here as they
              arrive.
            </p>
          )}
        </section>
        <Outlook key={days} days={days} forecast={forecast} />
      </div>
      <Demand pieces={pieces} />
      <section className={panel}>
        <h2 className="font-semibold text-xl">Fulfilment</h2>
        <p className="text-muted-foreground">
          Current stage of paid orders placed in this period
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {(["processing", "review", "shipped", "delivered"] as const).map(
            (key, i) => (
              <Link
                key={key}
                href={
                  "/admin/orders?status=" +
                  ["paid", "inventory_issue", "shipped", "delivered"][i]
                }
                className="border-l-2 border-emerald-600 pl-3 hover:underline"
              >
                {
                  [
                    "In preparation",
                    "Stock check",
                    "With courier",
                    "Delivered",
                  ][i]
                }
                <strong className="block text-xl">{stages[key]}</strong>
              </Link>
            ),
          )}
        </div>
      </section>
      <details className={panel}>
        <summary className="cursor-pointer font-semibold">
          Daily sales &amp; traffic
        </summary>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-right tabular-nums">
            <thead>
              <tr>
                <th className="text-left">Date</th>
                <th>Visitors</th>
                <th>Views</th>
                <th>Clicks</th>
                <th>Bag adds</th>
                <th>Orders</th>
                <th>Paid</th>
              </tr>
            </thead>
            <tbody>
              {daily.map((d) => (
                <tr className="border-t" key={d.day}>
                  <th className="py-2 text-left font-medium">{d.day}</th>
                  <td>{d.visitors}</td>
                  <td>{d.views}</td>
                  <td>{d.clicks}</td>
                  <td>{d.adds}</td>
                  <td>{d.sales}</td>
                  <td>{formatPrice(d.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </main>
  );
}
