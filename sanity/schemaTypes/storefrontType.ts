import { SparklesIcon } from "@sanity/icons";
import { defineField, defineType } from "sanity";

export const storefrontType = defineType({
  name: "storefront",
  title: "Storefront",
  type: "document",
  icon: SparklesIcon,
  groups: [
    { name: "hero", title: "Homepage Hero", default: true },
    { name: "collection", title: "Featured Collection" },
    { name: "story", title: "Brand Story" },
  ],
  fields: [
    defineField({
      name: "heroHeading",
      title: "Hero Heading",
      type: "text",
      rows: 2,
      group: "hero",
      initialValue: "Culture.\nWorn your way.",
      validation: (rule) => rule.max(70),
    }),
    defineField({
      name: "heroCopy",
      title: "Hero Introduction",
      type: "text",
      rows: 3,
      group: "hero",
      initialValue:
        "Heritage in the pattern. A little you in every piece. Discover Adire made for your everyday.",
    }),
    defineField({
      name: "heroProduct",
      title: "Main Hero Product",
      type: "reference",
      to: [{ type: "product" }],
      group: "hero",
      description:
        "Choose a product with a clear garment cutout. Its real product image and link appear in the hero.",
    }),
    defineField({
      name: "secondaryProduct",
      title: "Second Hero Product",
      type: "reference",
      to: [{ type: "product" }],
      group: "hero",
    }),
    defineField({
      name: "collectionHeading",
      title: "Collection Heading",
      type: "string",
      group: "collection",
      initialValue: "A pattern for every personality.",
    }),
    defineField({
      name: "featuredProducts",
      title: "Curated Homepage Products",
      type: "array",
      group: "collection",
      of: [{ type: "reference", to: [{ type: "product" }] }],
      validation: (rule) => rule.unique().max(8),
      description:
        "Drag to reorder. When empty, Adire-named products are used automatically.",
    }),
    defineField({
      name: "storyHeading",
      title: "Story Heading",
      type: "text",
      rows: 2,
      group: "story",
      initialValue: "Old roots.\nNew expression.",
    }),
    defineField({
      name: "storyCopy",
      title: "Story Introduction",
      type: "text",
      rows: 5,
      group: "story",
    }),
    defineField({
      name: "storyImage",
      title: "Story Photograph",
      type: "image",
      options: { hotspot: true },
      group: "story",
      fields: [
        defineField({ name: "alt", title: "Alternative Text", type: "string" }),
      ],
    }),
  ],
  preview: {
    prepare: () => ({
      title: "AdirEssence Storefront",
      subtitle: "Homepage imagery, collection and story",
    }),
  },
});
