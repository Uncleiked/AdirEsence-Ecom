"use client";
import { useState } from "react";
import Image from "next/image";
import {
  fitFor,
  fulfilmentLabel,
  garmentPolicy,
} from "@/lib/commerce/garment-policy";
import { ALPHA_SIZES, purchaseSizing } from "@/lib/sizing/garment-sizing";
import { PiecePricing } from "./PiecePricing";
import { sizeKey } from "@/lib/commerce/stock";
import type { Style, Bundle } from "@/lib/commerce/pricing";
import type { AdminProductImage } from "@/sanity/lib/admin-queries";

type Colour = {
  id: string;
  patternId: string;
  pattern: string;
  colour: string;
  yards?: number;
  stockMeters?: number | null;
  stockYards?: number | null;
  cost?: Bundle;
};
type Props = {
  categories: { _id: string; title: string; slug: string }[];
  categoryId?: string;
  visible: boolean;
  colours: Colour[];
  materialId?: string;
  sampleSize?: string | null;
  images: AdminProductImage[];
  fixed?: boolean;
  suggestion?: string;
  fitProfile?: string | null;
  style?: Partial<Style>;
  priceEnabled?: boolean;
  stock?: number | null;
  availableSizes?: string[] | null;
  sizeStock?: Record<string, number> | null;
  customOnly?: boolean;
  accessoryYards?: number;
};
const field =
  "min-w-0 w-full rounded-md border bg-background py-2.5 px-3 text-base sm:text-sm";
const sizes = ALPHA_SIZES.map((size) => <option key={size}>{size}</option>);

