import {
  CustomerCarePage,
  careMetadata,
} from "@/components/storefront/CustomerCarePage";
export function generateMetadata() {
  return careMetadata(
    "size-guide",
    "Size guide",
    "Find your fit with AdirEssence. Compare letter sizes, waist, hips and height for tops, trousers, jorts and skirts.",
  );
}
export default function Page() {
  return <CustomerCarePage page="size-guide" />;
}
