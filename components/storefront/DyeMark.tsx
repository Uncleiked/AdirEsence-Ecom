import type { SVGProps } from "react";

/** A simple resist-dye rosette, drawn as a native vector rather than borrowed artwork. */
export function DyeMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" {...props}>
      {Array.from({ length: 10 }, (_, index) => (
        <path
          key={index}
          d="M49 40C36 32 34 12 49 3C64 14 61 31 51 40L50 48Z"
          fill="currentColor"
          transform={`rotate(${index * 36} 50 50)`}
        />
      ))}
      <circle cx="50" cy="50" r="6" fill="currentColor" />
    </svg>
  );
}
