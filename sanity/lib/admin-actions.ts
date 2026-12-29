"use server";

import { costDocument } from "@/lib/commerce/costs";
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
    throw new Error("Invalid Sanity document ID");
  }
}

function formText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function formNumber(formData: FormData, name: string): number {
  const value = Number(formText(formData, name));
  return Number.isFinite(value) ? value : 0;
}

export async function updateProductStock(id: string, newStock: number) {
  await requireAdminAccess();

  try {
    await writeClient.patch(id).set({ stock: newStock }).commit();
    revalidatePath("/admin/inventory");
    revalidatePath(`/admin/inventory/${id}`);
    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Failed to update stock:", error);
    return { success: false, error: "Failed to update stock" };
  }
}

export async function updateProductPrice(id: string, newPrice: number) {
  await requireAdminAccess();

  try {
    await writeClient.patch(id).set({ price: newPrice }).commit();
    revalidatePath("/admin/inventory");
    revalidatePath(`/admin/inventory/${id}`);
    return { success: true };
  } catch (error) {
    console.error("Failed to update price:", error);
    return { success: false, error: "Failed to update price" };
  }
}

export async function toggleProductFeatured(id: string, isFeatured: boolean) {
  await requireAdminAccess();

  try {
    await writeClient.patch(id).set({ featured: isFeatured }).commit();
    revalidatePath("/admin/inventory");
    revalidatePath(`/admin/inventory/${id}`);
    return { success: true };
  } catch (error) {
    console.error("Failed to toggle featured status:", error);
    return { success: false, error: "Failed to toggle featured status" };
  }
}

export async function updateProductBase(
  id: string,
  data: Record<string, unknown>,
) {
  await requireAdminAccess();

  try {
    if (id === "new") {
      // New products start hidden until their category and fabric are verified.
      const newDoc = {
        ...data,
        _type: "product",
        catalogVisible: false,
      };
      const result = await writeClient.create(newDoc);
      revalidatePath("/admin/inventory");
      return { success: true, id: result._id };
    }

    // Update existing product
    await writeClient.patch(id).set(data).commit();
    revalidatePath("/admin/inventory");
    revalidatePath(`/admin/inventory/${id}`);
    return { success: true };
  } catch (error) {
    console.error("Failed to update product:", error);
    return { success: false, error: "Failed to update product" };
  }
}

export async function updateProductImages(id: string, images: unknown[]) {
  await requireAdminAccess();

  try {
    if (id === "new") return { success: true }; // Handled by create
    await writeClient.patch(id).set({ images }).commit();
    revalidatePath(`/admin/inventory/${id}`);
    return { success: true };
  } catch (error) {
    console.error("Failed to update product images:", error);
    return { success: false, error: "Failed to update product images" };
  }
}

export async function deleteProduct(id: string) {
  await requireAdminAccess();

  try {
    await writeClient.delete(id);
    revalidatePath("/admin/inventory");
    revalidatePath("/admin");
    return { success: true };
  } catch (error) {
    console.error("Failed to delete product:", error);
    return { success: false, error: "Failed to delete product" };
  }
}

export async function updateCustomerAddress(
  customerId: string,
  newAddress: {
    line1?: string;
    line2?: string;
    city?: string;
    postcode?: string;
    country?: string;
  },
) {
  await requireAdminAccess();

  try {
    await writeClient
      .patch(customerId)
      .set({
        "address.line1": newAddress.line1,
        "address.line2": newAddress.line2,
        "address.city": newAddress.city,
        "address.postcode": newAddress.postcode,
        "address.country": newAddress.country,
      })
      .commit();
    revalidatePath("/admin/orders"); // Will revalidate any order viewing this customer
    return { success: true };
  } catch (error) {
    console.error("Failed to update customer address:", error);
    return { success: false, error: "Failed to update customer address" };
  }
}

export async function uploadImage(formData: FormData) {
  await requireAdminAccess();

  try {
    const file = formData.get("file") as File;
    if (!file) throw new Error("No file provided");

    const asset = await writeClient.assets.upload("image", file, {
      filename: file.name,
    });
    return { success: true, asset };
  } catch (error) {
    console.error("Upload failed:", error);
    return { success: false, error: "Upload failed" };
  }
}

