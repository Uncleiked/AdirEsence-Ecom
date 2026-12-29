import { cn } from "@/lib/utils";
export function FabricSelectionDetails({
  selection,
  className,
}: {
  selection: unknown;
  className?: string;
}) {
  if (!selection || typeof selection !== "object") return null;
  const fabric = selection as {
    fabricUsageYards?: unknown;
    patternName?: unknown;
    colorName?: unknown;
    colorHex?: unknown;
  };
  if (
    typeof fabric.patternName !== "string" ||
    typeof fabric.colorName !== "string"
  )
    return null;
  const hex =
    typeof fabric.colorHex === "string" &&
    /^#[a-f0-9]{6}$/i.test(fabric.colorHex)
      ? fabric.colorHex
      : undefined;
  return (
    <div className={cn("sf-order-fabric", className)}>
      <span
        className="sf-order-fabric-dot"
        style={{ backgroundColor: hex }}
        aria-hidden="true"
      />
      <span>
        {fabric.patternName} · {fabric.colorName}
        {typeof fabric.fabricUsageYards === "number" &&
          " · " + fabric.fabricUsageYards + " yd each"}
      </span>
    </div>
  );
}
