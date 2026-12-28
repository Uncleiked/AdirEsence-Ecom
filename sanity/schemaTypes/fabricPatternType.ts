import { defineField, defineType } from "sanity";
export const fabricPatternType = defineType({
  name: "fabricPattern",
  title: "Fabric Pattern",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Pattern Name",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "slug",
      title: "Pattern Slug",
      type: "slug",
      options: { source: "name" },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "texture",
      title: "Repeat Texture",
      type: "image",
      description:
        "Optional internal fabric swatch. Product photos stay unchanged.",
    }),
    defineField({
      name: "enabled",
      title: "Show Pattern in Customizer",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "sortOrder",
      title: "Display Order",
      type: "number",
      initialValue: 0,
    }),
  ],
  preview: { select: { title: "name", media: "texture" } },
});
