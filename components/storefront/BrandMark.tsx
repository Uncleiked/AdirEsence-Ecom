import Image, { type ImageProps } from "next/image";

type BrandMarkProps = Omit<ImageProps, "src" | "alt" | "width" | "height">;

/** The supplied brand artwork isolated on a transparent background. */
export function BrandMark(props: BrandMarkProps) {
  return (
    <Image
      src="/brand/adiressence-logo-cutout.png"
      alt=""
      width={1774}
      height={887}
      sizes="(max-width: 360px) 96px, (max-width: 767px) 104px, 176px"
      aria-hidden="true"
      {...props}
    />
  );
}
