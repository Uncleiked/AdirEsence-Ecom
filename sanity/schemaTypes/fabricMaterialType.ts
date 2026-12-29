import { defineField, defineType } from "sanity";
export const fabricMaterialType = defineType({
  name: "fabricMaterial",
  title: "Fabric Material Inventory",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Material Name / SKU",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "pattern",
      title: "Fabric Pattern",
      type: "reference",
      to: [{ type: "fabricPattern" }],
      validation: (r) => r.required(),
    }),
    defineField({
      name: "colorName",
      title: "Dye Colour Name",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "colorHex",
      title: "Dye Colour (Hex)",
      type: "string",
      description: "For example #24528b. Used for the colour chip only.",
      validation: (r) => r.required().regex(/^#[a-fA-F0-9]{6}$/),
    }),
    defineField({
      name: "stockMeters",
      title: "Available Fabric (Metres)",
      type: "number",
      description:
        "Shared across ALL garments using this exact pattern and colour. Enter measured stock, to two decimal places. Paid orders deduct this inventory atomically.",
      initialValue: 0,
      validation: (r) => r.required().min(0).max(100000).precision(2),
    }),
    defineField({
      name: "stockYards",
      title: "Remaining yards",
      type: "number",
      readOnly: true,
      description:
        "Set the balance in Admin → Fabrics. For rolls counted in yards, this is the exact amount. Overwriting metres in Studio switches to metre accounting.",
    }),
    defineField({
      name: "enabled",
      title: "Allow sales from this roll",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "notes",
      title: "Stock Notes",
      type: "text",
      rows: 3,
    }),
  ],
  preview: {
    select: {
      title: "name",
      stock: "stockMeters",
      color: "colorName",
      media: "pattern.texture",
    },
    prepare({ title, stock, color, media }) {
      return {
        title,
        subtitle: `${color || ""} · ${stock ?? 0} m available`,
        media,
      };
    },
  },
});
