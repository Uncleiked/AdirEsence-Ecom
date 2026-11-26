import {
  CustomerCarePage,
  careMetadata,
} from "@/components/storefront/CustomerCarePage";
export function generateMetadata() {
  return careMetadata(
    "faq",
    "Your questions",
    "Find answers about AdirEssence sizing, payments, delivery and orders.",
  );
}
export default function Page() {
  return <CustomerCarePage page="faq" />;
}
