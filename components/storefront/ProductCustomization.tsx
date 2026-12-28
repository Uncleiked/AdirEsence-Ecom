"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useCartItems } from "@/lib/store/cart-store-provider";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  describeFabric,
  materialCapacity,
  metresToCentimetres,
  type FabricMaterial,
  type FabricSelection,
  type FabricProduct,
} from "@/lib/customization/fabrics";
interface Options {
  product: FabricProduct;
  materials: FabricMaterial[];
  selection?: FabricSelection;
  choice: string;
  choose: (id: string) => void;
  confirmed: boolean;
  capacity: number;
  customPrice?: number | null;
}
const Context = createContext<Options | null>(null);
export const useProductCustomization = () => useContext(Context);
export function usePurchaseFabric(stock: number, price: number) {
  const state = useProductCustomization();
  const interactive = useHydrated();
  if (state?.choice) price = state.customPrice || 0;
  return {
    price,
    interactive,
    stock: price <= 0 ? 0 : state?.choice ? state.capacity : stock,
    customization: state?.selection,
    blockedLabel:
      price <= 0
        ? "Price on request"
        : state?.choice && !state.capacity
          ? "Fabric unavailable"
          : undefined,
  };
}
export function ProductCustomization({
  product: initialProduct,
  materials: initialMaterials,
  children,
}: {
  product: FabricProduct;
  materials: FabricMaterial[];
  children: ReactNode;
}) {
  const [choice, choose] = useState("");
  const [product, setProduct] = useState(initialProduct);
  const [materials, setMaterials] = useState(initialMaterials);
  const [confirmed, setConfirmed] = useState(initialMaterials.length > 0);
  const cart = useCartItems();
  useEffect(() => {
    if (!initialProduct.customizationEnabled) return;
    const controller = new AbortController();
    let busy = false;
    const refresh = async () => {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const response = await fetch(
          `/api/fabrics?productId=${encodeURIComponent(initialProduct._id)}`,
          { cache: "no-store", signal: controller.signal },
        );
        if (!response.ok) throw new Error("Unavailable");
        const data = await response.json();
        if (!controller.signal.aborted) {
          setMaterials(data.materials);
          setProduct({ ...initialProduct, ...data.product });
          setConfirmed(true);
        }
      } catch {
        if (!controller.signal.aborted) setConfirmed(false);
      } finally {
        busy = false;
      }
    };
    void refresh();
    const interval = setInterval(refresh, 20_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [initialProduct]);
  const chosen = materials.find((m) => m._id === choice);
  const selection = chosen?.pattern
    ? describeFabric(chosen, product)
    : undefined;
  let capacity = confirmed ? materialCapacity(chosen, product) : 0;
  if (chosen && capacity && selection) {
    const used = cart.reduce(
      (sum, i) =>
        sum +
        (i.productId !== product._id && i.customization?.materialId === choice
          ? i.quantity * i.customization.fabricUsageCm
          : 0),
      0,
    );
    capacity = Math.max(
      0,
      Math.floor(
        ((metresToCentimetres(chosen.stockMeters) || 0) - used) /
          selection.fabricUsageCm,
      ),
    );
  }
  return (
    <Context.Provider
      value={{
        choice,
        choose,
        product,
        materials,
        selection,
        confirmed,
        customPrice: confirmed ? chosen?.customPrice : null,
        capacity,
      }}
    >
      {children}
    </Context.Provider>
  );
}
