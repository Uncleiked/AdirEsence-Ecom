"use client";

import Image, { type ImageProps, type ImageLoaderProps } from "next/image";

/** Sanity already provides image resizing and format negotiation at the CDN edge. */
function sanityLoader({ src, width, quality }: ImageLoaderProps) {
  const url = new URL(src);
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality || 75));
  url.searchParams.set("auto", "format");
  return url.toString();
}

export default function SanityImage(props: ImageProps) {
  const isSanity =
    typeof props.src === "string" &&
    props.src.startsWith("https://cdn.sanity.io/images/");
  return (
    <Image
      {...props}
      alt={props.alt}
      loader={isSanity ? sanityLoader : props.loader}
      quality={Math.min(85, Number(props.quality) || 75)}
    />
  );
}
