"use client";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
export function ShareButton({ name }: { name: string }) {
  return (
    <button
      type="button"
      className="sf-icon-button"
      aria-label={`Share ${name}`}
      onClick={async () => {
        try {
          if (navigator.share)
            await navigator.share({ title: name, url: window.location.href });
          else {
            await navigator.clipboard.writeText(window.location.href);
            toast.success("Product link copied");
          }
        } catch (error) {
          if (!(error instanceof DOMException && error.name === "AbortError"))
            toast.error("Copy the page address to share this piece.");
        }
      }}
    >
      <Share2 />
    </button>
  );
}
