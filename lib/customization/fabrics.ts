import { shirtStockIssue } from "../commerce/shirt-stock.ts";
import { cutUnits, inYards, stockUnits, cutCm } from "../commerce/yardage.ts";
import {
  fixedDesign,
  garmentPolicy,
  type GarmentCategory,
} from "../commerce/garment-policy.ts";
import { available, type Supply } from "../commerce/stock.ts";
import { getAvailableAlphaSizes } from "../sizing/garment-sizing.ts";
import type { AlphaSize } from "../sizing/garment-sizing.ts";
import type { Cut } from "../commerce/pricing.ts";

export interface FabricPattern {
  _id: string;
  name: string;
  slug: string;
  textureUrl: string | null;
  enabled: boolean;
}

export interface FabricMaterial {
  _id: string;
  _rev: string;
  name: string;
  colorName: string;
  colorHex: string;
  stockMeters: number | null;
  stockYards?: number | null;
  customPrice?: number | null;
  cuts?: Partial<Record<AlphaSize, Cut | null>>;
  enabled: boolean;
  pattern: FabricPattern | null;
}

/** An immutable description of the customer's choice, rebuilt at checkout. */
export interface FabricSelection {
  version: 1;
  materialId: string;
  patternId: string;
  patternName: string;
  colorName: string;
  colorHex: string;
  /** Original photographed dye, retained so its swatch can show the exact photo. */
  originalColorHex?: string;
  textureUrl?: string;
  fabricUsageCm: number;
  fabricUsageYards?: number;
}

export interface FabricProduct {
  hasPhoto?: boolean | null;
  shirtOriginalId?: string | null;
  slug?: string | null;
  price?: number | null;
  colourMode?: string | null;
  fitProfile?: string | null;
  category?: GarmentCategory | null;
  sampleSize?: string | null;
  _id: string;
  name?: string | null;
  catalogVisible?: boolean | null;
  customizationEnabled?: boolean | null;
  fabricRequiredMeters?: number | null;
  originalMaterialId?: string | null;
  previewPatternName?: string | null;
  previewPatternId?: string | null;
  color?: string | null;
  material?: string | null;
  originalColorHex?: string | null;
}

// A single-fabric garment can be cut in another dye of the same pattern.
// Without a verified pattern the finished piece is the only safe option.
export function materialAllowed(p: FabricProduct, m: FabricMaterial) {
  return (
    !garmentPolicy(p.category).top &&
    !!p.previewPatternId &&
    p.previewPatternId === m.pattern?._id &&
    (!fixedDesign(p) || matchesOriginal(p, m))
  );
}

// A stable inventory ID wins. Older products identify a dye by its pattern and swatch.
export function matchesOriginal(
  product: Pick<
    FabricProduct,
    "originalMaterialId" | "previewPatternId" | "originalColorHex" | "color"
  >,
  material: FabricMaterial,
) {
  if (product.originalMaterialId)
    return material._id === product.originalMaterialId;
  if (
    !product.previewPatternId ||
    product.previewPatternId !== material.pattern?._id
  )
    return false;
  if (product.originalColorHex)
    return (
      material.colorHex.toLowerCase() === product.originalColorHex.toLowerCase()
    );
  return (
    !!product.color &&
    material.colorName.trim().toLowerCase() ===
      product.color.trim().toLowerCase()
  );
}
export function requiresFabric(
  product: FabricProduct & { customOnly?: boolean | null },
) {
  const policy = garmentPolicy(product.category);
  return (
    policy.madeToOrder ||
    (!policy.readyOnly &&
      !!product.customOnly &&
      !!(product.originalMaterialId || product.previewPatternId))
  );
}

