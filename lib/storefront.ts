import imageUrlBuilder from "@sanity/image-url";
import { dataset, projectId } from "@/sanity/env";
import type { SanityImageCrop, SanityImageHotspot } from "@/sanity.types";

/** Keep Sanity crop and hotspot decisions, and avoid downloading original assets. */
export function productImage(
  image:
    | {
        asset?: { _id?: string; url?: string | null } | null;
        crop?: SanityImageCrop | null;
        hotspot?: SanityImageHotspot | null;
      }
    | null
    | undefined,
  width = 1200,
): string | undefined {
  if (!image?.asset?.url) return undefined;
  if (!image.asset._id) return `${image.asset.url}?auto=format&w=${width}&q=85`;
  return imageUrlBuilder({ projectId, dataset })
    .image({
      asset: { _ref: image.asset._id },
      crop: image.crop
        ? {
            top: image.crop.top ?? 0,
            bottom: image.crop.bottom ?? 0,
            left: image.crop.left ?? 0,
            right: image.crop.right ?? 0,
          }
        : undefined,
      hotspot: image.hotspot
        ? {
            x: image.hotspot.x ?? 0.5,
            y: image.hotspot.y ?? 0.5,
            width: image.hotspot.width ?? 1,
            height: image.hotspot.height ?? 1,
          }
        : undefined,
    })
    .width(width)
    .auto("format")
    .quality(85)
    .url();
}

export function brandName(name?: string | null): string {
  return !name || name.toLowerCase() === "adiressence" ? "AdirEssence" : name;
}
