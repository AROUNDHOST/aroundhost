import type { Metadata } from "next";
import ShopCatalog from "@/components/shop/ShopCatalog";

export const metadata: Metadata = {
  title: "Shop — Edition 01 & Bundles",
  description:
    "Acquire AROUND Edition 01 (Kinetic Geometry) single deck, Half-Brick 6 decks or Full Brick 12 decks. Worldwide shipping from Milano.",
};

export default function ShopPage() {
  return <ShopCatalog />;
}
