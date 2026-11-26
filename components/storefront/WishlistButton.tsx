"use client";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { useWishlistStore } from "@/lib/store/wishlist-store";
export function WishlistButton({
  productId,
  name,
}: {
  productId: string;
  name: string;
}) {
  const saved = useWishlistStore((state) => state.ids.includes(productId));
  const toggle = useWishlistStore((state) => state.toggle);
  return (
    <button
      type="button"
      className="sf-icon-button"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${name} from saved pieces` : `Save ${name}`}
      onClick={() => {
        if (!saved && useWishlistStore.getState().ids.length >= 100) {
          toast.error("You can save up to 100 pieces on this device.");
          return;
        }
        toggle(productId);
        toast.success(
          saved ? "Removed from saved pieces" : "Saved to your pieces",
        );
      }}
    >
      <Heart fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
