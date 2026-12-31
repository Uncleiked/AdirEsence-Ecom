import { FeedbackForm } from "@/components/admin/FeedbackForm";
import Link from "next/link";
import Image from "next/image";
import { COLORS } from "@/lib/constants/filters";
import { ALPHA_SIZES } from "@/lib/sizing/garment-sizing";
import { createShirtColour } from "@/sanity/lib/admin-actions";
import type { AdminProductDetail } from "@/sanity/lib/admin-queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ShirtColours({ product: p }: { product: AdminProductDetail }) {
  const linked = p.shirtColours ?? [];
  const colours = COLORS.filter(
    (c) =>
      c.value !== "multicolour" &&
      c.value !== p.color &&
      !linked.some((other) => other.color === c.value),
  );
  return (
    <section className="min-w-0 space-y-4 rounded-xl border p-4 text-sm sm:p-6">
      <h2 className="font-semibold">Shirt colours</h2>
      {p.shirtOriginalId ? (
        <p>
          Edit this colour’s photos and stock here.{" "}
          <Link
            className="underline"
            href={"/admin/inventory/" + p.shirtOriginalId}
          >
            Open the original to add colours
          </Link>
          .
        </p>
      ) : (
        <p>
          Save your changes first. Each colour has its own photo, sizes and
          stock. Hide a colour to withdraw it or set its quantities to zero to
          show it as unavailable.
        </p>
      )}
      {linked.map((other) => (
        <Link
          key={other._id}
          className="flex items-center gap-3 border-b pb-3 hover:underline"
          href={"/admin/inventory/" + other._id}
        >
          {other.imageUrl && (
            <Image
              width={44}
              height={56}
              src={other.imageUrl}
              className="h-14 w-11 rounded object-cover"
              alt=""
            />
          )}
          <span className="min-w-0 break-words">
            {other.name}
            <span className="block text-xs text-muted-foreground">
              {other.catalogVisible === false ? "Hidden" : "Visible"} ·{" "}
              {other.stock ?? 0} left
            </span>
          </span>
        </Link>
      ))}
      {!p.shirtOriginalId && !!colours.length && (
        <FeedbackForm
          success="Shirt colour created."
          action={createShirtColour.bind(null, p._id)}
          className="grid min-w-0 gap-3"
        >
          <input type="hidden" name="revision" value={p._rev} />
          <label className="grid gap-1.5">
            New colour
            <select
              required
              name="colour"
              className="w-full rounded-md border bg-background p-2"
              defaultValue=""
            >
              <option value="" disabled>
                Choose colour
              </option>
              {colours.map((c) => (
                <option value={c.value} key={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid min-w-0 gap-1.5">
            Photo of this colour
            <Input
              type="file"
              name="image"
              required
              accept="image/jpeg,image/png,image/webp"
            />
            <span className="text-xs text-muted-foreground">
              JPG, PNG or WebP up to 8 MB
            </span>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1.5">
              Size shown
              <select
                className="rounded-md border bg-background px-2"
                name="size"
                defaultValue=""
                required
              >
                <option value="" disabled>
                  Size
                </option>
                {ALPHA_SIZES.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1.5">
              Quantity
              <Input
                required
                type="number"
                min={0}
                max={100000}
                name="quantity"
                defaultValue={1}
              />
            </label>
          </div>
          <Button variant="outline" type="submit">
            Create hidden colour
          </Button>
          <p className="text-xs text-muted-foreground">
            Review the copied price, add more sizes if needed, then tick Visible
            in shop and save.
          </p>
        </FeedbackForm>
      )}
    </section>
  );
}
