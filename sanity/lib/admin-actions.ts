"use server";

import { FormInputError } from "@/lib/commerce/action-feedback";
import { checkoutAddressSchema } from "@/lib/validation/checkout";
import { costDocument, costSheet } from "@/lib/commerce/costs";
import { styleFromForm, cutCm } from "@/lib/commerce/pricing";
import { ALPHA_SIZES } from "@/lib/sizing/garment-sizing";
import {
  colourModes,
  fitProfiles,
  garmentPolicy,
} from "@/lib/commerce/garment-policy";
import { COLORS } from "@/lib/constants/filters";
import { shirtStockIssue } from "@/lib/commerce/shirt-stock";
import { sizeKey } from "@/lib/commerce/stock";

import { writeClient } from "./client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdminAccess } from "./auth";

const SANITY_DOCUMENT_ID_PATTERN = /^[A-Za-z0-9_.-]{1,128}$/;
const SANITY_ARRAY_KEY_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

function assertDocumentId(id: string) {
  if (!SANITY_DOCUMENT_ID_PATTERN.test(id)) {
    throw new FormInputError("Invalid Sanity document ID");
  }
}

function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function formNumber(formData: FormData, name: string): number {
  return Number(formText(formData, name));
}

async function productPhoto(form: FormData) {
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0 || file.size > 8 * 1024 * 1024)
    throw new FormInputError("Choose a JPG, PNG or WebP photo up to 8 MB.");
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const starts = (pattern: number[], offset = 0) =>
    pattern.every((b, i) => bytes[offset + i] === b);
  if (!(
    (file.type === "image/jpeg" && starts([255, 216, 255])) ||
    (file.type === "image/png" && starts([137, 80, 78, 71, 13, 10, 26, 10])) ||
    (file.type === "image/webp" &&
      starts([82, 73, 70, 70]) &&
      starts([87, 69, 66, 80], 8))
  ))
    throw new FormInputError("Choose a valid JPG, PNG or WebP photo.");
  return file;
}

export async function createProductAndRedirect() {
  await requireAdminAccess();

  const id = crypto.randomUUID();
  await writeClient.create({
    _id: id,
    _type: "product",
    name: "Untitled Product",
    slug: { _type: "slug", current: `product-${id.slice(0, 8)}` },
    price: null,
    catalogVisible: false,
    stock: 0,
    featured: false,
    assemblyRequired: false,
  });
  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  redirect(`/admin/inventory/${id}`);
}

function sizeInPhoto(form: FormData, field: string) {
  const size = formText(form, field);
  if (size && !ALPHA_SIZES.some((s) => s === size))
    throw new FormInputError("Choose a photo size from S to 5XL.");
  return size || null;
}
type ProductImage = {
  asset?: { _ref?: string };
  _key: string;
  photoMaterial?: { _ref: string } | null;
  photoSize?: string | null;
};

// Only update tags on images in this revision. Preserve the asset, crop,
// alt text, hotspot and any other image fields stored by Studio.
async function taggedImages(
  images: ProductImage[],
  form: FormData,
  patternId: string,
  originalId: string,
) {
  const ids = new Set<string>();
  const updated = images.map((image, i) => {
    const colourKey = "photoMaterial." + image._key;
    const sizeKey = "photoSize." + image._key;
    if (!form.has(colourKey))
      throw new FormInputError(
        "Check the colour for each photo and save again.",
      );
    const tag = formText(form, colourKey);
    const id = tag === originalId ? "" : tag;
    if (id) {
      if (!i)
        throw new FormInputError("Use the main colour for the first photo.");
      assertDocumentId(id);
      ids.add(id);
    }
    return {
      ...image,
      photoMaterial: id ? { _type: "reference", _ref: id } : null,
      ...(form.has(sizeKey) ? { photoSize: sizeInPhoto(form, sizeKey) } : {}),
    };
  });
  if (ids.size) {
    const count = await writeClient.fetch<number>(
      'count(*[_type=="fabricMaterial" && _id in $ids && enabled && pattern._ref==$patternId && pattern->enabled])',
      { ids: [...ids], patternId },
      { cache: "no-store" },
    );
    if (count !== ids.size)
      throw new FormInputError("Choose photo colours of the listed fabric.");
  }
  return updated;
}

