import { fixedDesign, garmentPolicy } from "@/lib/commerce/garment-policy";
import { originalCapacity } from "@/lib/customization/fabrics";
import { groupFor } from "@/lib/commerce/categories";
import Link from "next/link";
import { ShieldCheck, Truck } from "lucide-react";
import { AlphaSizePurchaseForm } from "@/components/app/AlphaSizePurchaseForm";
import { ProductAccordion } from "@/components/storefront/ProductAccordion";
import { WishlistButton } from "@/components/storefront/WishlistButton";
import { ShareButton } from "@/components/storefront/ShareButton";
import { SizeGuide } from "@/components/storefront/SizeGuide";
import {
  FabricPicker,
  SelectedPrice,
} from "@/components/storefront/FabricPicker";

import { productImage } from "@/lib/storefront";
import { purchaseSizing } from "@/lib/sizing/garment-sizing";
import type { PRODUCT_BY_SLUG_QUERY_RESULT } from "@/sanity.types";

export function ProductInfo({
  product,
  schedule,
}: {
  schedule?: { readyDays: number; customMin: number; customMax: number };
  product: NonNullable<PRODUCT_BY_SLUG_QUERY_RESULT>;
}) {
  const image = productImage(product.images?.[0], 600);
  const mode = purchaseSizing(product.category);
  const policy = garmentPolicy(product.category);
  const related =
    !policy.shirt &&
    !fixedDesign(product) &&
    policy.readyOnly &&
    product.previewPatternId
      ? product.colourVariants?.filter(
          (v) =>
            v?.slug &&
            v._id !== product._id &&
            v.categorySlug === product.category?.slug &&
            !fixedDesign(v) &&
            v.previewPatternId === product.previewPatternId,
        )
      : null;
  const purchaseProps = {
    productId: product._id,
    name: product.name || "Adire piece",
    image,
    slug: product.slug || "",
  };
  // Several renamed Adire documents still contain the original furniture seed copy.
  // Do not present those known fixture claims as clothing specifications.
  const inheritedCopy =
    /adire/i.test(product.name || "") &&
    /BIFMA|Carrara marble|4D armrests|drum shade|Chesterfield|ladder bookshelf|solid walnut wood frame/i.test(
      product.description || "",
    );
  const description = inheritedCopy ? null : product.description;
  const inheritedAttributes =
    /adire/i.test(product.name || "") &&
    ["metal", "wood", "glass"].includes(product.material || "");
  const verifiedMaterial =
    (!policy.shirt && product.previewPatternName) ||
    (!inheritedCopy &&
    !["metal", "wood", "glass", "fabric"].includes(product.material || "")
      ? product.material
      : null);
  return (
    <section className="sf-product-info" aria-label="Product information">
      {product.category?.slug && (
        <Link
          href={`/shop?category=${product.category.slug}`}
          className="text-sm text-muted-foreground"
        >
          {product.category.title}
        </Link>
      )}
      <div className="sf-product-title-row mt-2">
        <h1 className="sf-product-title">{product.name}</h1>
        <div className="flex">
          <WishlistButton
            productId={product._id}
            name={product.name || "piece"}
          />
          <ShareButton name={product.name || "Adire piece"} />
        </div>
      </div>
      <SelectedPrice price={product.price ?? 0} />
      <p className="sf-product-description">
        {description ||
          "A little heritage. A lot of you. Make this AdirEssence piece part of your everyday."}
      </p>
      <FabricPicker />
      {!!related?.length && (
        <div className="my-3 space-y-2 text-sm">
          <p className="font-medium">Other finished colours</p>
          <div className="flex flex-wrap gap-2">
            {related.map((v) => {
              const label = v.color || v.name;
              return originalCapacity({ ...v, category: product.category }) >
                0 ? (
                <Link
                  className="rounded-full border px-3 py-2 capitalize hover:border-current"
                  href={"/shop/products/" + v.slug}
                  key={v._id}
                >
                  {label}
                </Link>
              ) : (
                <span
                  className="rounded-full border px-3 py-2 text-muted-foreground"
                  aria-disabled
                  key={v._id}
                >
                  {label} · Not available
                </span>
              );
            })}
          </div>
        </div>
      )}
      <div className="sf-product-purchase">
        <AlphaSizePurchaseForm
          {...purchaseProps}
          schedule={schedule}
          mode={mode}
          bottom={groupFor(product.category?.slug)?.slug === "bottoms"}
          skirt={product.category?.slug === "skirts"}
          fitNotes={product.sizeAndFit}
        />
      </div>

      <p className="sf-product-note">
        <Truck aria-hidden="true" />
        <span>
          Check delivery terms at checkout.{" "}
          <Link
            href="/shipping-returns"
            className="underline underline-offset-2"
          >
            Delivery & returns
          </Link>
        </span>
      </p>
      <p className="sf-product-note">
        <ShieldCheck aria-hidden="true" />
        <span>Secure checkout with Paystack.</span>
      </p>
      <div className="sf-product-panels">
        <ProductAccordion title="Details">
          <p>
            {description ||
              "Explore the photographs for the pattern, shape and finish of this piece."}
          </p>
          <dl className="mt-3">
            {product.details
              ?.filter((d) => d.label && d.value)
              .map((d) => (
                <div key={d._key}>
                  <dt>{d.label}</dt>
                  <dd>{d.value}</dd>
                </div>
              ))}
            {verifiedMaterial && (
              <div>
                <dt>Material</dt>
                <dd className="capitalize">{verifiedMaterial}</dd>
              </div>
            )}
            {product.dimensions && !inheritedCopy && !inheritedAttributes && (
              <div>
                <dt>Garment dimensions</dt>
                <dd>{product.dimensions}</dd>
              </div>
            )}
            {product.sku && (
              <div>
                <dt>Product code</dt>
                <dd>{product.sku}</dd>
              </div>
            )}
          </dl>
        </ProductAccordion>
        <ProductAccordion title="Size & fit">
          <p>
            {product.sizeAndFit ||
              (mode === "alpha"
                ? "Choose one of the available letter sizes before adding this piece to your bag."
                : "This piece does not require a clothing size.")}
          </p>
          {mode !== "none" && (
            <div className="mt-3">
              <SizeGuide
                fitProfile={product.fitProfile}
                mode={mode}
                category={product.category}
                skirt={product.category?.slug === "skirts"}
                notes={product.sizeAndFit}
              />
            </div>
          )}
        </ProductAccordion>
        <ProductAccordion title="Material & care">
          <p>
            {product.careInstructions ||
              "Care requirements depend on the fabric and dye finish. Contact us for this piece’s care instructions before washing."}
          </p>
          <Link href="/contact" className="mt-3 inline-block">
            Contact us about care
          </Link>
        </ProductAccordion>
        <ProductAccordion title="Shipping & returns">
          <p>
            {product.shippingInformation ||
              "Checkout shows when delivery is billed. If charged separately, pay our quote or arrange your own rider in My orders after packing."}
          </p>
          <p className="mt-3">
            {product.returnsInformation ||
              "For delivery updates or a return request, contact us with your order number before sending anything back."}
          </p>
          <Link href="/shipping-returns" className="mt-3 inline-block">
            Read shipping & returns information
          </Link>
        </ProductAccordion>
      </div>
    </section>
  );
}
