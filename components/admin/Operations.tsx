import type { ReactNode } from "react";
export const panel = "rounded-xl border bg-background p-4 sm:p-6 space-y-4";
export const field =
  "block w-full min-w-0 rounded-md border bg-background px-3 py-2 text-sm font-normal";
export const primary =
  "inline-flex items-center justify-center rounded-md bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-900 disabled:opacity-60";
export function Ops({
  title,
  copy,
  children,
}: {
  title: string;
  copy: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl space-y-6 text-sm leading-relaxed">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 max-w-2xl text-muted-foreground">{copy}</p>
      </header>
      {children}
    </div>
  );
}
export function Revision({ row }: { row: { _id: string; _rev: string } }) {
  return (
    <>
      <input type="hidden" name="id" value={row._id} />
      <input type="hidden" name="rev" value={row._rev} />
    </>
  );
}