export async function saveProductFromForm(id: string, formData: FormData) {
  await requireAdminAccess();
  assertDocumentId(id);

  const name = formText(formData, "name");
  const requestedSlug = formText(formData, "slug") || name;
  const slug = requestedSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const price = formNumber(formData, "price");
  const categoryId = formText(formData, "categoryId");
  const category = categoryId
    ? await writeClient.fetch<{ slug: string } | null>(
        '*[_type=="category" && _id==$categoryId][0]{"slug":slug.current}',
        { categoryId },
        { cache: "no-store" },
      )
    : null;

  const policy = garmentPolicy(category);
  const perSize =
    !policy.madeToOrder &&
    !policy.accessory &&
    (policy.shirt || formData.get("perSize") === "on");
  const colourMode = policy.shirt
    ? "options"
    : formText(formData, "colourMode");
  const fitProfile = formText(formData, "fitProfile");
  if (
    !colourModes.some((m) => m === colourMode) ||
    (fitProfile && !fitProfiles.some((f) => f === fitProfile))
  )
    throw new FormInputError("Check the design and fit options.");
  const sizes = ALPHA_SIZES.filter((s) => formData.has("offer" + s));
  const sizeStock = Object.fromEntries(
    ALPHA_SIZES.map((s) => [
      sizeKey(s),
      sizes.includes(s) ? formNumber(formData, sizeKey(s)) : 0,
    ]),
  );
  const stock = perSize
    ? Object.values(sizeStock).reduce((a, b) => a + b, 0)
    : formNumber(formData, "stock");
  const enabled = !policy.top && formData.has("customizationEnabled");
  const hasCosts = [
    "yards",
    "tailoring",
    "packaging",
    "profit",
    "marginPercent",
    ...ALPHA_SIZES.map((s) => "cut" + s),
  ].some((k) => formText(formData, k) !== "");
  const readyCost = formText(formData, "readyUnitCost")
    ? formNumber(formData, "readyUnitCost")
    : null;
  if (
    readyCost != null &&
    (!Number.isSafeInteger(readyCost) ||
      readyCost < 0 ||
      readyCost > 100_000_000)
  )
    throw new FormInputError("Enter a valid whole-naira cost for ready stock.");
  const previous =
    formData.has("readyUnitCost") ||
    (formData.has("marginPercent") && !formText(formData, "marginPercent"))
      ? (await costSheet([id])).get(id)
      : undefined;
  const style =
    !policy.accessory && enabled && hasCosts
      ? styleFromForm(
          formData,
          previous?.marginPercent == null ? previous?.profit : undefined,
        )
      : undefined;
  const source = policy.shirt
    ? "unlink"
    : formText(formData, "originalMaterial");
  const publish = formData.has("catalogVisible");
  const sampleSize = sizeInPhoto(formData, "sampleSize");
  if (publish && !policy.shirt && (!source || source === "unlink"))
    throw new FormInputError(
      "Select the fabric and colour in the main photo before publishing.",
    );
  let photo = {};
  let patternId: string | undefined;
  if (source === "unlink")
    photo = {
      originalMaterial: null,
      previewPattern: null,
      originalColorHex: null,
    };
  else if (source) {
    assertDocumentId(source);
    const material = await writeClient.fetch<{
      patternId: string;
      colorHex: string;
      colorName: string;
    } | null>(
      '*[_type=="fabricMaterial"&&_id==$source&&enabled&&pattern->enabled][0]{"patternId":pattern._ref,colorName,colorHex}',
      { source },
      { cache: "no-store" },
    );
    if (
      !material?.patternId ||
      !material.colorName ||
      !/^#[a-f0-9]{6}$/i.test(material.colorHex)
    )
      throw new FormInputError("Choose an active fabric and colour.");
    patternId = material.patternId;
    photo = {
      originalMaterial: { _type: "reference", _ref: source },
      previewPattern: { _type: "reference", _ref: material.patternId },
      originalColorHex: material.colorHex,
      color: material.colorName.toLowerCase(),
    };
  }
  const accessoryYards = formNumber(formData, "accessoryYards");
  if (
    policy.accessory &&
    enabled &&
    (!Number.isFinite(accessoryYards) ||
      accessoryYards < 0.11 ||
      accessoryYards > 21.87)
  )
    throw new FormInputError(
      "Enter the yardage for one accessory or turn off fabric inventory.",
    );
  const meters =
    policy.accessory && enabled
      ? cutCm(accessoryYards) / 100
      : style
        ? cutCm(style.yards) / 100
        : 0;
  const mass = Number(formText(formData, "shippingGrams"));
  const hs = formText(formData, "hsCode");
  if (
    !Number.isInteger(mass) ||
    mass < 0 ||
    mass > 50000 ||
    (hs && !/^\d{4}(\d{2})?$/.test(hs))
  )
    throw new FormInputError("Check the shipping weight and customs code");

  if (publish && !policy.accessory && !policy.madeToOrder && !sizes.length)
    throw new FormInputError("Select at least one size before publishing.");
  const rev = formText(formData, "revision");
  if (
    !rev ||
    ![stock, ...Object.values(sizeStock)].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 100000,
    ) ||
    meters < 0 ||
    meters > 20 ||
    !Number.isInteger(price) ||
    price > 100_000_000
  )
    throw new FormInputError("Invalid stock, consumption or price");
  if ((publish || categoryId) && !category?.slug)
    throw new FormInputError("Choose a category.");
  const current = await writeClient.getDocument<{
    _type: string;
    catalogVisible?: boolean;
    images?: ProductImage[];
    stock?: number;
    sizeStock?: Record<string, number> | null;
    shirtOriginal?: { _ref: string };
    category?: { _ref: string };
    color?: string;
  }>(id);
  if (current?._type !== "product")
    throw new FormInputError("Product unavailable.");
  if (current._rev !== rev)
    throw new FormInputError(
      "This product changed. Copy your edits, then reload to check its latest prices and stock.",
    );
  if (
    publish &&
    (current.catalogVisible === false || policy.shirt) &&
    !policy.accessory &&
    !sampleSize
  ) {
    throw new FormInputError(
      "Select the size in the main photo before publishing.",
    );
  }
  // Hiding an uncounted legacy shirt must preserve its old total for the stocktake.
  const pendingCount =
    policy.shirt && !publish && !sizes.length && !current.sizeStock;
  const color = formText(formData, "color").toLowerCase();
  if (
    current.shirtOriginal &&
    (!policy.shirt ||
      categoryId !== current.category?._ref ||
      color !== current.color)
  )
    throw new FormInputError(
      "Each shirt colour keeps its original category and colour. Add a new colour instead.",
    );
  if (
    current.category?._ref &&
    categoryId !== current.category._ref &&
    (await writeClient.fetch<number>(
      'count(*[_type=="product" && shirtOriginal._ref==$id])',
      { id },
      { cache: "no-store" },
    ))
  )
    throw new FormInputError(
      "Keep the original shirt in the same category as its colours.",
    );
  if (
    policy.shirt &&
    !current.shirtOriginal &&
    color &&
    current.color !== color &&
    (await writeClient.fetch<number>(
      'count(*[_type=="product" && shirtOriginal._ref==$id && color==$color])',
      { id, color },
      { cache: "no-store" },
    ))
  )
    throw new FormInputError(
      "This colour already has a shirt listing. Edit that listing instead.",
    );
  if (policy.shirt && publish) {
    const issue = shirtStockIssue({ stock, sizeStock, availableSizes: sizes });
    if (issue) throw new FormInputError(issue);
    if (
      !current.images?.[0]?.asset?._ref ||
      current.images.some((image) => image.photoMaterial?._ref)
    )
      throw new FormInputError(
        "Upload photos of this colour only and remove any photos tagged to another fabric.",
      );
    if (!price)
      throw new FormInputError("Enter a retail price for this shirt.");
    if (
      current.shirtOriginal &&
      (await writeClient.fetch<boolean>(
        "$photo in *[_id==$id][0].images[].asset._ref",
        { photo: current.images[0].asset._ref, id: current.shirtOriginal._ref },
        { cache: "no-store" },
      ))
    )
      throw new FormInputError(
        "Use the photo of this colour, separate from the original shirt.",
      );
  }
  const images =
    patternId && current.images?.length
      ? await taggedImages(current.images, formData, patternId, source)
      : undefined;

  if (!name || name.length > 200 || !slug || slug.length > 200 || price < 0) {
    throw new FormInputError(
      "Use a name and slug up to 200 characters and a non-negative price.",
    );
  }

  const tx = writeClient.transaction();
  tx.patch(id, (p) =>
    p.ifRevisionId(rev).set({
      shippingGrams: mass || null,
      hsCode: hs || null,
      name,
      ...(categoryId
        ? { category: { _type: "reference", _ref: categoryId } }
        : {}),
      catalogVisible: publish,
      ...(formData.has("sampleSize") ? { sampleSize } : {}),
      ...(images ? { images } : {}),
      sizeStock: perSize && !pendingCount ? sizeStock : null,
      availableSizes: policy.accessory || policy.madeToOrder ? null : sizes,
      colourMode,
      fitProfile: fitProfile || null,
      customOnly:
        policy.madeToOrder || (!policy.readyOnly && formData.has("customOnly")),
      openOrders:
        !policy.readyOnly &&
        !policy.madeToOrder &&
        formData.has("customOnly") &&
        formData.has("openOrders") &&
        !perSize,
      customizationEnabled: enabled,
      ...(enabled && meters ? { fabricRequiredMeters: meters } : {}),
      slug: { _type: "slug", current: slug },
      description: formText(formData, "description"),
      price: price || null,
      stock: pendingCount ? (current.stock ?? 0) : stock,
      material:
        formText(formData, "material") || (policy.shirt ? "cotton" : null),
      color: color || (policy.shirt ? "multicolour" : null),
      ...photo,
      ...(formData.has("dimensions")
        ? { dimensions: formText(formData, "dimensions") }
        : {}),
      featured: formData.get("featured") === "on",
      sizeAndFit: formText(formData, "sizeAndFit"),
    }),
  );
  if (
    style ||
    (formData.has("readyUnitCost") &&
      (readyCost != null || previous?.readyUnitCost != null))
  ) {
    tx.createOrReplace(
      costDocument(id, {
        ...(style ?? previous),
        readyUnitCost: formData.has("readyUnitCost")
          ? readyCost
          : (previous?.readyUnitCost ?? null),
      }),
    );
  }
  await tx.commit({ visibility: "sync" });

  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  revalidatePath(`/admin/inventory/${id}`);
  revalidatePath(`/shop/products/${slug}`);
  revalidatePath("/insights");
  revalidatePath("/sitemap.xml");
  revalidatePath("/shop");
}

