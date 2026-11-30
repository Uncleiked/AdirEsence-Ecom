"use client";
import { useRef, useState, type TouchEvent } from "react";
import Image from "@/components/storefront/SanityImage";
import { ChevronLeft, ChevronRight, ZoomIn } from "lucide-react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { productImage } from "@/lib/storefront";
import { useStorefrontMotion } from "@/components/storefront/MotionProvider";
import { useProductCustomization } from "@/components/storefront/ProductCustomization";
import { GarmentPreview } from "@/components/storefront/GarmentPreview";
import type { PRODUCT_BY_SLUG_QUERYResult } from "@/sanity.types";

gsap.registerPlugin(useGSAP);
type Images = NonNullable<NonNullable<PRODUCT_BY_SLUG_QUERYResult>["images"]>;

export function ProductGallery({
  images,
  productName,
}: {
  images: Images | null;
  productName: string | null;
}) {
  const gallery = (images ?? []).filter((image) => image.asset?.url);
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const { enabled } = useStorefrontMotion();
  const customization = useProductCustomization();
  const fabric = customization?.selection;
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const selected = gallery[index] || gallery[0];
  const source = productImage(selected, 1600);
  const select = (next: number) =>
    setIndex((next + gallery.length) % gallery.length);
  const onTouchEnd = (event: TouchEvent) => {
    const start = touchStart.current;
    const end = event.changedTouches[0];
    if (
      start &&
      end &&
      Math.abs(end.clientX - start.x) > 45 &&
      Math.abs(end.clientX - start.x) > Math.abs(end.clientY - start.y)
    )
      select(index + (end.clientX < start.x ? 1 : -1));
    touchStart.current = null;
  };
  useGSAP(
    () => {
      if (!enabled) return;
      gsap.from(".sf-gallery-image", {
        opacity: 0,
        scale: 0.985,
        duration: 0.4,
        ease: "power2.out",
      });
    },
    {
      scope: root,
      dependencies: [index, enabled, fabric?.materialId],
      revertOnUpdate: true,
    },
  );
  if (!source)
    return (
      <div className="sf-gallery-main flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Photographs coming soon</p>
      </div>
    );
  return (
    <div ref={root} className="sf-product-gallery">
      <div
        className="sf-gallery-main"
        role="group"
        aria-label="Product photographs"
        onTouchStart={(event) => {
          const p = event.touches[0];
          touchStart.current = { x: p.clientX, y: p.clientY };
        }}
        onTouchEnd={onTouchEnd}
      >
        <Dialog>
          <DialogTrigger asChild>
            <button
              type="button"
              className="absolute inset-0 w-full cursor-zoom-in"
              aria-label={`Zoom photograph of ${productName || "this piece"}`}
            >
              {fabric ? (
                <GarmentPreview
                  className="sf-gallery-image"
                  source={source}
                  selection={fabric}
                  alt={`${productName}, ${fabric.patternName}, ${fabric.colorName}`}
                  onStatus={customization?.setPreviewStatus}
                />
              ) : (
                <Image
                  className="sf-gallery-image"
                  key={source}
                  src={source}
                  alt={selected?.alt || productName || "Product photograph"}
                  fill
                  sizes="(max-width: 767px) 100vw, 55vw"
                  priority
                  quality={85}
                />
              )}
              <span
                className="sf-icon-button sf-gallery-zoom"
                aria-hidden="true"
              >
                <ZoomIn />
              </span>
            </button>
          </DialogTrigger>
          <DialogContent
            className="sf-modal h-[94svh] max-w-[96vw] p-4 sm:max-w-[96vw]"
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") {
                event.preventDefault();
                select(index + 1);
              }
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                select(index - 1);
              }
            }}
          >
            <DialogTitle className="sr-only">
              {productName} — enlarged photograph
            </DialogTitle>
            <DialogDescription className="sr-only">
              Use the previous and next buttons or arrow keys to view each
              photograph. Press Escape to close.
            </DialogDescription>
            <div className="relative h-full min-h-0">
              {fabric ? (
                <GarmentPreview
                  source={productImage(selected, 2200)!}
                  selection={fabric}
                  alt={`${productName}, ${fabric.patternName}, ${fabric.colorName}`}
                  resolution={1600}
                />
              ) : (
                <Image
                  src={productImage(selected, 2200)!}
                  alt={selected?.alt || productName || "Product photograph"}
                  fill
                  sizes="95vw"
                  className="object-contain"
                  quality={85}
                />
              )}
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    className="sf-icon-button sf-gallery-nav left-0"
                    onClick={() => select(index - 1)}
                    aria-label="Previous photograph"
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    className="sf-icon-button sf-gallery-nav right-0"
                    onClick={() => select(index + 1)}
                    aria-label="Next photograph"
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
              <p className="absolute bottom-0 inset-x-0 text-center text-sm">
                {index + 1} / {gallery.length}
              </p>
            </div>
          </DialogContent>
        </Dialog>
        {gallery.length > 1 && (
          <>
            <button
              type="button"
              className="sf-icon-button sf-gallery-nav left-3"
              onClick={() => select(index - 1)}
              aria-label="Previous product photograph"
            >
              <ChevronLeft />
            </button>
            <button
              type="button"
              className="sf-icon-button sf-gallery-nav right-3"
              onClick={() => select(index + 1)}
              aria-label="Next product photograph"
            >
              <ChevronRight />
            </button>
          </>
        )}
      </div>
      {gallery.length > 1 && (
        <div
          className="sf-gallery-thumbs"
          role="group"
          aria-label="Choose a photograph"
        >
          {gallery.map((image, i) => (
            <button
              type="button"
              key={image._key || i}
              className="sf-gallery-thumb"
              aria-label={`View photograph ${i + 1}`}
              aria-pressed={i === index}
              onClick={() => select(i)}
            >
              <Image src={productImage(image, 160)!} alt="" fill sizes="76px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