export function ProductFabric(props: Props) {
  const [publish, setPublish] = useState(props.visible);
  const [categoryId, setCategory] = useState(props.categoryId || "");
  const [materialId, setMaterial] = useState(props.materialId || "");
  const selected = props.colours.find((c) => c.id === materialId);
  const options = props.colours.filter(
    (c) => c.patternId === selected?.patternId && c.id !== materialId,
  );
  const category = props.categories.find((c) => c._id === categoryId);
  const policy = garmentPolicy(category);
  const { top, accessory, madeToOrder } = policy;
  const [fixed, setFixed] = useState(!!props.fixed);
  const [trackSizes, track] = useState(!!props.sizeStock);
  const perSize = policy.shirt || trackSizes;
  const [useRoll, setUseRoll] = useState(
    !!props.priceEnabled && !!props.accessoryYards,
  );
  const [sizesOffered, offer] = useState<string[] | undefined>(
    props.availableSizes ??
      (props.sizeStock
        ? ALPHA_SIZES.filter((s) => (props.sizeStock?.[sizeKey(s)] ?? 0) > 0)
        : undefined),
  );
  const activeSizes = sizesOffered ?? (top ? [] : ALPHA_SIZES);
  const rolls = props.colours.filter(
    (c) =>
      c.patternId === selected?.patternId && (!fixed || c.id === materialId),
  );
  const sized = purchaseSizing(category) === "alpha";
  return (
    <fieldset className="min-w-0 space-y-4 text-sm">
      <legend className="sr-only">Listing and sample details</legend>
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          name="catalogVisible"
          checked={publish}
          disabled={policy.shirt && !props.images.length && !publish}
          onChange={(e) => {
            setPublish(e.target.checked);
            if (materialId === "unlink") setMaterial("");
          }}
        />{" "}
        Visible in shop
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5">
          Category
          <select
            name="categoryId"
            required={publish}
            className={field}
            value={categoryId}
            onChange={(e) => {
              setCategory(e.target.value);
              if (
                !props.images.length &&
                garmentPolicy(
                  props.categories.find((c) => c._id === e.target.value),
                ).shirt
              )
                setPublish(false);
            }}
          >
            <option value="">Choose category</option>
            {props.categories.map((c) => (
              <option value={c._id} key={c._id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        {!policy.shirt && (
          <label className="grid min-w-0 gap-1.5">
            Fabric and colour in the main photo
            <select
              name="originalMaterial"
              required={publish}
              className={field}
              value={materialId}
              onChange={(e) => setMaterial(e.target.value)}
            >
              <option value="">Choose fabric and colour</option>
              {props.colours.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.pattern} / {c.colour}
                </option>
              ))}
              {!publish && <option value="unlink">Remove fabric link</option>}
            </select>
          </label>
        )}
      </div>
      <div className="rounded-lg border bg-muted/40 p-3 leading-relaxed">
        <p className="font-semibold">{fulfilmentLabel(category)}</p>
        {policy.shirt ? (
          <>
            <p>
              Each colour needs its own photo and size counts. A mixed shirt is
              shown as Original. Save this shirt before adding its other
              colours.
            </p>
            {!props.images.length && (
              <p className="mt-2 font-medium">
                Save with Visible in shop off, upload a shirt photo, then
                publish.
              </p>
            )}
          </>
        ) : (
          <>
            {!selected && (
              <p>
                {props.suggestion && (
                  <>Suggested fabric · {props.suggestion}. </>
                )}
                Select the exact fabric and colour to publish.
              </p>
            )}
            <a className="underline" href="/admin/fabrics">
              Manage fabric and colours
            </a>
          </>
        )}
      </div>
      {!policy.shirt && (
        <fieldset className="space-y-2">
          <legend className="mb-2 font-medium">Colour choices</legend>
          <label className="flex items-baseline gap-2">
            <input
              type="radio"
              name="colourMode"
              value="fixed"
              checked={fixed}
              onChange={() => setFixed(true)}
            />
            Only this design · hide the colour picker
          </label>
          <label className="flex items-baseline gap-2">
            <input
              type="radio"
              name="colourMode"
              value="options"
              checked={!fixed}
              onChange={() => setFixed(false)}
            />
            Available colours of this fabric
          </label>
          <p className="text-muted-foreground">
            {fixed
              ? "For a unique dye mix, link its own colour record. Sizes still follow the category."
              : top
                ? "Link other finished colour listings in Studio under Other Colourways. Fabric rolls never create shirt stock."
                : "Buyers can choose only colours with enough stock. The pattern stays the same."}
          </p>
        </fieldset>
      )}
      {sized && (
        <label className="grid gap-1.5">
          Size chart cut
          <select
            name="fitProfile"
            className={field}
            key={categoryId}
            defaultValue={fitFor(
              category,
              categoryId === props.categoryId ? props.fitProfile : null,
            )}
          >
            <option value="women">Women · curved</option>
            <option value="men">Men · straight</option>
            <option value="unisex">Unisex · straight</option>
          </select>
        </label>
      )}
      {sized && (
        <label className="grid gap-1.5">
          Size in the main photo
          <select
            className={field}
            name="sampleSize"
            defaultValue={props.sampleSize || ""}
            required={publish && (policy.shirt || !props.visible)}
          >
            <option value="">Size unknown</option>
            {sizes}
          </select>
          <span className="text-muted-foreground">
            This helps shoppers compare their choice with the sample. Set stock
            separately below.
          </span>
        </label>
      )}
      {!policy.shirt && props.images.length > 0 && selected && (
        <div className="space-y-3 border-t pt-3">
          <h3 className="font-medium">Photo colours and sizes</h3>
          <p className="text-muted-foreground">
            Tag each additional photograph with the colour and size shown. Save
            these changes before uploading more photos.
          </p>
          {props.images.map((image, i) => (
            <div className="flex gap-3 items-center" key={image._key}>
              <div className="relative w-16 aspect-[3/4] flex-none overflow-hidden rounded bg-zinc-100">
                {image.url && (
                  <Image
                    fill
                    src={image.url}
                    sizes="64px"
                    className="object-contain"
                    alt={`Photo ${i + 1}`}
                  />
                )}
              </div>
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                {i === 0 ? (
                  <span className="self-center">
                    Main colour · {selected.colour}
                    <input
                      type="hidden"
                      name={"photoMaterial." + image._key}
                      value=""
                    />
                  </span>
                ) : (
                  <label className="min-w-0 grid gap-1">
                    Colour in photo {i + 1}
                    <select
                      required
                      key={selected.id}
                      className={field}
                      name={"photoMaterial." + image._key}
                      defaultValue={
                        image.photoMaterialId &&
                        image.photoMaterialId !== selected.id
                          ? options.some((o) => o.id === image.photoMaterialId)
                            ? image.photoMaterialId
                            : ""
                          : selected.id
                      }
                    >
                      <option value="" disabled>
                        Choose colour
                      </option>
                      <option value={selected.id}>
                        Main colour · {selected.colour}
                      </option>
                      {options.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.colour}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {sized &&
                  (i === 0 ? (
                    <input
                      type="hidden"
                      name={"photoSize." + image._key}
                      value=""
                    />
                  ) : (
                    <label className="min-w-0 grid gap-1">
                      Size in photo {i + 1}
                      <select
                        className={field}
                        name={"photoSize." + image._key}
                        defaultValue={image.photoSize || ""}
                      >
                        <option value="">Main size</option>
                        {sizes}
                      </select>
                    </label>
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {!madeToOrder ? (
        <fieldset className="space-y-3 border-t pt-4">
          <legend className="font-semibold">
            {accessory ? "Finished accessories" : "Finished stock"}
          </legend>
          {!accessory && (
            <>
              {!policy.shirt && (
                <label className="flex gap-2 items-baseline">
                  <input
                    type="checkbox"
                    name="perSize"
                    checked={perSize}
                    onChange={(e) => track(e.target.checked)}
                  />
                  Track quantities by size
                </label>
              )}
              <p className="text-muted-foreground">
                {top
                  ? "Only tick sizes you have for this exact piece. For a one-off, tick one size and set stock to 1."
                  : "Tick the ready sizes. Additional sizes may be made from available fabric."}{" "}
                {perSize
                  ? "The quantities replace total stock."
                  : "The total is shared by the selected sizes."}
              </p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {ALPHA_SIZES.map((s) => (
                  <div key={s}>
                    <label className="flex min-h-10 items-center gap-2">
                      <input
                        type="checkbox"
                        name={"offer" + s}
                        required={publish && !activeSizes.length && s === "S"}
                        checked={activeSizes.includes(s)}
                        onChange={(e) =>
                          offer(
                            e.target.checked
                              ? [...activeSizes, s]
                              : activeSizes.filter((x) => x !== s),
                          )
                        }
                      />
                      {s}
                    </label>
                    {perSize && (
                      <input
                        type="number"
                        className={field}
                        min={0}
                        max={100000}
                        aria-label={s + " quantity"}
                        disabled={!activeSizes.includes(s)}
                        name={sizeKey(s)}
                        defaultValue={
                          props.sizeStock?.[sizeKey(s)] ??
                          (policy.shirt &&
                          !props.sizeStock &&
                          props.availableSizes?.length === 1 &&
                          props.availableSizes.includes(s)
                            ? (props.stock ?? 0)
                            : 0)
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
              {policy.shirt &&
                !props.sizeStock &&
                !!props.stock &&
                props.availableSizes?.length !== 1 && (
                  <p
                    role="alert"
                    className="text-amber-800 dark:text-amber-300"
                  >
                    Previous total · {props.stock}. Count each size before
                    saving. A zero quantity hides that size.
                  </p>
                )}
              {publish && activeSizes.length === 0 && (
                <p role="alert" className="text-amber-800 dark:text-amber-300">
                  Select a size to sell this piece or hide it in the shop.
                </p>
              )}
              {!policy.readyOnly && (
                <label className="flex gap-2">
                  <input
                    type="checkbox"
                    name="customOnly"
                    defaultChecked={props.customOnly}
                  />
                  Make this style to order only
                </label>
              )}
            </>
          )}
          {(accessory || !perSize) && (
            <label className="grid gap-1.5">
              Total finished units
              <input
                type="number"
                name="stock"
                className={field}
                min={0}
                max={100000}
                defaultValue={props.stock ?? 0}
                required
              />
            </label>
          )}
        </fieldset>
      ) : (
        <>
          <input type="hidden" name="stock" value={props.stock ?? 0} />
          <p>
            Yardage and the cost sheet below control availability. A zero cut
            disables that size.
          </p>
        </>
      )}
      {accessory && (
        <div className="space-y-3">
          <label className="flex gap-2 items-baseline">
            <input
              type="checkbox"
              name="customizationEnabled"
              checked={useRoll}
              onChange={(e) => setUseRoll(e.target.checked)}
            />
            Use fabric balances for available colours
          </label>
          {useRoll && (
            <label className="grid gap-1.5">
              Yards per accessory
              <input
                type="number"
                className={field}
                name="accessoryYards"
                min="0.11"
                max="21.87"
                step="0.01"
                defaultValue={props.accessoryYards}
                required
              />
            </label>
          )}
          <p className="text-muted-foreground">
            The retail price applies to every colour. Sold accessories go
            straight to packing. For the main colour, finished units sell first.
          </p>
        </div>
      )}
      {!top && rolls.length > 0 && (
        <div className="space-y-1">
          <p className="font-semibold">Fabric on hand</p>
          {rolls.map((m) => (
            <p
              key={m.id}
              className="flex justify-between gap-3 border-b py-1 tabular-nums"
            >
              <span>{m.colour}</span>
              <span>
                {m.yards ?? 0} yd {!accessory && !m.cost && " · missing cost"}
              </span>
            </p>
          ))}
        </div>
      )}
      {!policy.readyOnly && (
        <PiecePricing
          enabled={!!props.priceEnabled}
          requiredForSale={madeToOrder}
          initial={props.style || {}}
          options={rolls.flatMap((m) =>
            m.cost
              ? [
                  {
                    name: m.pattern + " / " + m.colour,
                    stockMeters: m.stockMeters,
                    stockYards: m.stockYards,
                    ...m.cost,
                  },
                ]
              : [],
          )}
        />
      )}
    </fieldset>
  );
}
