import { TagIcon } from "@sanity/icons/Tag";
import { defineField, defineType } from "sanity";

export const categoryType = defineType({
  name: "category",
  title: "Category",
  type: "document",
  icon: TagIcon,
  fields: [
    defineField({
      name: "title",
      type: "string",
      validation: (rule) => [
        rule.required().error("Category title is required"),
      ],
    }),
    defineField({
      name: "slug",
      type: "slug",
      options: {
        source: "title",
        maxLength: 96,
      },
      validation: (rule) => [
        rule.required().error("Slug is required for URL generation"),
      ],
    }),
    defineField({
      name: "image",
      type: "image",
      options: {
        hotspot: true,
      },
      description: "Category thumbnail image",
    }),
    defineField({
      name: "sizingMode",
      title: "Size selection for other categories",
      type: "string",
      initialValue: "none",
      description:
        "Garment categories use letter sizes. Trousers, gowns, jumpsuits and two-piece sets also require height. Accessories skip sizing. This setting is a fallback for other category slugs.",
      options: {
        list: [
          { title: "No sizing", value: "none" },
          {
            title: "Letter sizes · S to 5XL",
            value: "alpha",
          },
          { title: "Trousers · legacy, now letter sizes", value: "trouser" },
          {
            title: "Shorts / jorts · legacy, now letter sizes",
            value: "shorts",
          },
          {
            title: "Skirts · legacy, now letter sizes",
            value: "skirt",
          },
        ],
        layout: "radio",
      },
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {
      title: "title",
      media: "image",
    },
  },
});