export async function deleteProductAndRedirect(id: string, form: FormData) {
  await requireAdminAccess();
  assertDocumentId(id);

  const doc = await writeClient.getDocument(id);
  if (
    !form.has("confirmed") ||
    doc?._type !== "product" ||
    doc._rev !== formText(form, "revision")
  )
    throw new FormInputError(
      "Check the product revision and confirm deletion.",
    );
  await writeClient.delete(id);
  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  redirect("/admin/inventory");
}

// One finished SKU per dye. A new colour remains hidden until the admin has
// checked its photographs and counts. Never copy stock or photos from the parent.
export async function createShirtColour(id: string, form: FormData) {
  await requireAdminAccess();
  assertDocumentId(id);
  const source = await writeClient.fetch<{
    _rev: string;
    name: string;
    slug: string;
    categoryId: string;
    categorySlug: string;
    shirtOriginalId?: string;
    color?: string;
    price?: number;
    material?: string;
    description?: string;
    fitProfile?: string;
    shippingGrams?: number;
    hsCode?: string;
    sizeAndFit?: string;
    careInstructions?: string;
    colours: string[];
    photos: string[];
  } | null>(
    `*[_type=="product" && _id==$id][0]{
    _rev,name,"slug":slug.current,"categoryId":category._ref,"categorySlug":category->slug.current,
    "shirtOriginalId":shirtOriginal._ref,color,price,material,description,fitProfile,shippingGrams,hsCode,sizeAndFit,careInstructions,
    "colours":*[_type=="product" && shirtOriginal._ref==^._id].color,"photos":images[].asset._ref
  }`,
    { id },
    { cache: "no-store" },
  );
  const colour = COLORS.find(
    (c) => c.value === formText(form, "colour") && c.value !== "multicolour",
  );
  const size = sizeInPhoto(form, "size");
  const count = formNumber(form, "quantity");
  if (
    !source ||
    source._rev !== formText(form, "revision") ||
    !source.slug ||
    !source.name ||
    !garmentPolicy({ slug: source.categorySlug }).shirt ||
    source.shirtOriginalId
  )
    throw new FormInputError(
      "Open the latest version of the original shirt to add a colour.",
    );
  if (
    !colour ||
    colour.value === source.color ||
    source.colours?.includes(colour.value) ||
    !size ||
    !Number.isInteger(count) ||
    count < 0 ||
    count > 100000
  )
    throw new FormInputError(
      "Choose an unused shirt colour, a size and the quantity.",
    );
  const file = await productPhoto(form);
  const asset = await writeClient.assets.upload("image", file, {
    filename: file.name,
  });
  if (source.photos?.includes(asset._id))
    throw new FormInputError("Use a new photo of this colour.");
  const key = crypto.randomUUID();
  const name = source.name + " · " + colour.label;
  const slug = source.slug + "-" + colour.value + "-" + key.slice(0, 8);
  await writeClient
    .transaction()
    .patch(id, (p) =>
      p.ifRevisionId(source._rev).set({ colourMode: "options" }),
    )
    .create({
      _type: "product",
      _id: key,
      name,
      slug: { _type: "slug", current: slug },
      category: { _type: "reference", _ref: source.categoryId },
      shirtOriginal: { _type: "reference", _ref: id },
      images: [
        {
          _type: "image",
          _key: crypto.randomUUID(),
          asset: { _type: "reference", _ref: asset._id },
          alt: name,
        },
      ],
      color: colour.value,
      colourMode: "options",
      sampleSize: size,
      availableSizes: [size],
      stock: count,
      sizeStock: { [sizeKey(size)]: count },
      catalogVisible: false,
      customizationEnabled: false,
      customOnly: false,
      price: source.price ?? null,
      material: source.material || "cotton",
      description: source.description,
      shippingGrams: source.shippingGrams,
      hsCode: source.hsCode,
      fitProfile: source.fitProfile,
      sizeAndFit: source.sizeAndFit,
      careInstructions: source.careInstructions,
    })
    .commit({ visibility: "sync" });
  revalidatePath("/admin/inventory");
  revalidatePath("/admin/inventory/" + id);
  redirect("/admin/inventory/" + key);
}

