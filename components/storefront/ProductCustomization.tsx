"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useCartItems } from "@/lib/store/cart-store-provider";
import { useHydrated } from "@/hooks/use-hydrated";
import { PATTERN_SELECTION_ENABLED } from "@/lib/customization/features";
import {
  describeFabric,
  materialCapacity,
  metresToCentimetres,
  type FabricMaterial,
  type FabricProduct,
  type FabricSelection,
} from "@/lib/customization/fabrics";

type Product = FabricProduct & {
  originalColorHex?: string | null;
  stock?: number | null;
};
interface CustomizationState {
  product: Product;
  materials: FabricMaterial[];
  selection?: FabricSelection;
  choice: { patternId: string; colorHex: string } | null;
  choose: (patternId: string, colorHex: string) => void;
  reset: () => void;
  capacity: number;
  interactive: boolean;
  confirmed: boolean;
  previewStatus: "loading" | "ready" | "error";
  setPreviewStatus: (value: "loading" | "ready" | "error") => void;
  retry: () => void;
  imageSource: string;
}
const CustomizationContext = createContext<CustomizationState | null>(null);
export const useProductCustomization = () => useContext(CustomizationContext);
export function usePurchaseFabric(stock: number, price: number) {
  const state = useProductCustomization();
  const interactive = useHydrated();
  const custom = !!state?.choice;
  return {
    interactive,
    stock: price > 0 ? (custom ? state.capacity : stock) : 0,
    customization: custom ? state?.selection : undefined,
    blockedLabel:
      price <= 0
        ? "Price on request"
        : custom
          ? !state.confirmed
            ? "Check fabric availability"
            : state.previewStatus === "loading"
              ? "Updating preview…"
              : state.capacity <= 0
                ? "Fabric unavailable"
                : undefined
          : undefined,
  };
}

export function ProductCustomization({
  product: initialProduct,
  materials: initialMaterials,
  imageSource,
  children,
}: {
  product: Product;
  materials: FabricMaterial[];
  imageSource: string;
  children: ReactNode;
}) {
  const [product, setProduct] = useState(initialProduct);
  const [materials, setMaterials] = useState(initialMaterials);
  const [requestedChoice, setChoice] = useState<{
    patternId: string;
    colorHex: string;
  } | null>(null);
  const choice = useMemo(
    () =>
      requestedChoice &&
      !PATTERN_SELECTION_ENABLED &&
      initialProduct.previewPatternId
        ? { ...requestedChoice, patternId: initialProduct.previewPatternId }
        : requestedChoice,
    [requestedChoice, initialProduct.previewPatternId],
  );
  const [confirmed, setConfirmed] = useState(
    initialMaterials.length > 0 || !initialProduct.customizationEnabled,
  );
  const [previewStatus, setPreviewStatus] = useState<
    "loading" | "ready" | "error"
  >("ready");
  const [retry, setRetry] = useState(0);
  const interactive = useHydrated();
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
  }, [initialProduct, retry]);
  const choose = useCallback(
    (patternId: string, colorHex: string) => {
      const activePatternId =
        !PATTERN_SELECTION_ENABLED && product.previewPatternId
          ? product.previewPatternId
          : patternId;
      if (
        choice?.patternId === activePatternId &&
        choice.colorHex.toLowerCase() === colorHex.toLowerCase()
      )
        return;
      if (
        activePatternId === product.previewPatternId &&
        colorHex.toLowerCase() === product.originalColorHex?.toLowerCase() &&
        (product.stock || 0) > 0
      ) {
        setChoice(null);
        setPreviewStatus("ready");
      } else {
        setPreviewStatus("loading");
        setChoice({ patternId: activePatternId, colorHex });
      }
    },
    [product.previewPatternId, product.originalColorHex, product.stock, choice],
  );
  const selection = useMemo(() => {
    if (!choice) return undefined;
    const material = materials.find(
      (m) =>
        m.pattern?._id === choice.patternId &&
        m.colorHex.toLowerCase() === choice.colorHex.toLowerCase(),
    );
    if (material) return describeFabric(material, product);
    const pattern = materials.find(
      (m) => m.pattern?._id === choice.patternId,
    )?.pattern;
    const color = materials.find(
      (m) => m.colorHex.toLowerCase() === choice.colorHex.toLowerCase(),
    );
    if (!pattern || !color) return undefined;
    return describeFabric(
      {
        _id: `unavailable.${pattern.slug}.${choice.colorHex.slice(1)}`,
        _rev: "",
        name: "Unavailable combination",
        colorName: color.colorName,
        colorHex: color.colorHex,
        stockMeters: 0,
        enabled: false,
        pattern,
      },
      product,
    );
  }, [choice, materials, product]);
  let capacity = 0;
  if (selection && confirmed && previewStatus === "ready") {
    const material = materials.find((m) => m._id === selection.materialId);
    capacity = materialCapacity(material, product);
    if (material && capacity) {
      const usedElsewhere = cart
        .filter(
          (item) =>
            item.productId !== product._id &&
            item.customization?.materialId === material._id,
        )
        .reduce(
          (sum, item) =>
            sum + item.quantity * (item.customization?.fabricUsageCm || 0),
          0,
        );
      const stockCm = metresToCentimetres(material.stockMeters) || 0;
      capacity = Math.max(
        0,
        Math.floor((stockCm - usedElsewhere) / selection.fabricUsageCm),
      );
    }
  }
  return (
    <CustomizationContext.Provider
      value={{
        product,
        materials,
        selection,
        choice,
        choose,
        reset: () => {
          setChoice(null);
          setPreviewStatus("ready");
        },
        capacity,
        interactive,
        confirmed,
        previewStatus: choice && !selection ? "error" : previewStatus,
        setPreviewStatus,
        retry: () => setRetry((value) => value + 1),
        imageSource,
      }}
    >
      {children}
    </CustomizationContext.Provider>
  );
}