export interface PurchaseProduct extends FabricProduct, Supply {
  price?: number | null;
  availableSizes?: readonly string[] | null;
}
// The retail price already covers the base cut. An explicitly costed photo link
// adds only the extra fabric on larger ready sizes, without consuming the roll twice.
export function readyPrice(
  p: PurchaseProduct,
  standard?: number | null,
  cut?: number | null,
) {
  if (
    !p.price ||
    p.price <= 0 ||
    requiresFabric(p) ||
    (garmentPolicy(p.category).shirt && !p.hasPhoto)
  )
    return null;
  const extra =
    !garmentPolicy(p.category).readyOnly &&
    p.customizationEnabled &&
    p.originalMaterialId &&
    standard &&
    cut
      ? Math.max(0, cut - standard)
      : 0;
  const total = p.price + extra;
  return total <= 100_000_000 ? total : null;
}
// A photograph is not stock. Only offered sizes or a recorded size count
// can put a one-off top up for sale.
export function listedSizes(product: PurchaseProduct) {
  if (!garmentPolicy(product.category).top)
    return getAvailableAlphaSizes(product.availableSizes);
  const explicit =
    product.availableSizes ??
    (product.sizeStock
      ? getAvailableAlphaSizes().filter(
          (size) => (product.sizeStock?.["size" + size] ?? 0) > 0,
        )
      : []);
  const sizes = getAvailableAlphaSizes(explicit);
  if (!garmentPolicy(product.category).shirt) return sizes;
  // A legacy total can stand for one known size, never several different sizes.
  if (shirtStockIssue(product)) return [];
  return sizes.filter((size) => available(product, size) > 0);
}
export function originalCapacity(product: PurchaseProduct, size?: string) {
  if (
    product.catalogVisible === false ||
    !product.price ||
    product.price <= 0 ||
    requiresFabric(product)
  )
    return 0;
  const policy = garmentPolicy(product.category);
  if (policy.shirt && !product.hasPhoto) return 0;
  if (policy.accessory) return size ? 0 : available(product);
  const offered = listedSizes(product);
  if (!size && (policy.top || product.sizeStock))
    return offered.reduce((n, s) => Math.max(n, available(product, s)), 0);
  if (size && !offered.includes(size as AlphaSize)) return 0;
  return available(product, size);
}
export function isOriginalFabricPreview(selection: FabricSelection) {
  return (
    !selection.textureUrl &&
    !!selection.originalColorHex &&
    selection.colorHex.toLowerCase() ===
      selection.originalColorHex.toLowerCase()
  );
}

export interface FabricOrderLine {
  name: string;
  quantity: number;
  customization?: FabricSelection;
}

export function metresToCentimetres(value: unknown): number | null {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 100_000
  )
    return null;
  const centimetres = Math.round(value * 100);
  return Math.abs(value * 100 - centimetres) < 0.00001 ? centimetres : null;
}

export function materialCapacity(
  material: FabricMaterial | undefined,
  product: FabricProduct,
  yards?: number,
) {
  const available = material ? stockUnits(material) : 0;
  const usage = metresToCentimetres(product.fabricRequiredMeters);
  if (
    !material?.enabled ||
    !material.pattern?.enabled ||
    !materialAllowed(product, material) ||
    !product.customizationEnabled ||
    product.catalogVisible === false ||
    !available ||
    !usage
  )
    return 0;
  return Math.floor(available / cutUnits(material, usage, yards));
}

export function describeFabric(
  material: FabricMaterial,
  product: FabricProduct,
): FabricSelection {
  if (!material.pattern)
    throw new Error("This fabric pattern is no longer available.");
  return {
    version: 1,
    materialId: material._id,
    patternId: material.pattern._id,
    patternName: material.pattern.name,
    colorName: material.colorName,
    colorHex: material.colorHex,
    ...(material.pattern._id === product.previewPatternId &&
    product.originalColorHex
      ? { originalColorHex: product.originalColorHex }
      : {}),
    ...(material.pattern._id !== product.previewPatternId &&
    material.pattern.textureUrl
      ? { textureUrl: material.pattern.textureUrl }
      : {}),
    fabricUsageCm: metresToCentimetres(product.fabricRequiredMeters) || 0,
  };
}