export async function uploadProductImage(id: string, formData: FormData) {
  await requireAdminAccess();
  assertDocumentId(id);

  const file = await productPhoto(formData);
  const target = await writeClient.getDocument(id);
  if (target?._type !== "product" || !target._rev)
    throw new FormInputError("Product unavailable.");
  const asset = await writeClient.assets.upload("image", file, {
    filename: file.name,
  });
  await writeClient
    .patch(id)
    .ifRevisionId(target._rev)
    .setIfMissing({ images: [] })
    .append("images", [
      {
        _key: crypto.randomUUID(),
        _type: "image",
        asset: { _type: "reference", _ref: asset._id },
      },
    ])
    .commit();

  revalidatePath("/admin/inventory");
  revalidatePath(`/admin/inventory/${id}`);
}

export async function removeProductImage(id: string, imageKey: string) {
  await requireAdminAccess();
  assertDocumentId(id);
  if (!SANITY_ARRAY_KEY_PATTERN.test(imageKey)) {
    throw new FormInputError("Invalid image key");
  }

  const product = await writeClient.fetch<{
    _rev: string;
    visible: boolean;
    slug: string;
    keys: string[];
  } | null>(
    '*[_type=="product" && _id==$id][0]{_rev,"visible":catalogVisible!=false,"slug":category->slug.current,"keys":images[]._key}',
    { id },
    { cache: "no-store" },
  );
  if (!product?.keys?.includes(imageKey))
    throw new FormInputError("Reload to check the photos.");
  if (
    product.visible &&
    garmentPolicy({ slug: product.slug }).shirt &&
    product.keys.length === 1
  )
    throw new FormInputError("Hide this colour or upload its new photo first.");
  await writeClient
    .patch(id)
    .ifRevisionId(product._rev)
    .unset([`images[_key == "${imageKey}"]`])
    .commit();
  revalidatePath("/admin/inventory");
  revalidatePath(`/admin/inventory/${id}`);
}

