import {
  aggregatePurchasedItems,
  calculateRemainingStock,
  findInventoryShortages,
  type PurchasedItem,
  type InventoryProduct,
} from "./order-fulfillment.ts";
import {
  aggregateFabricDemand,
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
  const shortages = [
    ...findInventoryShortages(items, products),
    ...findFabricShortages(items, materials),
  ];
  if (shortages.length) return { shortages, products: [], materials: [] };
  return {
    shortages,
    products: aggregatePurchasedItems(items).map((item) => {
      const product = products.find((p) => p._id === item.productId)!;
      return {
        id: product._id,
        revision: product._rev,
        stock: calculateRemainingStock(product.stock!, item.quantity),
      };
    }),
    materials: aggregateFabricDemand(items).map((demand) => {
      const material = materials.find((m) => m._id === demand.materialId)!;
      return {
        id: material._id,
        revision: material._rev,
        stockMeters: remainingFabricMeters(
          material.stockMeters!,
          demand.requestedCm,
        ),
      };
    }),
  };
}
