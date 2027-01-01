import { BasketIcon } from "@sanity/icons/Basket";
import { defineArrayMember, defineField, defineType } from "sanity";
import { ORDER_STATUS_SANITY_LIST } from "@/lib/constants/orderStatus";

export const orderType = defineType({
  name: "order",
  title: "Order",
  type: "document",
  icon: BasketIcon,
  groups: [
    { name: "details", title: "Order Details", default: true },
    { name: "customer", title: "Customer" },
    { name: "payment", title: "Payment" },
  ],
  fields: [
    defineField({
      name: "deliveryAtDispatch",
      title: "Delivery arranged after packing",
      type: "boolean",
      group: "payment",
      readOnly: true,
    }),
    defineField({
      name: "deliveryChoice",
      title: "Delivery after packing",
      type: "string",
      group: "details",
      readOnly: true,
      options: {
        list: [
          { value: "store", title: "Store delivery" },
          { value: "rider", title: "Customer’s own rider" },
        ],
      },
    }),
    defineField({
      name: "riderPickup",
      type: "object",
      group: "details",
      readOnly: true,
      fields: [
        defineField({ name: "instructions", type: "text" }),
        defineField({ name: "carrier", type: "string" }),
        defineField({ name: "riderName", type: "string" }),
        defineField({ name: "reference", type: "string" }),
      ],
    }),
    defineField({
      name: "pickupCode",
      type: "string",
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: "deliveryEnvironment",
      type: "string",
      group: "payment",
      readOnly: true,
    }),
    defineField({
      name: "deliveryPaymentId",
      title: "Separate Paystack delivery reference",
      type: "string",
      group: "payment",
      readOnly: true,
    }),
    defineField({
      name: "deliveryPaymentUrl",
      type: "string",
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: "deliveryBill",
      title: "Delivery quote",
      type: "object",
      group: "payment",
      readOnly: true,
      fields: [
        defineField({ name: "id", type: "string" }),
        defineField({ name: "fee", type: "number" }),
        defineField({ name: "source", type: "string" }),
        defineField({ name: "carrier", type: "string" }),
        defineField({ name: "eta", type: "string" }),
        defineField({ name: "expiresAt", type: "datetime" }),
        defineField({ name: "paidAt", type: "datetime" }),
      ],
    }),
    defineField({
      name: "courierBooking",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "courierCost",
      type: "number",
      group: "payment",
      readOnly: true,
    }),
    defineField({
      name: "courierIndex",
      type: "number",
      hidden: true,
      readOnly: true,
    }),
    defineField({
      name: "courierBatch",
      type: "object",
      hidden: true,
      readOnly: true,
      fields: [
        defineField({ name: "token", type: "string" }),
        defineField({ name: "mode", type: "string" }),
        defineField({ name: "from", type: "string" }),
        defineField({ name: "to", type: "string" }),
        defineField({ name: "expiresAt", type: "datetime" }),
        defineField({
          name: "parcel",
          type: "object",
          fields: [
            defineField({ name: "date", type: "date" }),
            defineField({ name: "kg", type: "number" }),
            defineField({ name: "length", type: "number" }),
            defineField({ name: "width", type: "number" }),
            defineField({ name: "height", type: "number" }),
          ],
        }),
        defineField({
          name: "offers",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              fields: [
                defineField({ name: "carrier", type: "string" }),
                defineField({ name: "fee", type: "number" }),
                defineField({ name: "cost", type: "number" }),
                defineField({ name: "eta", type: "string" }),
                defineField({ name: "pickup", type: "string" }),
                defineField({ name: "serviceCode", type: "string" }),
                defineField({ name: "courierId", type: "string" }),
              ],
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: "workingDays",
      title: "Tailoring in working days",
      type: "boolean",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "carrierStatus",
      title: "Courier update",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "terminalShipmentId",
      title: "Terminal shipment ID",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "terminalService",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "terminalMode",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "terminalState",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "terminalAmount",
      type: "number",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "deliveryDays",
      type: "number",
      readOnly: true,
      group: "details",
    }),
    defineField({
      name: "readyDays",
      type: "number",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "customMin",
      type: "number",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "customMax",
      type: "number",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "deliveryCalculation",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "trackingUrl",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "courierName",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "publicNote",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "packageStage",
      type: "string",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "trackingUpdatedAt",
      type: "datetime",
      group: "details",
      readOnly: true,
    }),
    defineField({
      name: "trackingEvents",
      type: "array",
      readOnly: true,
      group: "details",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({ name: "stage", type: "string" }),
            defineField({ name: "at", type: "datetime" }),
          ],
        }),
      ],
    }),
    defineField({ name: "estimatedDate", type: "date", group: "details" }),
    defineField({ name: "trackingCode", type: "string", group: "details" }),
    defineField({
      name: "tailoringStage",
      type: "string",
      group: "details",
      options: { list: ["queued", "cutting", "sewing", "ready"] },
    }),
    defineField({
      name: "orderNumber",
      type: "string",
      group: "details",
      readOnly: true,
      validation: (rule) => [rule.required().error("Order number is required")],
    }),
    defineField({
      name: "items",
      type: "array",
      group: "details",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({
              name: "customization",
              title: "Colour & Pattern at Purchase",
              type: "fabricSelection",
              readOnly: true,
            }),
            defineField({
              name: "fabricMaterial",
              title: "Fabric Inventory Record",
              type: "reference",
              to: [{ type: "fabricMaterial" }],
              readOnly: true,
            }),
            defineField({
              name: "product",
              type: "reference",
              to: [{ type: "product" }],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "quantity",
              type: "number",
              initialValue: 1,
              validation: (rule) => rule.required().min(1),
            }),
            defineField({
              name: "shippingGrams",
              type: "number",
              readOnly: true,
            }),
            defineField({ name: "hsCode", type: "string", readOnly: true }),
            defineField({
              name: "priceAtPurchase",
              type: "number",
              description: "Price at time of purchase",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "unitCostAtPurchase",
              title: "Unit cost at checkout (NGN)",
              description:
                "Private cost captured for margin reporting. Empty on older orders or when costs are unknown.",
              type: "number",
              readOnly: true,
            }),
            defineField({
              name: "sizing",
              title: "Garment measurements",
              type: "object",
              readOnly: true,
              fields: [
                defineField({ name: "version", type: "number" }),
                defineField({
                  name: "mode",
                  type: "string",
                  options: {
                    list: [
                      { title: "Trouser", value: "trouser" },
                      { title: "Shorts / jorts", value: "shorts" },
                      { title: "Skirt", value: "skirt" },
                    ],
                  },
                }),
                defineField({
                  name: "fitProfile",
                  title: "Fit profile",
                  type: "string",
                  options: {
                    list: [
                      { title: "Men's cut", value: "men" },
                      { title: "Women's cut", value: "women" },
                      { title: "Unisex / custom cut", value: "unisex" },
                    ],
                  },
                }),
                defineField({
                  name: "unit",
                  type: "string",
                  options: {
                    list: [
                      { title: "Inches", value: "in" },
                      { title: "Centimetres", value: "cm" },
                    ],
                  },
                }),
                defineField({ name: "waist", type: "number" }),
                defineField({
                  name: "hip",
                  title: "Hip / seat",
                  type: "number",
                }),
                defineField({ name: "length", type: "number" }),
                defineField({
                  name: "lengthType",
                  title: "Length measurement",
                  type: "string",
                  options: {
                    list: [
                      { title: "Inside leg", value: "insideLeg" },
                      { title: "Shorts inseam", value: "shortInseam" },
                      { title: "Skirt length", value: "skirtLength" },
                    ],
                  },
                }),
              ],
            }),
            defineField({
              name: "heightCm",
              title: "Height (cm)",
              type: "number",
              readOnly: true,
            }),
            defineField({ name: "fulfilment", type: "string", readOnly: true }),
            defineField({
              name: "productName",
              type: "string",
              readOnly: true,
            }),
            defineField({ name: "colour", type: "string", readOnly: true }),
            defineField({
              name: "alphaSize",
              title: "Selected size",
              type: "string",
              readOnly: true,
              options: {
                list: ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
              },
            }),
          ],
          preview: {
            select: {
              title: "product.name",
              quantity: "quantity",
              price: "priceAtPurchase",
              media: "product.images.0",
            },
            prepare({ title, quantity, price, media }) {
              return {
                title: title ?? "Product",
                subtitle: `Qty: ${quantity} • ₦${price}`,
                media,
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: "total",
      type: "number",
      group: "details",
      readOnly: true,
      description: "Total order amount in NGN",
    }),
    defineField({
      name: "status",
      type: "string",
      group: "details",
      initialValue: "paid",
      options: {
        list: ORDER_STATUS_SANITY_LIST,
        layout: "radio",
      },
    }),
    defineField({
      name: "customer",
      type: "reference",
      to: [{ type: "customer" }],
      group: "customer",
      description: "Reference to the customer record",
    }),
    defineField({
      name: "clerkUserId",
      type: "string",
      group: "customer",
      readOnly: true,
      description: "Clerk user ID",
    }),
    defineField({
      name: "email",
      type: "string",
      group: "customer",
      readOnly: true,
    }),
    defineField({
      name: "address",
      type: "object",
      group: "customer",
      fields: [
        defineField({ name: "name", type: "string", title: "Full Name" }),
        defineField({ name: "line1", type: "string", title: "Address Line 1" }),
        defineField({ name: "line2", type: "string", title: "Address Line 2" }),
        defineField({ name: "city", type: "string" }),
        defineField({ name: "state", type: "string", title: "State / Region" }),
        defineField({ name: "postcode", type: "string", title: "Postcode" }),
        defineField({ name: "country", type: "string" }),
        defineField({ name: "email", type: "string", title: "Contact Email" }),
        defineField({ name: "phone", type: "string", title: "Phone" }),
        defineField({
          name: "dropoff",
          type: "object",
          hidden: true,
          readOnly: true,
          fields: [
            defineField({ name: "lat", type: "number" }),
            defineField({ name: "lng", type: "number" }),
          ],
        }),
      ],
    }),
    defineField({
      name: "paymentId",
      type: "string",
      group: "payment",
      readOnly: true,
      description: "Generic payment transaction or reference ID",
    }),
    defineField({
      name: "paymentProvider",
      type: "string",
      group: "payment",
      readOnly: true,
      description: "Payment gateway provider used for transaction (Paystack)",
    }),
    defineField({
      name: "shippingFee",
      type: "number",
      group: "details",
      readOnly: true,
      description: "Shipping and transportation fee charged in NGN",
    }),
    defineField({
      name: "serviceCharge",
      type: "number",
      group: "details",
      readOnly: true,
      description: "Payment gateway service charge fee in NGN",
    }),
    defineField({
      name: "createdAt",
      type: "datetime",
      group: "details",
      readOnly: true,
      initialValue: () => new Date().toISOString(),
    }),
    defineField({
      name: "inventoryIssue",
      title: "Inventory Issue",
      type: "object",
      group: "details",
      readOnly: true,
      hidden: ({ document }) => document?.status !== "inventory_issue",
      fields: [
        defineField({ name: "reason", type: "text", rows: 3 }),
        defineField({ name: "detectedAt", type: "datetime" }),
        defineField({
          name: "items",
          type: "array",
          of: [
            defineArrayMember({
              type: "object",
              fields: [
                defineField({ name: "productId", type: "string" }),
                defineField({ name: "name", type: "string" }),
                defineField({ name: "requested", type: "number" }),
                defineField({ name: "available", type: "number" }),
                defineField({
                  name: "unit",
                  title: "Stock Unit",
                  type: "string",
                  options: {
                    list: [
                      { title: "Metres", value: "m" },
                      { title: "Pieces", value: "pieces" },
                    ],
                  },
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {
    select: {
      orderNumber: "orderNumber",
      email: "email",
      total: "total",
      status: "status",
    },
    prepare({ orderNumber, email, total, status }) {
      return {
        title: `Order ${orderNumber ?? "N/A"}`,
        subtitle: `${email ?? "No email"} • ₦${total ?? 0} • ${status ?? "paid"}`,
      };
    },
  },
  orderings: [
    {
      title: "Newest First",
      name: "createdAtDesc",
      by: [{ field: "createdAt", direction: "desc" }],
    },
  ],
});
