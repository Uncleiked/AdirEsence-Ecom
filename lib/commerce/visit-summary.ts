import { bucketStart, type ReportPeriod } from "./report-period.ts";
import { channels, type Channel } from "./visitor.ts";
import type { dashboard, Visit } from "./insights.ts";

export type VisitRow = Visit & {
  measured?: boolean;
  previousDay?: string | null;
  signedIn?: boolean;
  guest?: boolean;
  channel?: Channel;
};

function counts() {
  return { unique: 0, signedIn: 0, guests: 0, unknown: 0, legacy: 0 };
}

type Counts = ReturnType<typeof counts>;

function countBrowser(totals: Counts, row: VisitRow, first: string) {
  if (!row.measured) {
    totals.legacy++;
    return false;
  }
  // A later visit has an earlier active date in this same interval.
  if (row.previousDay && row.previousDay >= first && row.previousDay < row.day)
    return false;
  totals.unique++;
  if (row.signedIn) totals.signedIn++;
  else if (row.guest) totals.guests++;
  else totals.unknown++;
  return true;
}

// Fold each database page immediately. No browser keys or individual visitor
// records are passed to client components, spreadsheets or AI tools.
export function visitSummary(range: ReportPeriod) {
  const current = counts(),
    previous = counts();
  const dates = new Map<string, Visit & Counts>();
  const buckets = new Map<string, Counts>();
  const sources = new Map<Channel, number>();
  let firstMeasured: string | null = null;
  function add(row: VisitRow) {
    if (row.day < range.previousStart || row.day > range.end) return;
    const day = dates.get(row.day) ?? {
      day: row.day,
      count: 0,
      clicks: 0,
      views: 0,
      ...counts(),
    };
    day.count = (day.count || 0) + 1;
    day.views += row.views || 0;
    day.clicks += row.clicks || 0;
    countBrowser(day, row, row.day);
    dates.set(row.day, day);
    if (row.day < range.start) {
      countBrowser(previous, row, range.previousStart);
      return;
    }
    if (row.measured && (!firstMeasured || row.day < firstMeasured))
      firstMeasured = row.day;
    if (countBrowser(current, row, range.start)) {
      const source =
        row.channel && channels.includes(row.channel)
          ? row.channel
          : "Direct or unknown";
      sources.set(source, (sources.get(source) || 0) + 1);
    }
    const key = bucketStart(row.day, range);
    const bucket = buckets.get(key) ?? counts();
    countBrowser(bucket, row, key);
    buckets.set(key, bucket);
  }
  function result(daily: ReturnType<typeof dashboard>["daily"]) {
    const rows = new Map<
      string,
      Counts & {
        day: string;
        end: string;
        total: number;
        sales: number;
        visitors: number;
        views: number;
        clicks: number;
        productClicks: number;
        adds: number;
      }
    >();
    // Daily rows arrive newest first. Label partial weeks and years accurately.
    for (const d of daily) {
      const day = bucketStart(d.day, range);
      const row = rows.get(day) ?? {
        day,
        end: d.day,
        total: 0,
        sales: 0,
        visitors: 0,
        views: 0,
        clicks: 0,
        productClicks: 0,
        adds: 0,
        ...(buckets.get(day) ?? counts()),
      };
      for (const field of [
        "total",
        "sales",
        "visitors",
        "views",
        "clicks",
        "productClicks",
        "adds",
      ] as const)
        row[field] += d[field];
      rows.set(day, row);
    }
    return {
      current,
      previous,
      firstMeasured,
      trend: [...rows.values()],
      daily: daily.map((d) => ({ ...d, ...(dates.get(d.day) ?? counts()) })),
      channels: [...sources]
        .map(([name, visitors]) => ({ name, visitors }))
        .sort((a, b) => b.visitors - a.visitors),
    };
  }
  return {
    add,
    get visits() {
      return [...dates.values()];
    },
    result,
  };
}
export type AudienceReport = ReturnType<
  ReturnType<typeof visitSummary>["result"]
>;
