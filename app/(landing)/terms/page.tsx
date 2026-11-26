import {
  CustomerCarePage,
  careMetadata,
} from "@/components/storefront/CustomerCarePage";
export function generateMetadata() {
  return careMetadata(
    "terms",
    "Shopping with us",
    "Information about choosing a piece, sizing, prices and ordering from AdirEssence.",
  );
}
export default function Page() {
  return <CustomerCarePage page="terms" />;
}
