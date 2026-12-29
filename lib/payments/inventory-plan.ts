import { inYards, measuredStock, stockUnits } from "../commerce/yardage.ts";
import { onDemand, consumeSizes } from "../commerce/stock.ts";
import {
  aggregatePurchasedItems,
  calculateRemainingStock,
  findInventoryShortages,
  type PurchasedItem,
  type InventoryProduct,
} from "./order-fulfillment.ts";
import {
  aggregateFabricDemand,
  requestedUnits,
  findFabricShortages,
  remainingFabricMeters,
  type FabricMaterial,
} from "../customization/fabrics.ts";

/** A mixed order either consumes all required resources, or none of them. */
export function planOrderInventory(
  items: PurchasedItem[],
  products: InventoryProduct[],
  materials: FabricMaterial[],
) {
  const finished = items.filter(
    (i) => !products.some((p) => p._id === i.productId && onDemand(p)),
  );
  const shortages = [
    ...findInventoryShortages(finished, products),
    ...findFabricShortages(items, materials),
  ];
  if (shortages.length) return { shortages, products: [], materials: [] };
  return {
    shortages,
    products: aggregatePurchasedItems(finished).map((item) => {
      const product = products.find((p) => p._id === item.productId)!;
      return {
        id: product._id,
        revision: product._rev,
        ...consumeSizes(
          product,
          items.filter(
            (i) => !i.customization && i.productId === item.productId,
          ),
        ),
        stock: calculateRemainingStock(product.stock!, item.quantity),
      };
    }),
    materials: aggregateFabricDemand(items).map((demand) => {
      const material = materials.find((m) => m._id === demand.materialId)!;
      return {
        id: material._id,
        revision: material._rev,
        ...(inYards(material)
          ? measuredStock(
              (stockUnits(material) - requestedUnits(items, material)) / 100,
            )
          : {
              stockMeters: remainingFabricMeters(
                material.stockMeters!,
                demand.requestedCm,
              ),
            }),
      };
    }),
  };
}
