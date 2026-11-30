import type { StructureResolver } from "sanity/structure";

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      S.listItem()
        .title("Storefront & Homepage")
        .child(S.document().schemaType("storefront").documentId("storefront")),
      S.documentTypeListItem("product").title("Products & Sizing"),
      S.documentTypeListItem("category").title("Categories & Size Modes"),
      S.documentTypeListItem("fabricPattern").title("Shared Fabric Patterns"),
      S.documentTypeListItem("fabricMaterial").title(
        "Fabric Stock · Colours & Metres",
      ),
      S.documentTypeListItem("customerCare").title("Customer Care & Policies"),
      S.divider(),
      S.listItem()
        .title("Previous Hero & Sequence")
        .child(S.document().schemaType("hero").documentId("hero")),
      S.listItem()
        .title("About Page Story")
        .child(S.document().schemaType("about").documentId("about")),
      S.listItem()
        .title("Site Settings")
        .child(
          S.document().schemaType("siteSettings").documentId("siteSettings"),
        ),
      S.divider(),
      ...S.documentTypeListItems().filter(
        (listItem) =>
          ![
            "siteSettings",
            "hero",
            "about",
            "landingPage",
            "storefront",
            "customerCare",
            "product",
            "category",
            "fabricPattern",
            "fabricMaterial",
          ].includes(listItem.getId() as string),
      ),
    ]);
