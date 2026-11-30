"use client";
import { useEffect, useRef, useState } from "react";
import Image from "./SanityImage";
import { paintGarmentPreview } from "@/lib/customization/render-preview";
import {
  isOriginalFabricPreview,
  type FabricSelection,
} from "@/lib/customization/fabrics";

export function GarmentPreview({
  source,
  selection,
  alt,
  resolution = 1000,
  preserveTopRatio = 0,
  onStatus,
  className = "",
}: {
  source: string;
  selection: FabricSelection;
  alt: string;
  resolution?: number;
  preserveTopRatio?: number;
  onStatus?: (status: "loading" | "ready" | "error") => void;
  className?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const showOriginal = isOriginalFabricPreview(selection);
  const renderKey = JSON.stringify([
    source,
    selection.colorHex,
    selection.textureUrl,
    resolution,
    preserveTopRatio,
    showOriginal,
  ]);
  const [completed, setCompleted] = useState<{
    key: string;
    status: "ready" | "error";
  } | null>(null);
  const status = showOriginal
    ? "ready"
    : completed?.key === renderKey
      ? completed.status
      : "loading";
  useEffect(() => {
    if (showOriginal) {
      onStatus?.("ready");
      return;
    }
    let cancelled = false;
    onStatus?.("loading");
    // Render into an offscreen buffer, so an older image load cannot overwrite a newer choice.
    const buffer = document.createElement("canvas");
    paintGarmentPreview(
      buffer,
      source,
      selection.colorHex,
      selection.textureUrl,
      resolution,
      preserveTopRatio,
    )
      .then(() => {
        if (cancelled || !canvas.current) return;
        canvas.current.width = buffer.width;
        canvas.current.height = buffer.height;
        canvas.current.getContext("2d")?.drawImage(buffer, 0, 0);
        setCompleted({ key: renderKey, status: "ready" });
        onStatus?.("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setCompleted({ key: renderKey, status: "error" });
          onStatus?.("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    source,
    selection.colorHex,
    selection.textureUrl,
    resolution,
    preserveTopRatio,
    onStatus,
    renderKey,
    showOriginal,
  ]);
  return (
    <div
      className={`sf-garment-preview ${className}`}
      data-preview-state={status}
      data-preview-mode={showOriginal ? "original" : "recoloured"}
      aria-busy={status === "loading"}
    >
      {(showOriginal || status !== "ready") && (
        <Image
          src={source}
          alt={alt}
          fill
          sizes="(max-width: 767px) 100vw, 55vw"
          className="object-contain"
          quality={85}
        />
      )}
      <canvas
        hidden={showOriginal}
        ref={canvas}
        role="img"
        aria-hidden={showOriginal || status !== "ready"}
        aria-label={alt}
        style={{ opacity: !showOriginal && status === "ready" ? 1 : 0 }}
      />
      {status === "loading" && (
        <span className="sf-preview-loading" role="status">
          Updating preview…
        </span>
      )}
      {status === "error" && (
        <span className="sf-preview-loading" role="status">
          Preview unavailable
        </span>
      )}
    </div>
  );
}
