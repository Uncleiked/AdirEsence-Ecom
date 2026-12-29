import { cutUnits, stockUnits } from "../commerce/yardage.ts";
import { garmentPolicy, fixedDesign } from "../commerce/garment-policy.ts";
import { suggestedPattern } from "../commerce/garment-defaults.ts";
import { isTailored } from "../commerce/stock.ts";
import { ALPHA_SIZES, type AlphaSize } from "../sizing/garment-sizing.ts";
import {
  describeFabric,
  listedSizes,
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
export function shirtLabel(
  p: Pick<PurchaseProduct, "color" | "shirtOriginalId">,
) {
  const name = p.color?.trim();
  if (!name || (!p.shirtOriginalId && fixedDesign({ color: name })))
    return "Original";
  return title(name);
}
export function photoName(p: PurchaseProduct) {
  if (garmentPolicy(p.category).shirt) return p.material || "Cotton";
  return p.previewPatternName || suggestedPattern(p.name);
}

// Pages with priced inventory supply an offer. Other listings defer exact
// availability to the picker rather than treating raw fabric as finished stock.
export function listingOffer(
  p: PurchaseProduct & {
    offer?: { price: number | null; variable: boolean; hasCuts: boolean };
  },
) {
  if (p.offer) return p.offer;
  const price = originalCapacity(p) > 0 ? p.price : null;
  const policy = garmentPolicy(p.category);
  const hasCuts = !!(
    !policy.top &&
    p.previewPatternId &&
    p.customizationEnabled &&
    p.fabricRequiredMeters
  );
  return {
    price,
    hasCuts,
    variable: !!(!policy.accessory && hasCuts && p.originalMaterialId),
  };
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
  const policy = garmentPolicy(p.category);
  materials = materials.filter((m) => materialAllowed(p, m));
  const originalId = p.previewPatternId || "";
  const match = materials.find((m) => matchesOriginal(p, m));
  const patternName =
    p.previewPatternName ||
    materials.find((m) => m.pattern?._id === originalId)?.pattern?.name ||
    photoName(p);
  const selectedPattern = originalId;
  const selectedColour =
    choice && !fixedDesign(p) && !policy.top
      ? choice.patternId === originalId
        ? choice.colourId
        : null
      : "";
  const sizes: readonly (AlphaSize | undefined)[] =
    sized && !policy.accessory
      ? policy.top
        ? listedSizes(p)
        : ALPHA_SIZES
      : [undefined];
  const used = new Map<string, number>();
  const rolls = new Map(materials.map((m) => [m._id, m]));
  for (const l of bag)
    if (l.customization) {
      const f = l.customization;
      used.set(
        f.materialId,
        (used.get(f.materialId) || 0) +
          l.quantity *
            cutUnits(
              rolls.get(f.materialId) ?? {},
              f.fabricUsageCm,
              f.fabricUsageYards,
            ),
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
        kind: isTailored(p, undefined) ? "tailored" : "ready",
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
          price: policy.accessory ? p.price : m.customPrice,
          usageCm: metresToCentimetres(p.fabricRequiredMeters),
          usageYards: undefined,
        };
    if (!cut?.price || cut.price <= 0 || !cut.usageCm) return empty;
    const cm = cut.usageCm;
    const stock = stockUnits(m);
    const units = cutUnits(m, cm, cut.usageYards);
    if (stock < units) return empty;
    const remaining = Math.max(
      0,
      Math.floor((stock - (used.get(m._id) ?? 0)) / units),
    );
    return {
      size: s,
      kind: policy.accessory ? "ready" : "tailored",
      price: cut.price,
      remaining,
      selection: {
        ...describeFabric(m, { ...p, fabricRequiredMeters: cm / 100 }),
        ...(cut.usageYards ? { fabricUsageYards: cut.usageYards } : {}),
      },
    };
  }
  function colour(original: boolean, m?: FabricMaterial) {
    const options = sizes.map((s) => variant(original, m, s));
    const available = options.filter((o) => o.kind !== "unavailable");
    const current = options.find((o) => o.size === size);
    return {
      id: original ? "" : m!._id,
      materialId: m?._id ?? p.originalMaterialId,
      name: policy.shirt
        ? shirtLabel(p)
        : m?.colorName || title(p.color || "Original"),
      hex: m?.colorHex || p.originalColorHex,
      original,
      options,
      current,
      available,
    };
  }
  const colours = [colour(true, match)];
  if (p.customizationEnabled && !fixedDesign(p))
    for (const m of materials) {
      if (!m.pattern || matchesOriginal(p, m)) continue;
      colours.push(colour(false, m));
    }
  const group = {
    id: originalId,
    name: patternName,
    colours,
    available: colours.some((c) => c.available.length > 0),
  };
  const patterns = [group];
  const selected = group.colours.find((c) => c.id === selectedColour);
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
