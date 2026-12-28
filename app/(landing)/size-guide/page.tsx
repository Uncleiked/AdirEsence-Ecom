import {
  CustomerCarePage,
  careMetadata,
} from "@/components/storefront/CustomerCarePage";
export function generateMetadata() {
  return careMetadata(
    "size-guide",
    "Size guide",
    "Find your fit with AdirEssence. Compare chest and waist measurements for tops, and check sizing and lengths for dresses and bottoms.",
  );
}
export default function Page() {
  return <CustomerCarePage page="size-guide" />;
}
