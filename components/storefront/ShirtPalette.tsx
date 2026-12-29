"use client";
import Link from "next/link";
import Image from "next/image";
import { shirtLabel } from "@/lib/customization/purchase";
import { originalCapacity, listedSizes } from "@/lib/customization/fabrics";
import type { PhotoProduct } from "@/lib/customization/photos";

export function ShirtPalette({ product }: { product: PhotoProduct }) {
  const current = { ...product, imageUrl: product.images?.[0]?.asset?.url };
  const root = product.shirtOriginalId || product._id;
  const choices = [current, ...(product.shirtColours || [])].sort(
    (a, b) => Number(b._id === root) - Number(a._id === root),
  );
  return (
    <section className="my-5 border-y py-4 text-sm" aria-label="Shirt colours">
      <h2 className="font-medium">
        Colour <span className="ml-2 font-normal">{shirtLabel(product)}</span>
      </h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {choices.map((other) => {
          const p = { ...other, category: product.category };
          const selected = p._id === product._id;
          const available = !!p.slug && !!p.imageUrl && originalCapacity(p) > 0;
          const label = shirtLabel(p);
          const body = (
            <>
              {p.imageUrl && (
                <Image
                  src={p.imageUrl}
                  width={64}
                  height={80}
                  alt=""
                  className="h-16 w-12 sm:h-20 sm:w-16 shrink-0 rounded-sm object-contain bg-muted/40"
                />
              )}
              <span className="flex min-w-0 flex-col gap-1">
                <strong className="font-medium">{label}</strong>
                <span className="text-xs leading-4 text-muted-foreground">
                  {available ? listedSizes(p).join(" · ") : "Not available"}
                </span>
              </span>
            </>
          );
          const base =
            "flex min-w-0 basis-36 grow items-center gap-2 rounded-md border p-1.5 text-sm max-w-full sm:max-w-[15rem]";
          return selected || !available ? (
            <span
              key={p._id}
              aria-current={selected ? "page" : undefined}
              aria-disabled={!available || undefined}
              className={
                base +
                (selected
                  ? " border-brand-green ring-1 ring-brand-green"
                  : " opacity-70")
              }
            >
              {body}
            </span>
          ) : (
            <Link
              key={p._id}
              href={"/shop/products/" + p.slug + "#piece-gallery"}
              className={
                base +
                " hover:border-brand-green focus-visible:outline-2 focus-visible:outline-offset-4"
              }
            >
              {body}
            </Link>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Each colour shows the actual shirt and its available sizes. Hand-dyed
        patterns can differ between pieces.
      </p>
    </section>
  );
}
