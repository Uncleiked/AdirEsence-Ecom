import "server-only";

import { selectProducts } from "@/lib/commerce/inventory";
import { groq } from "next-sanity";
import { writeClient } from "./client";
import { requireAdminAccess } from "./auth";
import type { AlphaSize, GarmentSizing } from "@/lib/sizing/garment-sizing";
import type { FabricSelection } from "@/lib/customization/fabrics";

const SANITY_DOCUMENT_ID_PATTERN = /^[A-Za-z0-9_.-]{1,128}$/;
const adminFetchOptions = {
  cache: "no-store" as const,
  perspective: "published" as const,
  stega: false,
};

export interface AdminProductSummary {
  color?: string | null;
  shirtOriginalId?: string | null;
  colourMode?: string | null;
  fitProfile?: string | null;
  categorySlug?: string | null;
  originalMaterialId?: string | null;
  previewPatternName?: string | null;
  customizationEnabled?: boolean | null;
  fabricRequiredMeters?: number | null;
  catalogVisible?: boolean | null;
  _id: string;
  name: string | null;
  slug: string | null;
  price: number | null;
  stock: number | null;
  sizeStock?: Record<string, number> | null;
  availableSizes?: string[];
  customOnly?: boolean;
  openOrders?: boolean;
  featured: boolean | null;
  category: string | null;
  imageUrl: string | null;
}

export interface AdminProductImage {
  _key: string;
  assetRef: string;
  photoMaterialId?: string | null;
  photoSize?: string | null;
  url: string | null;
}

export interface AdminProductDetail extends AdminProductSummary {
  _rev: string;
  shirtColours?: {
    _id: string;
    color?: string | null;
    name: string;
    catalogVisible?: boolean | null;
    stock?: number | null;
    imageUrl?: string | null;
  }[];
  sizeStock?: Record<string, number> | null;
  categoryId?: string;
  sampleSize?: string | null;
  availableSizes?: string[];
  originalMaterialId?: string | null;
  previewPatternId?: string | null;
  previewPatternName?: string | null;
  originalColorHex?: string | null;
  fabricRequiredMeters?: number;
  shippingGrams?: number;
  hsCode?: string;
  customizationEnabled?: boolean;
  sizeAndFit?: string;
  description: string | null;
  material: string | null;
  color: string | null;
  dimensions: string | null;
  assemblyRequired: boolean | null;
  images: AdminProductImage[];
}

export interface AdminOrderSummary {
  pickupPosted?: boolean;
  riderAssigned?: boolean;
  quotePosted?: boolean;
  deliveryChoice?: import("@/lib/commerce/delivery-payment").DeliveryChoice;
  deliveryAtDispatch?: boolean;
  riderPickup?: import("@/lib/commerce/delivery-payment").RiderPickup;
  workingDays?: boolean;
  carrierStatus?: string;
  packageStage?: string;
  tailoringStage?: string;
  _id: string;
  orderNumber: string | null;
  email: string | null;
  total: number | null;
  status: string | null;
  createdAt: string | null;
  itemCount: number;
}

