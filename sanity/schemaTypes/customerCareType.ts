import { HelpCircleIcon } from "@sanity/icons/HelpCircle";
import { defineField, defineType } from "sanity";

export const customerCareType = defineType({
  name: "customerCare",
  title: "Customer Care Page",
  type: "document",
  icon: HelpCircleIcon,
  fields: [
    defineField({
      name: "title",
      title: "Page Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "page",
      title: "Page",
      type: "string",
      options: {
        list: [
          { title: "Shipping & Returns", value: "shipping-returns" },
          { title: "Frequently Asked Questions", value: "faq" },
          { title: "Size Guide", value: "size-guide" },
          { title: "Privacy Policy", value: "privacy" },
          { title: "Terms & Conditions", value: "terms" },
        ],
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "introduction",
      title: "Introduction",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "sections",
      title: "Page Sections",
      type: "array",
      of: [
        {
          type: "object",
          name: "careSection",
          title: "Section",
          fields: [
            defineField({
              name: "heading",
              title: "Heading / Question",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "body",
              title: "Content / Answer",
              type: "text",
              rows: 6,
              validation: (rule) => rule.required(),
              description:
                "Use actual business policies. Include accurate timeframes, exclusions and contact instructions where applicable.",
            }),
          ],
          preview: { select: { title: "heading", subtitle: "body" } },
        },
      ],
    }),
    defineField({
      name: "seoDescription",
      title: "Search Description",
      type: "text",
      rows: 3,
      validation: (rule) => rule.max(170),
    }),
  ],
  preview: { select: { title: "title", subtitle: "page" } },
});
