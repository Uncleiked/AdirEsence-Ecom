"use client";
import {formatPrice} from "@/lib/utils"
import {useProductCustomization} from "./ProductCustomization"

export function SelectedPrice({price}:{price:number}){
 const state=useProductCustomization()
 const amount=state?state.current?.price??state.low:price
 const range=state&&!state.current&&state.high>state.low
 const message=state&&!state.selected&&state.group?.available?"Choose a colour":"Not available"
 return <p className="sf-product-price" aria-live="polite" aria-atomic="true">
 {amount>0?<>{range?"From ":""}{formatPrice(amount)}</>:message}
 </p>
}

export function FabricPicker(){
 const state=useProductCustomization();
 if(!state)return null;
 const {patterns,group,selectedPattern,selected,originalId,choose,patternName,confirmed,product}=state
 const photo=patterns[0].colours[0]
 if(!product.customizationEnabled)return <p className="mt-4 text-sm">Fabric · {patternName} · {photo.name}</p>
 return <fieldset className="mt-5 space-y-3 border-y py-4 text-sm">
 <legend className="pr-3 font-semibold">Fabric &amp; colour</legend>
 <p className="text-sm">In the photo · <strong>{patternName} / {photo.name}</strong></p>
 <label className="grid gap-1.5">Material
 <select className="w-full min-w-0 rounded-md border bg-background p-3" value={selectedPattern}
 onChange={e=>choose(e.target.value===originalId?undefined:{patternId:e.target.value,colourId:null})}>
 {!group&&<option value={selectedPattern}>Not available</option>}
 {patterns.map(p=><option key={p.id} value={p.id}>{p.name}{!p.available?" · Not available":""}</option>)}
 </select></label>
 <div className="flex flex-wrap gap-2" role="group" aria-label="Fabric colour">
 {group?.colours.map(c=>{
 const unavailable=!c.available.length
 const otherSizes=c.current?.kind==="unavailable"&&!unavailable
 return <button type="button" key={c.id} disabled={unavailable}
 onClick={()=>choose(c.original?undefined:{patternId:selectedPattern,colourId:c.id})}
 aria-pressed={selected?.id===c.id}
 className="inline-flex min-h-11 max-w-full flex-wrap items-center gap-x-2 rounded-full border px-3 py-1.5 aria-pressed:border-current aria-pressed:font-semibold disabled:cursor-not-allowed disabled:text-muted-foreground">
 {c.hex&&<span className="size-3 rounded-full border" style={{backgroundColor:c.hex}}/>}
 {c.name}
 {(unavailable||otherSizes)&&<span className="text-xs font-normal">{unavailable?"Not available":"Other sizes"}</span>}
 </button>
 })}
 </div>
 <p role="status" className="leading-relaxed">
 {!confirmed?"Custom fabric stock could not be confirmed.":!group||!group.available?"Not available":!selected?"Select a colour to see available sizes and prices.":!selected.available.length?"Not available in this colour.":!selected.original?"We’ll tailor this style in your chosen fabric. The pattern will differ from the photo.":selected.current?.selection?"This colour is available to tailor. The hand-dyed markings may vary.":"The photo shows this fabric and colour."}
 </p>
 </fieldset>
}