/**
 * Form-oriented admin actions. These keep the Sanity write token on the
 * server and are the mutation boundary for the Clerk-authenticated dashboard.
 */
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
    throw Error("Choose a photo size from S to 5XL.");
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
      throw Error("Check the colour for each photo and save again.");
    const tag = formText(form, colourKey);
    const id = tag === originalId ? "" : tag;
    if (id) {
      if (!i) throw Error("Use the main colour for the first photo.");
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
      throw Error("Choose photo colours of the listed fabric.");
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
    throw Error("Check the design and fit options.");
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
    ...ALPHA_SIZES.map((s) => "cut" + s),
  ].some((k) => formText(formData, k) !== "");
  const style =
    !policy.accessory && enabled && hasCosts
      ? styleFromForm(formData)
      : undefined;
  const source = policy.shirt
    ? "unlink"
    : formText(formData, "originalMaterial");
  const publish = formData.has("catalogVisible");
  const sampleSize = sizeInPhoto(formData, "sampleSize");
  if (publish && !policy.shirt && (!source || source === "unlink"))
    throw Error(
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
      throw Error("Choose an active fabric and colour.");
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
    (accessoryYards < 0.11 || accessoryYards > 21.87)
  )
    throw Error(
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
    throw Error("Check the shipping weight and customs code");

  const rev = formText(formData, "revision");
  if (
    !rev ||
    (publish && !policy.accessory && !policy.madeToOrder && !sizes.length) ||
    ![stock, ...Object.values(sizeStock)].every(
      (n) => Number.isInteger(n) && n >= 0 && n <= 100000,
    ) ||
    meters < 0 ||
    meters > 20 ||
    !Number.isInteger(price)
  )
    throw Error("Invalid stock, consumption or price");
  if ((publish || categoryId) && !category?.slug)
    throw Error("Choose a category.");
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
  if (current?._type !== "product") throw Error("Product unavailable.");
  if (
    publish &&
    (current.catalogVisible === false || policy.shirt) &&
    !policy.accessory &&
    !sampleSize
  ) {
    throw Error("Select the size in the main photo before publishing.");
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
    throw Error(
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
    throw Error("Keep the original shirt in the same category as its colours.");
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
    throw Error(
      "This colour already has a shirt listing. Edit that listing instead.",
    );
  if (policy.shirt && publish) {
    const issue = shirtStockIssue({ stock, sizeStock, availableSizes: sizes });
    if (issue) throw Error(issue);
    if (
      !current.images?.[0]?.asset?._ref ||
      current.images.some((image) => image.photoMaterial?._ref)
    )
      throw Error(
        "Upload photos of this colour only and remove any photos tagged to another fabric.",
      );
    if (!price) throw Error("Enter a retail price for this shirt.");
    if (
      current.shirtOriginal &&
      (await writeClient.fetch<boolean>(
        "$photo in *[_id==$id][0].images[].asset._ref",
        { photo: current.images[0].asset._ref, id: current.shirtOriginal._ref },
        { cache: "no-store" },
      ))
    )
      throw Error(
        "Use the photo of this colour, separate from the original shirt.",
      );
  }
  const images =
    patternId && current.images?.length
      ? await taggedImages(current.images, formData, patternId, source)
      : undefined;

  if (!name || !slug || price < 0) {
    throw new Error("Name, slug and a non-negative price are required");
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
      ...(enabled ? { fabricRequiredMeters: meters || null } : {}),
      slug: { _type: "slug", current: slug },
      description: formText(formData, "description"),
      price: price || null,
      stock: pendingCount ? (current.stock ?? 0) : stock,
      material:
        formText(formData, "material") || (policy.shirt ? "cotton" : null),
      color: color || (policy.shirt ? "multicolour" : null),
      ...photo,
      dimensions: formText(formData, "dimensions"),
      featured: formData.get("featured") === "on",
      sizeAndFit: formText(formData, "sizeAndFit"),
    }),
  );
  if (style) tx.createOrReplace(costDocument(id, style));
  await tx.commit({ visibility: "sync" });

  revalidatePath("/admin");
  revalidatePath("/admin/inventory");
  revalidatePath(`/admin/inventory/${id}`);
  revalidatePath(`/shop/products/${slug}`);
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
    throw Error("Check the product revision and confirm deletion.");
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
    throw Error(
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
    throw Error("Choose an unused shirt colour, a size and the quantity.");
  const file = form.get("image");
  if (
    !(file instanceof File) ||
    !file.size ||
    !/^image\/(png|webp|jpeg)$/.test(file.type) ||
    file.size > 8 * 1024 * 1024
  )
    throw Error("Upload a JPG, PNG or WebP photo of this colour up to 8 MB.");
  const asset = await writeClient.assets.upload("image", file, {
    filename: file.name,
  });
  if (source.photos?.includes(asset._id))
    throw Error("Use a new photo of this colour.");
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

  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return;
  if (!file.type.startsWith("image/")) {
    throw new Error("Only image files can be uploaded");
  }
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Images must be 8 MB or smaller");
  }

  const asset = await writeClient.assets.upload("image", file, {
    filename: file.name,
  });
  await writeClient
    .patch(id)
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
    throw new Error("Invalid image key");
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
    throw Error("Reload to check the photos.");
  if (
    product.visible &&
    garmentPolicy({ slug: product.slug }).shirt &&
    product.keys.length === 1
  )
    throw Error("Hide this colour or upload its new photo first.");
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
  }>(id);
  if (current?._type !== "order" || current.terminalShipmentId)
    throw Error("Address cannot be changed after booking.");
  await writeClient
    .patch(id)
    .ifRevisionId(formText(formData, "rev"))
    .unset(["address.dropoff"])
    .set({
      "address.name": formText(formData, "name"),
      "address.line1": formText(formData, "line1"),
      "address.line2": formText(formData, "line2"),
      "address.city": formText(formData, "city"),
      "address.state": formText(formData, "state"),
      "address.postcode": formText(formData, "postcode"),
      "address.country": formText(formData, "country"),
      "address.phone": formText(formData, "phone"),
    })
    .commit();

  revalidatePath(`/admin/orders/${id}`);
}
