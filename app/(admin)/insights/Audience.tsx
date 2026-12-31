import type { AudienceReport } from "@/lib/commerce/visit-summary";
import type { ReportPeriod } from "@/lib/commerce/report-period";

const count = (n: number) => n.toLocaleString("en-NG");
export function Audience({
  audience,
  range,
}: {
  audience: AudienceReport;
  range: ReportPeriod;
}) {
  const { current, previous, channels, firstMeasured } = audience;
  const parts = [
    ["Signed in", current.signedIn, "bg-emerald-700 dark:bg-emerald-400"],
    ["Guest", current.guests, "bg-orange-500"],
    ["Sign-in unknown", current.unknown, "bg-slate-400"],
  ] as const;
  return (
    <section
      className="grid gap-7 border-y py-6 md:grid-cols-2 md:gap-12"
      aria-labelledby="audience-heading"
    >
      <div>
        <h2 className="text-xl font-semibold" id="audience-heading">
          Store visitors
        </h2>
        <div className="mt-3 flex flex-wrap items-baseline gap-3">
          <strong className="text-4xl tracking-tight tabular-nums">
            {count(current.unique)}
          </strong>
          <span className="text-muted-foreground">
            distinct browsers · {count(previous.unique)} in the previous period
          </span>
        </div>
        <div
          aria-hidden
          className="my-5 flex h-2.5 overflow-hidden rounded-full bg-muted"
        >
          {parts.map(([name, n, color]) => (
            <div
              key={name}
              className={color}
              style={{ width: (100 * n) / Math.max(1, current.unique) + "%" }}
            />
          ))}
        </div>
        <dl className="flex flex-wrap justify-between gap-4">
          {parts.map(([name, n, color]) => (
            <div key={name}>
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={"size-2 rounded-full " + color} />
                {name}
              </dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums">
                {count(n)}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Each browser counts once in this range. Sign-in status comes from its
          first active day. One shopper using two devices can count twice.
        </p>
        {(current.legacy > 0 ||
          previous.legacy > 0 ||
          !firstMeasured ||
          firstMeasured > range.start) && (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {firstMeasured
              ? "First measured visit in this range on " + firstMeasured + "."
              : "No visits with cross-day counts in this period."}{" "}
            {current.legacy > 0 &&
              count(current.legacy) +
                (current.legacy === 1
                  ? " older daily visit is"
                  : " older daily visits are") +
                " included in daily totals only. "}
            Comparisons may have partial coverage.
          </p>
        )}
      </div>
      <div>
        <h2 className="text-xl font-semibold">How visitors found you</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          First recorded source per browser. Apps and private browsing can hide
          the source.
        </p>
        {channels.length ? (
          <ul className="mt-4 space-y-3">
            {channels.map(({ name, visitors }) => (
              <li
                key={name}
                className="grid grid-cols-[minmax(7.8rem,1fr)_2fr_auto] items-center gap-3"
              >
                <span>{name}</span>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-emerald-700 dark:bg-emerald-400"
                    style={{ width: (100 * visitors) / current.unique + "%" }}
                  />
                </div>
                <span className="font-medium tabular-nums">
                  {count(visitors)}{" "}
                  <span className="ml-1 text-xs text-muted-foreground">
                    {Math.round((100 * visitors) / current.unique)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 text-muted-foreground">
            Sources will appear after visitors open the storefront.
          </p>
        )}
      </div>
    </section>
  );
}
