import { cutUnits, stockUnits } from "../commerce/yardage.ts";
import { type Supply } from "../commerce/stock.ts";
import {
  resolveFabricSelection,
  originalCapacity,
  requestedUnits,
  type FabricMaterial,
  type FabricProduct,
  type FabricSelection,
} from "./fabrics.ts";

export interface AvailabilityLine {
  alphaSize?: string;
  price?: number;
  lineId: string;
  productId: string;
  name: string;
  quantity: number;
  customization?: FabricSelection;
}
export interface AvailabilityProduct extends FabricProduct, Supply {
  stock?: number | null;
  price?: number | null;
}
export function assessCartAvailability(
  items: AvailabilityLine[],
  products: AvailabilityProduct[],
  materials: FabricMaterial[],
  prices?: ReadonlyMap<
    string,
    { price?: number | null; usageCm?: number; usageYards?: number }
  >,
) {
  const canonical = new Map<string, FabricSelection>();
  for (const item of items) {
    const product = products.find((p) => p._id === item.productId);
    if (item.customization && product) {
      try {
        canonical.set(
          item.lineId,
          resolveFabricSelection(
            product,
            item.customization,
            materials,
            prices?.get(item.lineId)?.usageCm,
            item.alphaSize,
            prices?.get(item.lineId)?.usageYards,
          ),
        );
      } catch {
        /* Unavailable lines fail closed below. */
      }
    }
  }
  const checked = items
    .filter((item) => canonical.has(item.lineId))
    .map((item) => ({ ...item, customization: canonical.get(item.lineId) }));
  return items.map((item) => {
    const product = products.find((p) => p._id === item.productId);
    const price = prices?.get(item.lineId)?.price;
    const priceChanged = !!prices && !!price && price !== item.price;
    let currentStock = 0;
    let requested = 0;
    if (
      product &&
      (!prices || (!!price && !priceChanged)) &&
      product.catalogVisible !== false &&
      (!!item.customization || (product.price || 0) > 0)
    ) {
      if (item.customization) {
        const selected = canonical.get(item.lineId);
        const material = materials.find((m) => m._id === selected?.materialId);
        if (selected && material) {
          requested = items
            .filter(
              (line) =>
                line.productId === item.productId &&
                line.customization?.materialId === material._id &&
                line.alphaSize === item.alphaSize &&
                canonical.has(line.lineId),
            )
            .reduce((sum, line) => sum + line.quantity, 0);
          const units = cutUnits(
            material,
            selected.fabricUsageCm,
            selected.fabricUsageYards,
          );
          const usedElsewhere =
            requestedUnits(checked, material) - requested * units;
          currentStock = Math.max(
            0,
            Math.floor((stockUnits(material) - usedElsewhere) / units),
          );
        }
      } else {
        currentStock = originalCapacity(product, item.alphaSize);
        requested = items
          .filter(
            (line) =>
              line.productId === item.productId &&
              !line.customization &&
              (!product.sizeStock || item.alphaSize === line.alphaSize),
          )
          .reduce((sum, line) => sum + line.quantity, 0);
      }
    }
    return {
      lineId: item.lineId,
      productId: item.productId,
      bySize: !!product?.sizeStock || !!item.customization,
      priceChanged,
      currentStock,
      isOutOfStock: currentStock === 0,
      exceedsStock: requested > currentStock,
      availableQuantity: Math.min(requested, currentStock),
    };
  });
}
