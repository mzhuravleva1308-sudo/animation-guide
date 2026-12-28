import type { Metadata } from "next";
import LabHeroPrototype from "@/components/lab/LabHeroPrototype";


/** Safety TTL. Catalog changes invalidate the `public-content` tag on demand. */
export const revalidate = 86400;
export const metadata: Metadata = {
  title: "Lab — Hero prototype | Resonale",
  robots: { index: false, follow: false },
};

export default function LabHeroPage() {
  return <LabHeroPrototype />;
}