export interface AdminOrderDetail extends AdminOrderSummary {
  deliveryPaymentId?: string;
  deliveryEnvironment?: string;
  deliveryBill?: import("@/lib/commerce/delivery-payment").DeliveryBill;
  courierBooking?: string;
  courierCost?: number;
  courierIndex?: number;
  courierBatch?: {
    from: string;
    to: string;
    expiresAt: string;
    mode: string;
    parcel: import("@/lib/commerce/shipbubble").PackedParcel;
    offers: {
      carrier: string;
      fee: number;
      cost: number;
      eta: string;
      pickup: string;
    }[];
  };
  terminalService?: string;
  terminalMode?: string;
  terminalShipmentId?: string;
  terminalAmount?: number;
  terminalState?: string;
  _rev: string;
  readyDays?: number;
  customMin?: number;
  customMax?: number;
  deliveryCalculation?: string;
  trackingUrl?: string;
  courierName?: string;
  publicNote?: string;
  trackingUpdatedAt?: string;
  trackingEvents?: { stage: string; at: string }[];
  trackingCode?: string;
  estimatedDate?: string;
  deliveryDays?: number;
  paymentId: string | null;
  paymentProvider: string | null;
  shippingFee: number | null;
  serviceCharge: number | null;
  inventoryIssue: {
    reason: string | null;
    items: Array<{
      _key: string;
      name: string | null;
      requested: number | null;
      available: number | null;
      unit?: string | null;
    }>;
  } | null;
  address: {
    name: string | null;
    line1: string | null;
    line2: string | null;
    city: string | null;
    state: string | null;
    postcode: string | null;
    country: string | null;
    phone: string | null;
  } | null;
  items: Array<{
    _key: string;
    quantity: number | null;
    priceAtPurchase: number | null;
    sizing: GarmentSizing | null;
    alphaSize: AlphaSize | null;
    colour?: string;
    heightCm?: number;
    fulfilment?: string;
    customization: FabricSelection | null;
    product: {
      _id: string;
      name: string | null;
      slug: string | null;
      imageUrl: string | null;
    } | null;
  }>;
}

export interface AdminDashboardData {
  stats: {
    totalProducts: number;
    totalOrders: number;
    lowStockProducts: number;
  };
  recentOrders: AdminOrderSummary[];
  lowStock: AdminProductSummary[];
}

const PRODUCT_SUMMARY_PROJECTION = groq`{
  _id,
  name,
  "slug": slug.current,
  price,
  color,"shirtOriginalId":shirtOriginal._ref,stock,customOnly,openOrders,sizeStock,availableSizes,catalogVisible,colourMode,fitProfile,"categorySlug": category->slug.current,
  "originalMaterialId": originalMaterial._ref, "previewPatternName": coalesce(originalMaterial->pattern->name,previewPattern->name),customizationEnabled,fabricRequiredMeters,
  featured,
  "category": category->title,
  "imageUrl": images[0].asset->url
}`;

const ORDER_SUMMARY_PROJECTION = groq`{ workingDays,carrierStatus, packageStage,tailoringStage,deliveryChoice,deliveryAtDispatch,
  "pickupPosted":defined(riderPickup.instructions),"riderAssigned":defined(riderPickup.reference),"quotePosted":defined(deliveryBill.id),
  _id,
  orderNumber,
  email,
  total,
  status,
  createdAt,
  "itemCount": count(items)
}`;

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  await requireAdminAccess();

  const data = await writeClient.fetch<AdminDashboardData>(
    groq`{
      "stats": {
        "totalProducts": count(*[_type == "product" && catalogVisible != false]),
        "totalOrders": count(*[_type == "order"])
      },
      "recentOrders": *[_type == "order"] | order(createdAt desc)[0...5]
        ${ORDER_SUMMARY_PROJECTION},
      "lowStock": *[_type == "product" && catalogVisible != false && price>0 && stock <= 5] | order(stock asc)
        ${PRODUCT_SUMMARY_PROJECTION}
    }`,
    {},
    adminFetchOptions,
  );
  const lowStock = selectProducts(data.lowStock, "", "low-stock");
  return {
    ...data,
    stats: { ...data.stats, lowStockProducts: lowStock.length },
    lowStock: lowStock.slice(0, 5),
  };
}

export async function getAllProducts(): Promise<AdminProductSummary[]> {
  await requireAdminAccess();

  return writeClient.fetch<AdminProductSummary[]>(
    groq`*[_type == "product"] | order(stock asc, name asc)
      ${PRODUCT_SUMMARY_PROJECTION}`,
    {},
    adminFetchOptions,
  );
}

