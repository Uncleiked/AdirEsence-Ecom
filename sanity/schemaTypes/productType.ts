import { PackageIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";
import {
  MATERIALS_SANITY_LIST,
  COLORS_SANITY_LIST,
} from "@/lib/constants/filters";
import { ALPHA_SIZES } from "@/lib/sizing/garment-sizing";

export const productType = defineType({
  name: "product",
  title: "Product",
  type: "document",
  icon: PackageIcon,
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "media", title: "Media" },
    { name: "fit", title: "Size & Fit" },
    { name: "care", title: "Care & Delivery" },
    { name: "inventory", title: "Inventory" },
    { name: "customization", title: "Colour & Pattern" },
    { name: "seo", title: "Search & Sharing" },
  ],
  fields: [
    defineField({
      name: "catalogVisible",
      title: "Visible in Storefront",
      type: "boolean",
      group: "inventory",
      initialValue: true,
      description:
        "Hide sample or retired items without deleting their order history.",
    }),
    defineField({
      name: "customizationEnabled",
      title: "Offer custom fabrics and colours",
      type: "boolean",
      group: "customization",
      initialValue: false,
    }),
    defineField({
      name: "originalMaterial",
      title: "Fabric and colour in the photograph",
      type: "reference",
      to: [{ type: "fabricMaterial" }],
      group: "customization",
      description:
        "Select the fabric and colour used to make the sample before listing this product.",
      validation: (rule) =>
        rule.custom((value, { document }) =>
          value || document?.catalogVisible === false
            ? true
            : "Select the fabric and colour in the main photo.",
        ),
    }),
    defineField({
      name: "previewPattern",
      title: "Pattern in Original Photograph",
      type: "reference",
      to: [{ type: "fabricPattern" }],
      group: "customization",
      description:
        "For a photo without a linked colour, select the pattern shown on the garment.",
    }),
    defineField({
      name: "originalColorHex",
      title: "Original Single Dye Colour (Optional)",
      type: "string",
      group: "customization",
      description:
        "Use only for single-colour pieces, e.g. blue-and-white jorts. Leave empty for multicolour photographs.",
      validation: (r) => r.regex(/^#[a-fA-F0-9]{6}$/),
    }),
    defineField({
      name: "shippingGrams",
      title: "Item weight in grams",
      type: "number",
      validation: (r) => r.integer().positive().max(50000),
    }),
    defineField({
      name: "hsCode",
      title: "Shipping HS code",
      type: "string",
      validation: (r) => r.regex(/^\d{4}(\d{2})?$/),
    }),
    defineField({
      name: "fabricRequiredMeters",
      title: "Measured Fabric Required per Garment (Metres)",
      type: "number",
      group: "customization",
      description:
        "Enter actual measured fabric consumption, including cutting allowance. Custom orders stay unavailable until this is confirmed; ready-made stock is separate.",
      validation: (r) => r.min(0.1).max(20).precision(2),
    }),
    defineField({
      name: "name",
      title: "Product Name",
      type: "string",
      group: "details",
      validation: (rule) => [rule.required().error("Product name is required")],
    }),
    defineField({
      name: "slug",
      title: "Product URL",
      type: "slug",
      group: "details",
      options: {
        source: "name",
        maxLength: 96,
      },
      validation: (rule) => [
        rule.required().error("Slug is required for URL generation"),
      ],
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      group: "details",
      rows: 4,
      description: "Product description",
    }),
    defineField({
      name: "price",
      title: "Price",
      type: "number",
      group: "details",
      description:
        "Price for the original piece in naira. A blank price disables fixed-price sales. Custom fabrics have separate pricing.",
      validation: (rule) => [
        rule.positive().error("Price must be a positive number"),
      ],
    }),
    defineField({
      name: "category",
      title: "Category",
      type: "reference",
      to: [{ type: "category" }],
      group: "details",
      validation: (rule) => [rule.required().error("Category is required")],
    }),
    defineField({
      name: "material",
      title: "Material",
      type: "string",
      group: "details",
      options: {
        list: MATERIALS_SANITY_LIST,
        layout: "radio",
      },
    }),
    defineField({
      name: "color",
      title: "Colour",
      type: "string",
      group: "details",
      options: {
        list: COLORS_SANITY_LIST,
        layout: "radio",
      },
    }),
    defineField({
      name: "dimensions",
      title: "Garment Dimensions",
      type: "string",
      group: "details",
      description: "Optional finished garment dimensions, including units.",
    }),
    defineField({
      name: "images",
      title: "Product Gallery",
      type: "array",
      group: "media",
      of: [
        {
          type: "image",
          fields: [
            defineField({
              name: "photoMaterial",
              title: "Colour shown",
              type: "reference",
              to: [{ type: "fabricMaterial" }],
              description:
                "Leave blank for the main colour. Tag other photos with the exact fabric and colour shown.",
            }),
            defineField({
              name: "photoSize",
              title: "Size shown",
              type: "string",
              options: {
                list: ALPHA_SIZES.map((size) => ({ title: size, value: size })),
              },
              description:
                "Only override when this sample differs from the main photo.",
            }),
            defineField({
              name: "alt",
              title: "Alternative Text",
              type: "string",
              description: "Describe the garment and view for screen readers.",
            }),
          ],
          options: {
            hotspot: true,
          },
        },
      ],
      validation: (rule) => [
        rule.min(1).error("At least one image is required"),
      ],
    }),
    defineField({
      name: "details",
      title: "Product Details",
      type: "array",
      group: "details",
      description:
        "Facts displayed in the Details panel, for example composition, fastening or finish. Only add verified information.",
      of: [
        {
          type: "object",
          name: "productDetail",
          title: "Detail",
          fields: [
            defineField({
              name: "label",
              title: "Label",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "value",
              title: "Value",
              type: "string",
              validation: (rule) => rule.required(),
            }),
          ],
          preview: { select: { title: "label", subtitle: "value" } },
        },
      ],
    }),
    defineField({
      name: "colourVariants",
      title: "Other Colourways",
      type: "array",
      group: "details",
      of: [{ type: "reference", to: [{ type: "product" }] }],
      validation: (rule) => rule.unique(),
      description:
        "Link only other colourways of this same garment. Each colourway has its own photos, price and stock.",
    }),
    defineField({
      name: "openOrders",
      title: "Take custom orders without a slot limit",
      type: "boolean",
      group: "fit",
      initialValue: false,
    }),
    defineField({
      name: "customOnly",
      title: "Made to order",
      type: "boolean",
      group: "fit",
      initialValue: false,
    }),
    defineField({
      name: "sampleSize",
      title: "Size in the main photo",
      type: "string",
      group: "fit",
      options: {
        list: ALPHA_SIZES.map((size) => ({ title: size, value: size })),
      },
      description:
        "Used to explain pattern variation. This does not change stock or preselect a size.",
    }),
    defineField({
      name: "sizeStock",
      title: "Stock per size",
      type: "object",
      group: "fit",
      readOnly: true,
      description:
        "Manage the size breakdown and total together in /admin/inventory.",
      fields: ALPHA_SIZES.map((size) =>
        defineField({ name: "size" + size, title: size, type: "number" }),
      ),
    }),
    defineField({
      name: "availableSizes",
      title: "Available Letter Sizes",
      type: "array",
      group: "fit",
      description:
        "For tops, bottoms and other clothing. Leave unset for the full range.",
      initialValue: [...ALPHA_SIZES],
      of: [
        {
          type: "string",
          options: {
            list: ALPHA_SIZES.map((size) => ({ title: size, value: size })),
          },
        },
      ],
      validation: (rule) => rule.unique().min(1),
    }),
    defineField({
      name: "sizeAndFit",
      title: "Size & Fit Notes",
      type: "text",
      rows: 4,
      group: "fit",
      description:
        "Garment-specific fit, model measurements, or a size guide. Do not invent measurements.",
    }),
    defineField({
      name: "careInstructions",
      title: "Material & Care Instructions",
      type: "text",
      rows: 4,
      group: "care",
    }),
    defineField({
      name: "shippingInformation",
      title: "Shipping Information",
      type: "text",
      rows: 4,
      group: "care",
      description:
        "Optional product-specific delivery information. Otherwise the store's shipping page is used.",
    }),
    defineField({
      name: "returnsInformation",
      title: "Returns Information",
      type: "text",
      rows: 4,
      group: "care",
      description:
        "Optional product-specific returns terms. Otherwise the store's returns page is used.",
    }),
    defineField({
      name: "sku",
      title: "Product Code / SKU",
      type: "string",
      group: "inventory",
    }),
    defineField({
      name: "seo",
      title: "Search & Social Preview",
      type: "object",
      group: "seo",
      fields: [
        defineField({
          name: "title",
          title: "Page Title",
          type: "string",
          validation: (rule) =>
            rule
              .max(70)
              .warning("Short titles are easier to read in search results."),
        }),
        defineField({
          name: "description",
          title: "Search Description",
          type: "text",
          rows: 3,
          validation: (rule) =>
            rule
              .max(170)
              .warning("Search engines may shorten this description."),
        }),
      ],
    }),
    defineField({
      name: "stock",
      title: "Stock",
      type: "number",
      group: "inventory",
      initialValue: 0,
      description: "Number of items in stock",
      validation: (rule) => [
        rule.min(0).error("Stock cannot be negative"),
        rule.integer().error("Stock must be a whole number"),
      ],
    }),
    defineField({
      name: "featured",
      title: "Featured",
      type: "boolean",
      group: "inventory",
      initialValue: false,
      description: "Show on homepage and promotions",
    }),
    defineField({
      name: "assemblyRequired",
      title: "Legacy Assembly Field",
      hidden: true,
      type: "boolean",
      group: "inventory",
      initialValue: false,
      description: "Does this product require assembly?",
    }),
  ],
  preview: {
    select: {
      title: "name",
      subtitle: "category.title",
      media: "images.0",
      price: "price",
    },
    prepare({ title, subtitle, media, price }) {
      return {
        title,
        subtitle: `${subtitle ? subtitle + " • " : ""}₦${price ?? 0}`,
        media,
      };
    },
  },
});
