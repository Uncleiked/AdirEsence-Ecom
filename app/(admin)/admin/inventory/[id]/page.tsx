import { ProductFabric } from "@/components/admin/ProductFabric";
import { PiecePricing } from "@/components/admin/PiecePricing";
import { costSheet } from "@/lib/commerce/costs";
import { fabricInventory } from "@/lib/commerce/inventory";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  deleteProductAndRedirect,
  removeProductImage,
  saveProductFromForm,
  uploadProductImage,
} from "@/sanity/lib/admin-actions";
import { getProductById } from "@/sanity/lib/admin-queries";

export const dynamic = "force-dynamic";

import {
  COLORS as colours,
  MATERIALS as fabrics,
} from "@/lib/constants/filters";
import { ALPHA_SIZES } from "@/lib/sizing/garment-sizing";
import { matchesOriginal } from "@/lib/customization/fabrics";
import { sizeKey } from "@/lib/commerce/stock";
import { client } from "@/sanity/lib/client";
const MATERIALS = fabrics.map((m) => m.value);
const COLORS = colours.map((c) => c.value);

interface ProductDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();

  const [costs, { materials }] = await Promise.all([
    costSheet([product._id]),
    fabricInventory(),
  ]);
  const style = costs.get(product._id);
  const photo = materials.find(
    (m) => m.enabled && m.pattern?.enabled && matchesOriginal(product, m),
  );
  const categories = await client.fetch<
    { _id: string; title: string; slug: string }[]
  >('*[_type=="category"]|order(title){_id,title,"slug":slug.current}');
  const saveAction = saveProductFromForm.bind(null, product._id);
  const deleteAction = deleteProductAndRedirect.bind(null, product._id);
  const uploadAction = uploadProductImage.bind(null, product._id);

  return (
    <div className="space-y-4 sm:space-y-6">
      <Link
        href="/admin/inventory"
        className="inline-flex items-center text-sm text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-200"
      >
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Inventory
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 sm:text-2xl">
            {product.name ?? "Untitled Product"}
          </h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {product.catalogVisible === false
              ? "Hidden from the shop. Set the fabric and category under Options, then tick Visible in shop."
              : "Visible in the shop."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {product.catalogVisible !== false && product.slug && (
            <Button asChild variant="outline">
              <Link href={`/shop/products/${product.slug}`} target="_blank">
                View product
                <ExternalLink className="h-4 w-4" />
              </Link>
            </Button>
          )}
          <details className="relative">
            <summary className="cursor-pointer py-2 px-3 text-sm text-rose-700">
              Delete…
            </summary>
            <form
              action={deleteAction}
              className="absolute left-0 sm:left-auto sm:right-0 top-full z-20 w-52 space-y-3 bg-background p-4 shadow-xl border rounded-lg text-sm"
            >
              <p>
                Permanent deletion can’t be undone. To hide the product, clear
                Visible in shop and save.
              </p>
              <input name="revision" type="hidden" value={product._rev} />
              <label className="block">
                <input name="confirmed" type="checkbox" required /> Confirm
                deletion
              </label>
              <Button type="submit" variant="destructive">
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
            </form>
          </details>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
        <form action={saveAction} className="min-w-0 space-y-6 lg:col-span-2">
          <input type="hidden" name="revision" value={product._rev} />
          <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-100">
              Basic Information
            </h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  name="name"
                  defaultValue={product.name ?? ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  name="slug"
                  defaultValue={product.slug ?? ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={product.description ?? ""}
                  rows={5}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-100">
              Pricing & Inventory
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="price">
                  Base price for ready stock (₦, 0 disables ready sales)
                </Label>
                <Input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={product.price ?? 0}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock">Total units or custom slots</Label>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  defaultValue={product.stock ?? 0}
                  required
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-100">
              Attributes
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="material">Fabric type</Label>
                <select
                  id="material"
                  name="material"
                  defaultValue={product.material ?? ""}
                  className="h-9 w-full rounded-md border border-zinc-200 bg-transparent px-3 text-sm dark:border-zinc-700"
                >
                  <option value="">Not specified</option>
                  {product.material &&
                    !MATERIALS.some((m) => m === product.material) && (
                      <option value={product.material}>
                        {product.material}
                      </option>
                    )}
                  {MATERIALS.map((material) => (
                    <option key={material} value={material}>
                      {material[0].toUpperCase() + material.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="color">Colour when unlinked</Label>
                <select
                  id="color"
                  name="color"
                  defaultValue={product.color ?? ""}
                  className="h-9 w-full rounded-md border border-zinc-200 bg-transparent px-3 text-sm dark:border-zinc-700"
                >
                  <option value="">Not specified</option>
                  {product.color &&
                    !COLORS.some((c) => c === product.color) && (
                      <option value={product.color}>{product.color}</option>
                    )}
                  {COLORS.map((color) => (
                    <option key={color} value={color}>
                      {color[0].toUpperCase() + color.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="dimensions">Dimensions</Label>
                <Input
                  id="dimensions"
                  name="dimensions"
                  defaultValue={product.dimensions ?? ""}
                  placeholder="e.g. Inside leg 80 cm"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            <h2 className="mb-4 font-semibold text-zinc-900 dark:text-zinc-100">
              Options
            </h2>
            <div className="space-y-4">
              <ProductFabric
                key={product._rev}
                categories={categories}
                categoryId={product.categoryId}
                visible={product.catalogVisible !== false}
                sampleSize={
                  product.images?.[0]?.photoSize || product.sampleSize
                }
                materialId={photo?._id}
                images={product.images || []}
                colours={materials.flatMap((m) =>
                  m.enabled && m.pattern?.enabled
                    ? [
                        {
                          id: m._id,
                          patternId: m.pattern._id,
                          pattern: m.pattern.name,
                          colour: m.colorName,
                        },
                      ]
                    : [],
                )}
              />
              <label className="block">
                <input
                  type="checkbox"
                  defaultChecked={!!product.customOnly}
                  name="customOnly"
                />{" "}
                Made to order
              </label>
              <label className="block">
                <input
                  type="checkbox"
                  defaultChecked={!!product.openOrders}
                  name="openOrders"
                />{" "}
                Accept made-to-order pieces without a slot limit. Per-size stock
                overrides this.
              </label>
              <PiecePricing
                enabled={!!product.customizationEnabled}
                initial={{
                  yards:
                    style?.yards ??
                    (product.fabricRequiredMeters
                      ? Number(
                          (product.fabricRequiredMeters / 0.9144).toFixed(2),
                        )
                      : undefined),
                  cuts: style?.cuts,
                  tailoring: style?.tailoring ?? undefined,
                  packaging: style?.packaging ?? undefined,
                  profit: style?.profit ?? undefined,
                }}
                options={materials.flatMap((m) =>
                  m.enabled &&
                  m.pattern?.enabled &&
                  m.bundleYards &&
                  m.bundlePrice
                    ? [
                        {
                          name: m.pattern.name + " / " + m.colorName,
                          bundlePrice: m.bundlePrice,
                          bundleYards: m.bundleYards,
                        },
                      ]
                    : [],
                )}
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  Weight per piece (g)
                  <Input
                    name="shippingGrams"
                    type="number"
                    min="1"
                    max="50000"
                    defaultValue={product.shippingGrams ?? ""}
                    placeholder="Without packaging"
                  />
                </label>
                <label>
                  Customs HS code
                  <Input
                    name="hsCode"
                    pattern="[0-9]{4}([0-9]{2})?"
                    defaultValue={product.hsCode ?? ""}
                    placeholder="4 or 6 digits"
                  />
                </label>
              </div>
              <label className="grid gap-1">
                Fit notes
                <Textarea
                  name="sizeAndFit"
                  defaultValue={product.sizeAndFit ?? ""}
                />
              </label>
              <fieldset className="space-y-3 border-y py-4">
                <legend className="font-medium">Sizes for this colour</legend>
                <p className="text-sm">
                  Tick the sizes you have ready or offer at the original price.
                  Other sizes need a priced cut and available cloth. For ties
                  and other one-size pieces, leave all sizes ticked and use
                  total stock.
                </p>
                <label className="block">
                  <input
                    type="checkbox"
                    name="perSize"
                    defaultChecked={!!product.sizeStock}
                  />{" "}
                  Track quantities by size. Their sum replaces the total for the
                  photographed piece. Alternative fabrics use their own metre
                  balances.
                </label>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {ALPHA_SIZES.map((s) => (
                    <div key={s}>
                      <label>
                        <input
                          name={"offer" + s}
                          type="checkbox"
                          defaultChecked={
                            !product.availableSizes ||
                            product.availableSizes.includes(s)
                          }
                        />{" "}
                        {s}
                      </label>
                      <Input
                        type="number"
                        min="0"
                        aria-label={s + " quantity"}
                        name={sizeKey(s)}
                        defaultValue={product.sizeStock?.[sizeKey(s)] ?? 0}
                      />
                    </div>
                  ))}
                </div>
              </fieldset>
              <label className="flex items-center justify-between gap-4">
                <span>
                  <span className="block font-medium text-zinc-900 dark:text-zinc-100">
                    Featured Product
                  </span>
                  <span className="text-sm text-zinc-500">
                    Show on homepage and promotions
                  </span>
                </span>
                <input
                  type="checkbox"
                  name="featured"
                  defaultChecked={product.featured ?? false}
                  className="h-5 w-5 accent-zinc-900"
                />
              </label>
            </div>
          </section>

          <Button type="submit" size="lg">
            Save product
          </Button>
        </form>

        <aside className="space-y-6">
          <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
              Product Images
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {product.images?.map((image) => (
                <div key={image._key} className="space-y-2">
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
                    {image.url && (
                      <Image
                        src={image.url}
                        alt={product.name ?? "Product image"}
                        fill
                        className="object-cover"
                        sizes="160px"
                      />
                    )}
                  </div>
                  <form
                    action={removeProductImage.bind(
                      null,
                      product._id,
                      image._key,
                    )}
                  >
                    <Button
                      type="submit"
                      size="sm"
                      variant="outline"
                      className="w-full"
                    >
                      Remove
                    </Button>
                  </form>
                </div>
              ))}
            </div>
            <form action={uploadAction} className="mt-4 space-y-3">
              <Input name="image" type="file" accept="image/*" required />
              <Button type="submit" variant="outline" className="w-full">
                <Upload className="h-4 w-4" />
                Upload image
              </Button>
            </form>
          </section>

          <section className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:p-6">
            <h2 className="font-semibold text-zinc-900 dark:text-zinc-100">
              Advanced Editing
            </h2>
            <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
              Categories and schema-level fields remain available in Sanity
              Studio. Studio uses Sanity membership authentication separately
              from Clerk.
            </p>
            <Link
              href={`/studio/structure/product;${product._id}`}
              target="_blank"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-zinc-900 hover:text-zinc-600 dark:text-zinc-100"
            >
              Open Sanity Studio
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
