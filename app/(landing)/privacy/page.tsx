import {
  CustomerCarePage,
  careMetadata,
} from "@/components/storefront/CustomerCarePage";
export function generateMetadata() {
  return careMetadata(
    "privacy",
    "Your privacy",
    "Information about accounts, orders and preferences on the AdirEssence storefront.",
  );
}
export default function Page() {
  return <CustomerCarePage page="privacy" />;
}
