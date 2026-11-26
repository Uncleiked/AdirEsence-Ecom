import {
  CustomerCarePage,
  careMetadata,
} from "@/components/storefront/CustomerCarePage";
export function generateMetadata() {
  return careMetadata(
    "size-guide",
    "Size guide",
    "Find your fit with AdirEssence. Choose letter sizes for tops and the right waist, hip and length measurements for trousers, jorts and skirts.",
  );
}
export default function Page() {
  return <CustomerCarePage page="size-guide" />;
}
