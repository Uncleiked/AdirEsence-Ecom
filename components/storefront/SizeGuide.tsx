"use client";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  getLengthLabel,
  getLengthType,
  type GarmentSizingMode,
} from "@/lib/sizing/garment-sizing";

export function SizeGuide({
  mode,
  notes,
}: {
  mode: GarmentSizingMode;
  notes?: string | null;
}) {
  const measured = mode !== "alpha" && mode !== "none";
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button type="button" className="sf-link text-sm">
          Size guide
        </button>
      </DialogTrigger>
      <DialogContent className="sf-modal max-h-[85svh] overflow-y-auto sm:max-w-xl">
        <DialogTitle>Find your fit</DialogTitle>
        <DialogDescription>
          {measured
            ? "Use a soft measuring tape. Enter your measurements in inches or centimetres on the product page."
            : "Choose your usual letter size and check this garment’s fit notes before ordering."}
        </DialogDescription>
        {notes && (
          <p className="sf-body whitespace-pre-line text-sm">{notes}</p>
        )}
        {measured ? (
          <table className="sf-standard-table">
            <thead>
              <tr>
                <th scope="col">Measurement</th>
                <th scope="col">How to measure</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Natural waist</th>
                <td>Around your natural waist, keeping the tape horizontal.</td>
              </tr>
              <tr>
                <th scope="row">Hip / seat</th>
                <td>Around the fullest part of your hips and seat.</td>
              </tr>
              <tr>
                <th scope="row">{getLengthLabel(getLengthType(mode))}</th>
                <td>
                  {mode === "trouser"
                    ? "From the crotch down the inside leg to the ankle."
                    : mode === "shorts"
                      ? "From the crotch down the inside seam to your desired shorts hem."
                      : "From your natural waist down to your desired skirt hem."}
                </td>
              </tr>
            </tbody>
          </table>
        ) : (
          <p className="sf-body text-sm">
            Letter sizes are selected for each piece. A universal measurement
            chart can be misleading, so contact us if you need this garment’s
            exact measurements before choosing.
          </p>
        )}
        <p className="sf-size-help">
          For bottom wear, the fit profile refers to the garment’s cut. Your
          measurements stay attached to your bag and order.
        </p>
        <Link href="/size-guide" className="sf-link mt-3 text-sm">
          Read the full size guide
        </Link>
        <Link href="/contact" className="sf-link text-sm">
          Ask us about sizing
        </Link>
      </DialogContent>
    </Dialog>
  );
}
