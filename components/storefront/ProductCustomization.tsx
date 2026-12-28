"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {useCartItems} from "@/lib/store/cart-store-provider"
import {useHydrated} from "@/hooks/use-hydrated"
import type {FabricMaterial,PurchaseProduct} from "@/lib/customization/fabrics"
import {purchaseOptions,type Choice} from "@/lib/customization/purchase"
import {purchaseSizing,type AlphaSize} from "@/lib/sizing/garment-sizing"

type Product=PurchaseProduct & {category?:Parameters<typeof purchaseSizing>[0]}
type Options=ReturnType<typeof purchaseOptions>&{
  product:Product; confirmed:boolean; choose:(choice?:Choice)=>void; alphaSize?:AlphaSize; selectSize:(size:AlphaSize)=>void
}
const Context=createContext<Options|null>(null)
export const useProductCustomization=()=>useContext(Context)
export function usePurchaseFabric(stock:number,price:number){
 const state=useProductCustomization()
 const option=state?.current
 const interactive=useHydrated()
 return {interactive,price:state?option?.price??0:price,
  stock:state?option?.remaining??0:price>0?stock:0,
  customization:option?.selection,
  blockedLabel:state&&!option?.price||!state&&!price?"Not available":undefined}
}

export function ProductCustomization({product:initialProduct,materials:initialMaterials,children}:{product:Product;materials:FabricMaterial[];children:ReactNode}){
 const [choice,choose]=useState<Choice>()
 const [alphaSize,selectSize]=useState<AlphaSize>()
  const [product, setProduct] = useState(initialProduct);
  const [materials, setMaterials] = useState(initialMaterials);
  const [confirmed, setConfirmed] = useState(initialMaterials.length > 0);
  const cart = useCartItems();
  useEffect(() => {
    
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

 const options=purchaseOptions(product,materials,cart,purchaseSizing(product.category)==="alpha",confirmed,choice,alphaSize)
 return <Context.Provider value={{...options,product,confirmed,choose,alphaSize,selectSize}}>{children}</Context.Provider>
}