export async function updateOrderAddressFromForm(
  id: string,
  formData: FormData,
) {
  await requireAdminAccess();
  assertDocumentId(id);

  const current = await writeClient.getDocument<{
    terminalShipmentId?: string;
    deliveryBill?: unknown;
    deliveryChoice?: string;
    deliveryPaymentId?: string;
  }>(id);
  if (current?.deliveryChoice === "rider")
    throw new FormInputError("This buyer is arranging collection directly.");
  if (current?.deliveryBill || current?.deliveryPaymentId)
    throw new FormInputError(
      "This address is locked for a delivery quote. Withdraw an unpaid quote before editing.",
    );
  if (current?._type !== "order" || current.terminalShipmentId)
    throw new FormInputError("Address cannot be changed after booking.");
  if (!current._rev || current._rev !== formText(formData, "rev"))
    throw new FormInputError(
      "Order changed. Reload before editing the address.",
    );
  const address = checkoutAddressSchema
    .omit({ email: true, dropoff: true })
    .parse(
      Object.fromEntries(
        [
          "name",
          "line1",
          "line2",
          "city",
          "state",
          "postcode",
          "country",
          "phone",
        ].map((k) => [k, formText(formData, k)]),
      ),
    );
  await writeClient
    .patch(id)
    .ifRevisionId(formText(formData, "rev"))
    .unset(["address.dropoff", "courierBatch"])
    .set({
      "address.name": address.name,
      "address.line1": address.line1,
      "address.line2": address.line2,
      "address.city": address.city,
      "address.state": address.state,
      "address.postcode": address.postcode,
      "address.country": address.country,
      "address.phone": address.phone,
    })
    .commit();

  revalidatePath(`/admin/orders/${id}`);
}
