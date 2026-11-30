import Link from "next/link";
import Image from "@/components/storefront/SanityImage";
import { ShieldCheck, Truck } from "lucide-react";
import { AddToCartButton } from "@/components/app/AddToCartButton";
import { GarmentPurchaseForm } from "@/components/app/GarmentPurchaseForm";
import { AlphaSizePurchaseForm } from "@/components/app/AlphaSizePurchaseForm";
import { ProductAccordion } from "@/components/storefront/ProductAccordion";
import { WishlistButton } from "@/components/storefront/WishlistButton";
import { ShareButton } from "@/components/storefront/ShareButton";
import { SizeGuide } from "@/components/storefront/SizeGuide";
import {
  FabricPicker,
  ProductAvailability,
} from "@/components/storefront/FabricPicker";
import { formatPrice } from "@/lib/utils";
import { productImage } from "@/lib/storefront";
import { resolveGarmentSizingMode } from "@/lib/sizing/garment-sizing";
import type { PRODUCT_BY_SLUG_QUERYResult } from "@/sanity.types";

export function ProductInfo({
  product,
}: {
  product: NonNullable<PRODUCT_BY_SLUG_QUERYResult>;
}) {
  const image = productImage(product.images?.[0], 600);
  const mode = resolveGarmentSizingMode(product.category);
  const purchaseProps = {
    productId: product._id,
    name: product.name || "Adire piece",
    price: product.price ?? 0,
    image,
    stock: product.stock ?? 0,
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
    !inheritedCopy &&
    !["metal", "wood", "glass"].includes(product.material || "")
      ? product.material
      : null;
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
      <p className="sf-product-price">
        {product.price && product.price > 0
          ? formatPrice(product.price)
          : "Price on request"}
      </p>
      {!!product.colourVariants?.filter(
        (variant) => variant?.slug && variant._id !== product._id,
      ).length && (
        <div className="mt-5">
          <p className="mb-2 text-sm">Colourways</p>
          <div className="flex gap-2">
            <span className="relative h-14 w-14 overflow-hidden rounded-full border border-brand-green bg-[var(--sf-surface)]">
              {image && (
                <Image
                  src={image}
                  alt="Current colourway"
                  fill
                  sizes="56px"
                  className="object-contain"
                />
              )}
            </span>
            {product.colourVariants
              .filter((variant) => variant?.slug && variant._id !== product._id)
              .map(
                (variant) =>
                  variant && (
                    <Link
                      key={variant._id}
                      href={`/shop/products/${variant.slug}`}
                      aria-label={`View ${variant.name}`}
                      className="relative h-14 w-14 overflow-hidden rounded-full border border-border bg-[var(--sf-surface)]"
                    >
                      {productImage(variant.image, 160) && (
                        <Image
                          src={productImage(variant.image, 160)!}
                          alt={variant.name || "Another colourway"}
                          fill
                          sizes="56px"
                          className="object-contain"
                        />
                      )}
                    </Link>
                  ),
              )}
          </div>
        </div>
      )}
      <p className="sf-product-description">
        {description ||
          "A little heritage. A lot of you. Make this AdirEssence piece part of your everyday."}
      </p>
      <FabricPicker />
      <div className="sf-product-purchase">
        <div className="mb-4">
          <ProductAvailability
            productId={product._id}
            stock={product.stock ?? 0}
            price={product.price ?? 0}
          />
        </div>
        {mode === "none" ? (
          <div className="sf-purchase-wrap">
            <AddToCartButton {...purchaseProps} openBagOnAdd />
          </div>
        ) : mode === "alpha" ? (
          <AlphaSizePurchaseForm
            {...purchaseProps}
            availableSizes={product.availableSizes}
            fitNotes={product.sizeAndFit}
          />
        ) : (
          <GarmentPurchaseForm
            {...purchaseProps}
            mode={mode}
            fitNotes={product.sizeAndFit}
          />
        )}
      </div>
      {!(product.price && product.price > 0) && (
        <p className="sf-product-note">
          <Link href="/contact" className="sf-link">
            Ask about availability & pricing
          </Link>
        </p>
      )}
      <p className="sf-product-note">
        <Truck aria-hidden="true" />
        <span>
          Shipping calculated at checkout.{" "}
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
                : mode === "none"
                  ? "This piece does not require a clothing size."
                  : "Enter your natural waist, hip / seat and garment-specific length. Choose inches or centimetres; your measurements stay with your order.")}
          </p>
          <div className="mt-3">
            <SizeGuide mode={mode} notes={product.sizeAndFit} />
          </div>
        </ProductAccordion>
        <ProductAccordion title="Material & care">
          <p>
            {product.careInstructions ||
              "Care requirements depend on the fabric and dye finish. Contact us for this piece’s care instructions before washing."}
          </p>
          <Link href="/contact" className="mt-3 inline-block">
            Ask about this piece
          </Link>
        </ProductAccordion>
        <ProductAccordion title="Shipping & returns">
          <p>
            {product.shippingInformation ||
              "Delivery charges are calculated at checkout using your delivery address."}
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
