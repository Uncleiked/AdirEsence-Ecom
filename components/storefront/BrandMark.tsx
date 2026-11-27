import type { SVGProps } from "react";

/** An original A built from two folded strips and a resist-dye stitch. */
export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" {...props}>
      <path d="M5 55 25 9l9-3-9 23-9 26Z" fill="currentColor" />
      <path d="m35 6 24 49H46L30 21Z" fill="currentColor" />
      <path d="m22 37 18-3 4 9-26 4Z" fill="var(--brand-orange, #f2723f)" />
      <path
        d="m29 8-3 7m-3 8-3 7m-3 8-3 7"
        stroke="var(--sf-paper, #fafbf8)"
        strokeWidth="1.5"
      />
      <path
        d="m40 18 4 8m4 8 4 8"
        stroke="var(--sf-paper, #fafbf8)"
        strokeWidth="1.5"
      />
    </svg>
  );
}
