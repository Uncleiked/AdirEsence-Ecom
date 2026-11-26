import {
  CustomerCarePage,
  careMetadata,
} from "@/components/storefront/CustomerCarePage";
export function generateMetadata() {
  return careMetadata(
    "shipping-returns",
    "Shipping & returns",
    "Read AdirEssence delivery information, current shipping charges and how to request help with a return.",
  );
}
export default function Page() {
  return <CustomerCarePage page="shipping-returns" />;
}
