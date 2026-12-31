import type { storeReport } from "@/lib/commerce/report";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import type { Profitability } from "@/lib/commerce/insights";

const money = (amount: number | null) =>
  amount == null ? "—" : formatPrice(amount);
const percent = (n: number | null) => (n == null ? "—" : n.toFixed(2) + "%");
// Keep the product name and both percentages together on narrow screens.
const tableStyle =
  "w-full text-right tabular-nums md:min-w-[670px] max-md:block max-md:[&_thead]:sr-only max-md:[&_tbody]:block max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-2 max-md:[&_tbody_tr]:gap-x-3 max-md:[&_tbody_tr]:gap-y-2 max-md:[&_tbody_tr]:pb-4 max-md:[&_tbody_th]:col-span-2 max-md:[&_tbody_th]:max-w-none max-md:[&_tbody_th]:pb-0";

function MetricCell({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td
      className={`min-w-0 break-words max-md:text-left md:pl-3 md:whitespace-nowrap ${className}`}
    >
      <span
        aria-hidden
        className="block text-xs text-muted-foreground md:hidden"
      >
        {label}
      </span>
      {children}
    </td>
  );
}

export function ProfitPanel({
  data,
  prior,
  plans,
}: {
  plans: Awaited<ReturnType<typeof storeReport>>["plans"];
  data: Profitability;
  prior: Profitability;
}) {
  const metrics = [
    ["Gross profit", money(data.profit), money(prior.profit)],
    ["Gross margin", percent(data.margin), percent(prior.margin)],
    ["Markup", percent(data.markup), percent(prior.markup)],
    [
      "Cost of pieces sold",
      money(data.costed ? data.cost : null),
      money(prior.costed ? prior.cost : null),
    ],
    [
      "Sales with known costs",
      money(data.coveredRevenue),
      money(prior.coveredRevenue),
    ],
    ["Delivery fees collected", money(data.shipping), money(prior.shipping)],
    ["Pieces per order", data.perOrder.toFixed(2), prior.perOrder.toFixed(2)],
    ["Repeat buyers", data.repeatBuyers, prior.repeatBuyers],
  ];
  return (
    <section className="rounded-2xl border p-4 sm:p-6 space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-xl">Profit &amp; basket size</h2>
        <Link
          className="underline underline-offset-4 text-sm"
          href="/admin/inventory"
        >
          Edit costs in Inventory
        </Link>
      </header>
      <div className="space-y-2">
        <p className="font-medium">
          {data.costed} of {data.units} pieces have a recorded cost
        </p>
        <div
          aria-hidden
          className="h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full bg-emerald-600"
            style={{
              width: (data.units ? (100 * data.costed) / data.units : 0) + "%",
            }}
          />
        </div>
        <p className="text-muted-foreground text-xs leading-relaxed">
          Gross profit uses product prices and costs recorded at checkout.
          Delivery, service fees and orders under review ({data.review}) are
          excluded.{" "}
          {data.missing > 0 && (
            <strong>
              {data.missing} pieces with missing costs are excluded from profit
              and percentages.
            </strong>
          )}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-5 lg:grid-cols-4">
        {metrics.map(([label, current, previous]) => (
          <div className="min-w-0" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-xl tracking-tight font-semibold tabular-nums break-words">
              {current}
            </dd>
            <dd className="text-muted-foreground text-xs break-words">
              Previous {previous}
            </dd>
          </div>
        ))}
      </dl>
      {plans.length > 0 && (
        <details className="border-t pt-4">
          <summary className="cursor-pointer font-medium">
            Current inventory margins ·{" "}
            {plans.filter((r) => r.profit == null).length} incomplete
          </summary>
          <p className="my-3 text-xs text-muted-foreground">
            These are current base prices for visible listings, independent of
            the dates above. Tailored estimates use the photographed roll and
            base cut. Check other sizes and colours in Inventory. A dash means
            the calculation is unavailable.
          </p>
          <div className="overflow-x-auto">
            <table className={tableStyle}>
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="text-left">Product</th>
                  <th>Cost</th>
                  <th>Price</th>
                  <th>Profit</th>
                  <th>Target</th>
                  <th>Margin</th>
                  <th>Markup</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((p) => (
                  <tr className="border-t" key={p.key + p.mode}>
                    <th
                      scope="row"
                      className="max-w-48 py-3 pr-2 text-left font-medium break-words"
                    >
                      <Link
                        className="underline underline-offset-4"
                        href={"/admin/inventory/" + encodeURIComponent(p.key)}
                      >
                        {p.name}
                      </Link>
                      <span className="block text-xs text-muted-foreground">
                        {p.mode}
                      </span>
                    </th>
                    <MetricCell label="Cost">{money(p.cost)}</MetricCell>
                    <MetricCell label="Price">{money(p.price)}</MetricCell>
                    <MetricCell label="Profit">{money(p.profit)}</MetricCell>
                    <MetricCell label="Target margin">
                      {percent(p.target)}
                    </MetricCell>
                    <MetricCell label="Margin">{percent(p.margin)}</MetricCell>
                    <MetricCell label="Markup">{percent(p.markup)}</MetricCell>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
      {!data.sales && (
        <p className="text-muted-foreground">
          Product and size breakdowns appear here after the first paid order in
          this period.
        </p>
      )}
      {([data.products, data.sizes] as const).map(
        (rows, i) =>
          rows.length > 0 && (
            <details key={i} open={i === 0} className="border-t pt-4">
              <summary className="font-medium cursor-pointer">
                {i ? "Sizes sold" : "Profit by product"}
              </summary>
              <div className="overflow-x-auto mt-3">
                <table className={tableStyle}>
                  <thead className="text-xs text-muted-foreground">
                    <tr>
                      <th className="text-left">{i ? "Size" : "Piece"}</th>
                      <th>Costed / sold</th>
                      <th>All sales</th>
                      <th>Cost</th>
                      <th>Profit</th>
                      <th>Margin</th>
                      <th>Markup</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr
                        className="border-t"
                        key={"id" in r ? String(r.id) : r.name}
                      >
                        <th
                          scope="row"
                          className="text-left py-3 pr-3 max-w-48 break-words font-medium"
                        >
                          {r.name}
                        </th>
                        <MetricCell label="Costed / sold">
                          {r.costed} / {r.units}
                        </MetricCell>
                        <MetricCell label="All sales">
                          {money(r.revenue)}
                        </MetricCell>
                        <MetricCell label="Cost">
                          {money(r.costed ? r.cost : null)}
                        </MetricCell>
                        <MetricCell label="Profit">
                          {money(r.profit)}
                        </MetricCell>
                        <MetricCell
                          label="Margin"
                          className={
                            r.profit != null && r.profit < 0
                              ? "text-red-600"
                              : ""
                          }
                        >
                          {percent(r.margin)}
                        </MetricCell>
                        <MetricCell label="Markup">
                          {percent(r.markup)}
                        </MetricCell>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ),
      )}
      <p className="text-xs text-muted-foreground">
        Margin divides gross profit by sales with known costs. Markup divides
        gross profit by those costs. Repeat buyers placed two or more orders in
        this period.
      </p>
    </section>
  );
}