export function resolveFabricSelection(
  product: FabricProduct,
  requested: FabricSelection,
  materials: FabricMaterial[],
  cutLengthCm?: number,
  size?: string,
  usageYards?: number,
): FabricSelection {
  if (cutLengthCm !== undefined)
    product = { ...product, fabricRequiredMeters: cutLengthCm / 100 };
  const material = materials.find(
    (value) => value._id === requested.materialId,
  );
  if (!material || !materialCapacity(material, product, usageYards))
    throw new Error(
      "This fabric or colour is currently unavailable. Check the options for this piece.",
    );
  if (
    material.pattern?._id !== requested.patternId ||
    material.colorHex.toLowerCase() !== requested.colorHex.toLowerCase()
  )
    throw new Error(
      "This fabric has changed. Please choose your colour and pattern again.",
    );
  if (
    cutLengthCm !== undefined &&
    matchesOriginal(product, material) &&
    originalCapacity(product, size) > 0
  )
    throw new Error(
      "This size is back in stock. Choose the ready piece again.",
    );
  // Prices, names, texture paths and fabric consumption from the browser are not authoritative.
  const actual = describeFabric(material, product);
  if (usageYards && cutCm(usageYards) === actual.fabricUsageCm)
    actual.fabricUsageYards = usageYards;
  return actual;
}

export function aggregateFabricDemand(items: FabricOrderLine[]) {
  const demand = new Map<
    string,
    { materialId: string; name: string; requestedCm: number }
  >();
  for (const item of items) {
    const fabric = item.customization;
    if (!fabric) continue;
    if (
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0 ||
      !Number.isInteger(fabric.fabricUsageCm) ||
      fabric.fabricUsageCm <= 0
    )
      throw new Error("Invalid fabric consumption.");
    const current = demand.get(fabric.materialId);
    demand.set(fabric.materialId, {
      materialId: fabric.materialId,
      name: `${fabric.patternName} / ${fabric.colorName}`,
      requestedCm:
        (current?.requestedCm || 0) + fabric.fabricUsageCm * item.quantity,
    });
  }
  return [...demand.values()];
}

export function requestedUnits(
  items: FabricOrderLine[],
  material: FabricMaterial,
) {
  return items.reduce((n, line) => {
    const f = line.customization;
    return f?.materialId === material._id
      ? n +
          line.quantity *
            cutUnits(material, f.fabricUsageCm, f.fabricUsageYards)
      : n;
  }, 0);
}
export function findFabricShortages(
  items: FabricOrderLine[],
  materials: FabricMaterial[],
) {
  return aggregateFabricDemand(items).flatMap((demand) => {
    const material = materials.find((value) => value._id === demand.materialId);
    const changed = items.some(
      (item) =>
        item.customization?.materialId === demand.materialId &&
        (item.customization.patternId !== material?.pattern?._id ||
          item.customization.colorHex.toLowerCase() !==
            material?.colorHex.toLowerCase()),
    );
    const requested = material
      ? requestedUnits(items, material)
      : demand.requestedCm;
    const availableCm =
      !changed && material?.enabled && material.pattern?.enabled
        ? stockUnits(material)
        : 0;
    return availableCm < requested
      ? [
          {
            productId: demand.materialId,
            name: demand.name,
            requested: demand.requestedCm / 100,
            available:
              material && inYards(material)
                ? cutCm(availableCm / 100) / 100
                : availableCm / 100,
            unit: "m" as const,
          },
        ]
      : [];
  });
}

export function remainingFabricMeters(
  stockMeters: number,
  requestedCm: number,
) {
  const stockCm = metresToCentimetres(stockMeters);
  if (
    stockCm === null ||
    !Number.isInteger(requestedCm) ||
    requestedCm <= 0 ||
    requestedCm > stockCm
  )
    throw new Error("Insufficient fabric for this order.");
  return (stockCm - requestedCm) / 100;
}
