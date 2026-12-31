import type { PRODUCT_BY_SLUG_QUERY_RESULT } from "../../sanity.types.ts";
import type { AlphaSize } from "../sizing/garment-sizing.ts";
import type { PurchaseProduct } from "./fabrics.ts";

export type PhotoProduct = PurchaseProduct &
  Partial<
    Pick<
      NonNullable<PRODUCT_BY_SLUG_QUERY_RESULT>,
      "images" | "colourVariants" | "shirtColours"
    >
  >;
type SelectedColour = {
  original: boolean;
  materialId?: string | null;
  name: string;
};

// Untagged images belong to the main colour. A matching image never changes
// the product being purchased, its stock, or its selling price.
export function colourPhotos(
  product: PhotoProduct,
  colour?: SelectedColour,
  size?: AlphaSize,
  view = 0,
) {
  const all = (product.images || []).filter((image) => image.asset?.url);
  const original = all.filter(
    (image) =>
      !image.photoMaterialId ||
      image.photoMaterialId === product.originalMaterialId,
  );
  const id = colour?.materialId;
  let sample = product.sampleSize;
  let images =
    !colour || colour.original
      ? original
      : all.filter((image) => id && image.photoMaterialId === id);
  if (colour && !colour.original && !images.length) {
    const linked = product.colourVariants?.find(
      (other) =>
        other &&
        other._id !== product._id &&
        other.catalogVisible !== false &&
        other.categorySlug === product.category?.slug &&
        other.image?.asset?.url &&
        (!other.image.photoMaterialId || other.image.photoMaterialId === id) &&
        (other.originalMaterialId
          ? other.originalMaterialId === id
          : !!product.previewPatternId &&
            other.previewPatternId === product.previewPatternId &&
            other.color?.trim().toLowerCase() ===
              colour.name.trim().toLowerCase()),
    );
    if (linked?.image) {
      images = [linked.image];
      sample = linked.sampleSize;
    }
  }
  const fallback = !!colour && !colour.original && !images.length;
  if (fallback) images = original;
  const sizeOf = (image: (typeof all)[number]) => image.photoSize || sample;
  const matching = size && images.filter((image) => sizeOf(image) === size);
  if (matching?.length) images = matching;
  const index = images[view] ? view : 0;
  const active = images[index];
  return {
    images,
    fallback,
    active,
    index,
    sampleSize: active ? sizeOf(active) : undefined,
  };
}

export function patternNotice(
  colour: SelectedColour,
  originalName: string,
  photos: ReturnType<typeof colourPhotos>,
  size?: AlphaSize,
) {
  const { sampleSize, fallback, images } = photos;
  const mismatch = size && sampleSize && size !== sampleSize;
  const preview = !images.length
    ? ""
    : [
        fallback && originalName !== "Original" && originalName,
        sampleSize && "size " + sampleSize,
      ]
        .filter(Boolean)
        .join(", ");
  const context = preview
    ? "Photo shows " + preview + ". "
    : fallback && images.length
      ? "This colour isn’t pictured. "
      : "";
  const choice =
    colour.name === "Original" ? "the original colour" : colour.name;
  const detail =
    mismatch || !colour.original || (size && !sampleSize)
      ? `We’ll keep the same style in ${choice}${size ? ", size " + size : ""}. `
      : "";
  return context + detail + "Adire is hand-dyed, so the pattern may vary.";
}
