import { defineField, defineType } from "sanity";
export const fabricSelectionType = defineType({
  name: "fabricSelection",
  title: "Chosen Colour & Pattern",
  type: "object",
  fields: [
    defineField({
      name: "version",
      title: "Configuration Version",
      type: "number",
      readOnly: true,
    }),
    defineField({
      name: "materialId",
      title: "Fabric Inventory ID",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "patternId",
      title: "Pattern ID",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "patternName",
      title: "Pattern",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "colorName",
      title: "Dye Colour",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "colorHex",
      title: "Dye Hex",
      type: "string",
      readOnly: true,
    }),
    defineField({
      name: "textureUrl",
      title: "Pattern Texture at Purchase",
      type: "url",
      readOnly: true,
    }),
    defineField({
      name: "originalColorHex",
      title: "Original Photographed Dye",
      type: "string",
      readOnly: true,
      description:
        "Keeps the original colour's photograph unchanged in the bag and order preview.",
    }),
    defineField({
      name: "fabricUsageYards",
      title: "Cut per garment (yd)",
      type: "number",
      readOnly: true,
    }),
    defineField({
      name: "fabricUsageCm",
      title: "Fabric Used per Garment (Centimetres)",
      type: "number",
      readOnly: true,
    }),
  ],
  preview: { select: { title: "patternName", subtitle: "colorName" } },
});
