import { ALPHA_SIZES, type AlphaSize } from "../sizing/garment-sizing.ts";
import {
  describeFabric,
  materialAllowed,
  matchesOriginal,
  metresToCentimetres,
  originalCapacity,
  readyPrice,
  type FabricMaterial,
  type FabricSelection,
  type PurchaseProduct,
} from "./fabrics.ts";

type BagItem = {
  productId: string;
  alphaSize?: string;
  quantity: number;
  customization?: FabricSelection;
};
export type Choice = { patternId: string; colourId: string | null };
export type Option = {
  size?: AlphaSize;
  kind: "ready" | "tailored" | "unavailable";
  price: number;
  remaining: number;
  selection?: FabricSelection;
};
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function photoName(p: PurchaseProduct) {
  const name = p.material?.trim();
  return (
    p.previewPatternName ||
    (name && !["metal", "wood", "glass", "fabric"].includes(name.toLowerCase())
      ? title(name.replaceAll("-", " "))
      : "Adire")
  );
}

// Listing queries omit the rolls. Send shoppers to the live picker when only
// made-to-order options might be available, without promising a stock balance.
export function listingOffer(p: PurchaseProduct) {
  const price = originalCapacity(p) > 0 ? p.price : null;
  const hasCuts = !!(p.customizationEnabled && p.fabricRequiredMeters);
  return { price, hasCuts, variable: !!(hasCuts && p.originalMaterialId) };
}

// One source of availability for the price, colours, size buttons and purchase action.
// A finished piece and the raw cloth for its replacement are separate stock pools.
export function purchaseOptions(
  p: PurchaseProduct,
  materials: FabricMaterial[],
  bag: BagItem[],
  sized: boolean,
  confirmed: boolean,
  choice?: Choice,
  size?: AlphaSize,
) {
  materials = materials.filter((m) => materialAllowed(p, m));
  const originalId = p.previewPatternId || "";
  const match = materials.find((m) => matchesOriginal(p, m));
  const patternName =
    p.previewPatternName ||
    materials.find((m) => m.pattern?._id === originalId)?.pattern?.name ||
    photoName(p);
  const selectedPattern = choice?.patternId ?? originalId;
  const selectedColour = choice ? choice.colourId : "";
  const sizes: readonly (AlphaSize | undefined)[] = sized
    ? ALPHA_SIZES
    : [undefined];
  const used = new Map<string, number>();
  for (const l of bag)
    if (l.customization) {
      const f = l.customization;
      used.set(
        f.materialId,
        (used.get(f.materialId) || 0) + l.quantity * f.fabricUsageCm,
      );
    }
  function variant(
    original: boolean,
    m: FabricMaterial | undefined,
    s?: AlphaSize,
  ): Option {
    const empty: Option = {
      size: s,
      kind: "unavailable",
      remaining: 0,
      price: 0,
    };
    const ready = original ? originalCapacity(p, s) : 0;
    if (ready > 0) {
      const price = readyPrice(
        p,
        m?.customPrice,
        s ? m?.cuts?.[s]?.price : undefined,
      );
      if (!price) return empty;
      const inBag = bag
        .filter(
          (l) =>
            l.productId === p._id &&
            !l.customization &&
            (!p.sizeStock || l.alphaSize === s),
        )
        .reduce((n, l) => n + l.quantity, 0);
      return {
        size: s,
        kind: p.customOnly ? "tailored" : "ready",
        price,
        remaining: Math.max(0, ready - inBag),
      };
    }
    if (
      !confirmed ||
      !m?.enabled ||
      !m.pattern?.enabled ||
      !p.customizationEnabled ||
      p.catalogVisible === false
    )
      return empty;
    const cut = s
      ? m.cuts?.[s]
      : {
          price: m.customPrice,
          usageCm: metresToCentimetres(p.fabricRequiredMeters),
        };
    if (!cut?.price || !cut.usageCm) return empty;
    const cm = cut.usageCm;
    const stock = metresToCentimetres(m.stockMeters) ?? 0;
    if (stock < cm) return empty;
    const remaining = Math.max(
      0,
      Math.floor((stock - (used.get(m._id) ?? 0)) / cm),
    );
    return {
      size: s,
      kind: "tailored",
      price: cut.price,
      remaining,
      selection: describeFabric(m, { ...p, fabricRequiredMeters: cm / 100 }),
    };
  }
  function colour(original: boolean, m?: FabricMaterial) {
    const options = sizes.map((s) => variant(original, m, s));
    const available = options.filter((o) => o.kind !== "unavailable");
    const current = options.find((o) => o.size === size);
    return {
      id: original ? "" : m!._id,
      materialId: m?._id ?? p.originalMaterialId,
      name: m?.colorName || title(p.color || "Original"),
      hex: m?.colorHex || p.originalColorHex,
      original,
      options,
      current,
      available,
    };
  }
  type Colour = ReturnType<typeof colour>;
  const groups = new Map<
    string,
    { id: string; name: string; colours: Colour[] }
  >();
  groups.set(originalId, {
    id: originalId,
    name: patternName,
    colours: [colour(true, match)],
  });
  if (p.customizationEnabled)
    for (const m of materials) {
      if (!m.enabled || !m.pattern?.enabled || matchesOriginal(p, m)) continue;
      const id = m.pattern._id;
      const group = groups.get(id) ?? {
        id,
        name: m.pattern.name,
        colours: [] as Colour[],
      };
      group.colours.push(colour(false, m));
      groups.set(id, group);
    }
  const patterns = [...groups.values()].map((g) => ({
    ...g,
    available: g.colours.some((c) => c.available.length > 0),
  }));
  const group = patterns.find((g) => g.id === selectedPattern);
  const selected = group?.colours.find((c) => c.id === selectedColour);
  const current = selected?.current;
  const prices = selected?.available.map((o) => o.price) ?? [];
  return {
    patterns,
    originalId,
    patternName,
    selectedPattern,
    group,
    selected,
    current,
    options: selected?.options ?? [],
    low: prices.length ? Math.min(...prices) : 0,
    high: prices.length ? Math.max(...prices) : 0,
  };
}
