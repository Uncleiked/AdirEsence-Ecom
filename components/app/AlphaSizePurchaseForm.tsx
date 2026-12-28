"use client";
import {useState} from "react";
import {toast} from "sonner";
import {useHydrated} from "@/hooks/use-hydrated";
import {useCartActions} from "@/lib/store/cart-store-provider";
import {ALPHA_SIZES} from "@/lib/sizing/garment-sizing";
import {validHeight,MIN_HEIGHT,MAX_HEIGHT} from "@/lib/commerce/stock";
import {formatPrice} from "@/lib/utils";
import {SizeGuide, BottomChart} from "@/components/storefront/SizeGuide";
import {useProductCustomization} from "@/components/storefront/ProductCustomization";

interface Props {
  productId: string;
  name: string;
  slug: string;
  image?: string;
  fitNotes?: string | null;
  mode: "none" | "alpha";
  schedule?: { readyDays: number; customMin: number; customMax: number };
  skirt?: boolean;
  bottom?: boolean;
}
export function AlphaSizePurchaseForm({
  productId,
  name,
  slug,
  image,
  mode,
  fitNotes,
  skirt,
  bottom,
  schedule,
}: Props) {
  const state = useProductCustomization();

const {addItem,openCart}=useCartActions()
const [height,setHeight]=useState("")
const interactive=useHydrated()
if(!state)return null
const {current,options,alphaSize,selectSize,selected,group}=state
const sized=mode==="alpha"
const tailored=current?.kind==="tailored"
const heightCm=height?Number(height):undefined
const valid=height?validHeight(heightCm):!tailored
const missingColour=!selected&&group?.available
const unavailable=!selected?.available.length||current?.kind==="unavailable"
const disabledSizes=ALPHA_SIZES.filter(size=>!options.some(o=>o.size===size&&o.kind!=="unavailable"))
const disabled=!interactive||!current||unavailable||!valid||current.remaining<=0
const timing=tailored?`Allow ${schedule?.customMin??5}–${schedule?.customMax??7} working days for tailoring, plus delivery.`:schedule?`Allow about ${schedule.readyDays} days for ready pieces.`:"Check delivery timing at checkout."
return (
<section className="sf-size-form" aria-label="Choose your fit">
{sized && <>
<div className="sf-size-heading">
<h2>Select your size</h2>
<SizeGuide mode="alpha" skirt={skirt} selected={alphaSize} notes={fitNotes}/>
</div>
<div className="sf-size-choices" role="group" aria-label="Garment size">
{ALPHA_SIZES.map(size=><button type="button" className="sf-size-choice disabled:cursor-not-allowed disabled:line-through disabled:opacity-50" key={size}
aria-pressed={alphaSize===size} data-selected={alphaSize===size} disabled={!interactive||disabledSizes.includes(size)} onClick={()=>selectSize(size)}>{size}</button>)}
</div>
{selected&&<dl className="mt-3 space-y-1 text-sm" aria-live="polite">
{([["ready","Ready to wear"],["tailored","Made to order"],["unavailable","Not available"]] as const).map(([kind,label])=>{
const sizes=options.filter(o=>o.kind===kind).map(o=>o.size)
return sizes.length>0?<div key={kind} className={"flex flex-wrap justify-between gap-x-3 "+(kind==="unavailable"?"text-muted-foreground":"")}>
<dt className="font-medium">{label}</dt><dd>{sizes.join(", ")}</dd></div>:null
})}
</dl>}
{bottom&&<BottomChart selected={alphaSize} disabledSizes={disabledSizes} skirt={skirt} onSize={selectSize} notes={fitNotes}/>}
</>}
{(sized||tailored)&&!unavailable&&
<label className="mt-4 grid gap-1.5 text-sm">
          <span>
            Height in cm · {tailored ? "required for tailoring" : "optional"}
          </span>
          <input
            className="w-full rounded-md border bg-background p-3"
            value={height}
            onChange={(e) => setHeight(e.target.value)}
            type="number"
            min={MIN_HEIGHT}
            max={MAX_HEIGHT}
            required={tailored}
            placeholder="e.g. 168"
            inputMode="numeric"
          />
          {height && !valid && (
            <span role="alert">
              Enter a whole number from {MIN_HEIGHT} to {MAX_HEIGHT} cm.
            </span>
          )}
        </label>}
<div className="mt-4 text-sm leading-relaxed" role="status">
{missingColour?"Choose a colour to check availability.":unavailable?
(current&&selected?.available.length?"Not available in this size. Choose another size or colour.":"Not available. Choose another fabric or colour."):
current?<div className="border-l-2 border-emerald-800 pl-3">
<div className="flex flex-wrap justify-between gap-x-3 font-semibold">
<span>{tailored?"Made to order":"Ready to wear"}{alphaSize&&" · "+alphaSize}</span><span>{formatPrice(current.price)}</span></div>
{tailored&&selected?.original&&!state.product.customOnly&&<p>This size is out of ready stock. We can make it in the same fabric.</p>}
<p>{timing}</p></div>:null}
</div>
<button className="sf-purchase mt-4" type="button" disabled={disabled} onClick={()=>{
if(disabled||!current)return;
addItem({productId,name,price:current.price,slug,image,alphaSize,heightCm,customization:current.selection})
openCart()
toast.success("Added "+name+" to your bag")
}}>
{missingColour?"Choose a colour":unavailable?"Not available":!current?"Choose a size":!current.remaining?"Maximum quantity in bag":!valid?"Add your height":(alphaSize?"Add size "+alphaSize+" to bag":"Add to bag")+" · "+formatPrice(current.price)}
</button>
</section>
);
}
