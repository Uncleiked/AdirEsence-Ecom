import { SparklesIcon } from "@sanity/icons/Sparkles";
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
      title: "Floating Hero Jorts",
      type: "reference",
      to: [{ type: "product" }],
      options: {
        filter: 'category->slug.current == "shorts" || name match "*jort*"',
      },
      group: "hero",
      description:
        "Choose the jorts. A transparent first image creates the floating sculpture; an optional second image textures the reverse. The homepage finds your jorts automatically when this is empty.",
    }),
    defineField({
      name: "secondaryProduct",
      title: "Second Hero Product",
      hidden: true,
      deprecated: {
        reason: "The hero now displays one interactive pair of jorts.",
      },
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