export async function getProductById(
  id: string,
): Promise<AdminProductDetail | null> {
  await requireAdminAccess();
  if (!SANITY_DOCUMENT_ID_PATTERN.test(id)) return null;

  return writeClient.fetch<AdminProductDetail | null>(
    groq`*[_type == "product" && _id == $id][0]{catalogVisible,
      "shirtOriginalId":shirtOriginal._ref,
      "shirtColours": *[_type=="product" && !(_id in path("drafts.**")) && _id!=^._id && (_id==^.shirtOriginal._ref || shirtOriginal._ref == coalesce(^.shirtOriginal._ref,^._id))] | order(color asc){_id,name,color,stock,catalogVisible,"imageUrl":images[0].asset->url},
      _id,_rev,colourMode,fitProfile,"categorySlug":category->slug.current,sampleSize,sizeStock,customOnly,openOrders,"categoryId":category._ref,availableSizes,customizationEnabled,fabricRequiredMeters,shippingGrams,hsCode,sizeAndFit,originalColorHex,"originalMaterialId": originalMaterial._ref,
"previewPatternName": coalesce(originalMaterial->pattern->name,previewPattern->name),
"previewPatternId": coalesce(originalMaterial->pattern._ref,previewPattern._ref),
      name,
      "slug": slug.current,
      price,
      stock,
      featured,
      "category": category->title,
      "imageUrl": images[0].asset->url,
      description,
      material,
      color,
      dimensions,
      assemblyRequired,
      "images": images[]{
        _key,
        "assetRef": asset._ref, photoSize, "photoMaterialId":photoMaterial._ref,
        "url": asset->url
      }
    }`,
    { id },
    adminFetchOptions,
  );
}

export async function getAllOrders(): Promise<AdminOrderSummary[]> {
  await requireAdminAccess();

  return writeClient.fetch<AdminOrderSummary[]>(
    groq`*[_type == "order"] | order(createdAt desc)
      ${ORDER_SUMMARY_PROJECTION}`,
    {},
    adminFetchOptions,
  );
}

export async function getOrderById(
  id: string,
): Promise<AdminOrderDetail | null> {
  await requireAdminAccess();
  if (!SANITY_DOCUMENT_ID_PATTERN.test(id)) return null;

  return writeClient.fetch<AdminOrderDetail | null>(
    groq`*[_type == "order" && _id == $id][0]{
    deliveryAtDispatch,deliveryChoice,riderPickup{instructions,carrier,riderName,reference},deliveryPaymentId,deliveryEnvironment,deliveryBill,courierBooking,courierCost,courierIndex,
      courierBatch{from,to,mode,expiresAt,parcel,offers[]{carrier,fee,cost,eta,pickup}},
      _id,_rev,workingDays,carrierStatus,terminalService,terminalMode,terminalShipmentId,terminalAmount,terminalState,tailoringStage,trackingCode,estimatedDate,deliveryDays,readyDays,customMin,customMax,deliveryCalculation,trackingUrl,courierName,publicNote,packageStage,trackingUpdatedAt,trackingEvents[]{stage,at},
      orderNumber,
      email,
      total,
      status,
      createdAt,
      "itemCount": count(items),
      paymentId,
      paymentProvider,
      shippingFee,
      serviceCharge,
      inventoryIssue{
        reason,
        items[]{ _key, name, requested, available, unit }
      },
      address{
        name,
        line1,
        line2,
        city,
        state,
        postcode,
        country,
        phone
      },
      items[]{
        _key,
        quantity,
        priceAtPurchase,
        sizing{
          version,
          mode,
          fitProfile,
          unit,
          waist,
          hip,
          length,
          lengthType
        },
        alphaSize,heightCm,colour,fulfilment,
customization{version,materialId,patternId,patternName,colorName,colorHex,originalColorHex,textureUrl,fabricUsageCm,fabricUsageYards},
        product->{
          _id,
          name,
          "slug": slug.current,
          "imageUrl": images[0].asset->url
        }
      }
    }`,
    { id },
    adminFetchOptions,
  );
}
