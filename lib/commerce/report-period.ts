const DAY = 86_400_000;

export function lagosDay(when: number) {
  return new Date(when + 3600000).toISOString().slice(0, 10);
}

function monthLabel(months: number) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [
    y ? y + (y === 1 ? " year" : " years") : "",
    m ? m + (m === 1 ? " month" : " months") : "",
  ]
    .filter(Boolean)
    .join(" ");
}

export const reportOptions = [
  { value: "1", label: "Today" },
  { value: "7", label: "Last 7 days" },
  { value: "14", label: "Last 14 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  ...[1, ...Array.from({ length: 80 }, (_, i) => (i + 1) * 3)].map(
    (months) => ({
      value: months + "m",
      label: "Last " + monthLabel(months),
    }),
  ),
];

export function periodKey(input: unknown) {
  const key =
    typeof input === "string" || typeof input === "number" ? String(input) : "";
  return reportOptions.some(({ value }) => value === key) ? key : "14";
}

// Lagos dates represented as UTC midnights for calendar arithmetic only.
// The range ends just before tomorrow. Clamp the start to a valid day.
export function windowDays(input: unknown, now = Date.now()) {
  const key = periodKey(input);
  if (!key.endsWith("m")) return Number(key);
  const end = new Date(Date.parse(lagosDay(now)) + DAY);
  const year = end.getUTCFullYear(),
    month = end.getUTCMonth() - Number(key.slice(0, -1));
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const first = Date.UTC(year, month, Math.min(lastDay, end.getUTCDate()));
  return (end.getTime() - first) / DAY;
}

export function reportPeriod(input: unknown, now = Date.now()) {
  const key = periodKey(input);
  const days = windowDays(key, now);
  const unit =
    days <= 93 ? "day" : days <= 366 ? "week" : days <= 1827 ? "month" : "year";
  return {
    key,
    days,
    unit,
    label: reportOptions.find((o) => o.value === key)!.label,
    start: lagosDay(now - (days - 1) * DAY),
    end: lagosDay(now),
    previousStart: lagosDay(now - (days * 2 - 1) * DAY),
  } as const;
}
export type ReportPeriod = ReturnType<typeof reportPeriod>;

// Calendar weeks start on Monday. The first and last buckets can be partial.
export function bucketStart(day: string, range: ReportPeriod) {
  let first = day;
  if (range.unit === "week") {
    const date = new Date(day);
    first = new Date(date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY)
      .toISOString()
      .slice(0, 10);
  } else if (range.unit === "month") first = day.slice(0, 7) + "-01";
  else if (range.unit === "year") first = day.slice(0, 4) + "-01-01";
  return first < range.start ? range.start : first;
}
