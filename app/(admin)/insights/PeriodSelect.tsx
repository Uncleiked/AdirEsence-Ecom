"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronDown, LoaderCircle } from "lucide-react";
import { reportOptions } from "@/lib/commerce/report-period";

const groups = [
  ["Recent days", reportOptions.slice(0, 5)],
  ["Months", reportOptions.slice(5, 9)],
  ...[1, 6, 11, 16].map(
    (start) =>
      [
        start + "–" + (start + 4) + " years",
        reportOptions.filter(
          (o) =>
            o.value.endsWith("m") &&
            parseInt(o.value) >= 12 * start &&
            parseInt(o.value) < 12 * (start + 5),
        ),
      ] as const,
  ),
] as const;

export function PeriodSelect({ value }: { value: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label
      className="relative inline-flex min-h-12 items-center gap-2 rounded-lg border bg-background font-semibold focus-within:ring-2 focus-within:ring-emerald-600"
      aria-busy={pending}
    >
      <span className="sr-only">Reporting period</span>
      {pending ? (
        <LoaderCircle
          aria-hidden
          size={17}
          className="pointer-events-none absolute left-3 animate-spin"
        />
      ) : (
        <CalendarDays
          aria-hidden
          size={17}
          className="pointer-events-none absolute left-3"
        />
      )}
      <select
        className="min-h-12 w-full cursor-pointer appearance-none rounded-lg bg-transparent py-2 pl-10 pr-10 outline-none disabled:opacity-60"
        value={value}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          start(() => router.push("/insights?days=" + next, { scroll: false }));
        }}
      >
        {groups.map(([name, opts]) => (
          <optgroup key={name} label={name}>
            {opts.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        size={16}
        className="pointer-events-none absolute right-3"
      />
      <span role="status" className="sr-only">
        {pending ? "Updating report…" : ""}
      </span>
    </label>
  );
}
