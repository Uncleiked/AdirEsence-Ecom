import { Rider } from "./Rider";
export const metadata = {
  title: "Delivery updates",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function RiderPage() {
  return <Rider />;
}
