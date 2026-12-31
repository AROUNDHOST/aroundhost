import type { Metadata } from "next";
import MovesLibrary from "@/components/sections/MovesLibrary";

export const metadata: Metadata = {
  title: "Moves — Video Tutorials by Level",
  description: "Cardistry video tutorials by AROUND: fans, packet cuts and isolations from foundation to advanced.",
};

export default function MovesPage() {
  return <MovesLibrary />;
}
