"use client";
import { useState } from "react";
import Image from "next/image";
import { garmentPolicy } from "@/lib/commerce/garment-policy";
import { ALPHA_SIZES, purchaseSizing } from "@/lib/sizing/garment-sizing";
import type { AdminProductImage } from "@/sanity/lib/admin-queries";

type Colour = {
  id: string;
  patternId: string;
  pattern: string;
  colour: string;
};
type Props = {
  categories: { _id: string; title: string; slug: string }[];
  categoryId?: string;
  visible: boolean;
  colours: Colour[];
  materialId?: string;
  sampleSize?: string | null;
  images: AdminProductImage[];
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
  const { singleFabric, top } = garmentPolicy(category);
  const sized = purchaseSizing(category) === "alpha";
  return (
    <fieldset className="min-w-0 space-y-4 text-sm">
      <legend className="sr-only">Listing and sample details</legend>
      <label className="flex items-center gap-2 font-medium">
        <input
          type="checkbox"
          name="catalogVisible"
          checked={publish}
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
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Choose category</option>
            {props.categories.map((c) => (
              <option value={c._id} key={c._id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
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
      </div>
      <p className="leading-relaxed text-muted-foreground">
        {!selected && (
          <>
            Select the exact fabric before publishing.{" "}
            <a href="/admin/fabrics" className="underline">
              Manage fabrics
            </a>{" "}
          </>
        )}
        {singleFabric &&
          "Tailoring offers only the available colours of this fabric. "}
        {top
          ? "Tops and corsets only need a letter size."
          : sized &&
            "Height is optional for ready pieces and required for tailoring."}
      </p>
      {sized && (
        <label className="grid gap-1.5">
          Size in the main photo
          <select
            className={field}
            name="sampleSize"
            defaultValue={props.sampleSize || ""}
            required={publish && singleFabric && !props.visible}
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
      {props.images.length > 0 && selected && (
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
    </fieldset>
  );
}
