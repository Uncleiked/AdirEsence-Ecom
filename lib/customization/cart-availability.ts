import { available, type Supply } from "../commerce/stock.ts";
import {
  resolveFabricSelection,
  aggregateFabricDemand,
  metresToCentimetres,
  type FabricMaterial,
  type FabricProduct,
  type FabricSelection,
} from "./fabrics.ts";

export interface AvailabilityLine {
  alphaSize?: string;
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
) {
  const canonical = new Map<string, FabricSelection>();
  for (const item of items) {
    const product = products.find((p) => p._id === item.productId);
    if (item.customization && product) {
      try {
        canonical.set(
          item.lineId,
          resolveFabricSelection(product, item.customization, materials),
        );
      } catch {
        /* Unavailable lines fail closed below. */
      }
    }
  }
  const demand = aggregateFabricDemand(
    items
      .filter((item) => canonical.has(item.lineId))
      .map((item) => ({ ...item, customization: canonical.get(item.lineId) })),
  );
  return items.map((item) => {
    const product = products.find((p) => p._id === item.productId);
    let currentStock = 0;
    let requested = 0;
    if (
      product &&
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
                line.customization?.materialId === material._id,
            )
            .reduce((sum, line) => sum + line.quantity, 0);
          const usedElsewhere =
            (demand.find((d) => d.materialId === material._id)?.requestedCm ||
              0) -
            requested * selected.fabricUsageCm;
          currentStock = Math.max(
            0,
            Math.floor(
              ((metresToCentimetres(material.stockMeters) || 0) -
                usedElsewhere) /
                selected.fabricUsageCm,
            ),
          );
        }
      } else {
        currentStock = available(product, item.alphaSize);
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
      bySize: !!product?.sizeStock && !item.customization,
      currentStock,
      isOutOfStock: currentStock === 0,
      exceedsStock: requested > currentStock,
      availableQuantity: Math.min(requested, currentStock),
    };
  });
}
