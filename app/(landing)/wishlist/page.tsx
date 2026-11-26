import { SavedPieces } from "@/components/storefront/SavedPieces";
import { pageMetadata } from "@/lib/seo";
export const metadata = {
  ...pageMetadata(
    "Saved pieces",
    "Keep the AdirEssence pieces you love together and return to them whenever you are ready.",
    "/wishlist",
  ),
  robots: { index: false, follow: true },
};
export default function WishlistPage() {
  return (
    <div className="sf-width pb-20">
      <section className="sf-page-hero">
        <h1 className="sf-display">
          Pieces you
          <br />
          come back to.
        </h1>
        <p>
          A little collection of your own. Saved on this device, ready when you
          are.
        </p>
      </section>
      <SavedPieces />
    </div>
  );
}
