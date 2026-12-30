import type { Metadata } from "next";
import MovesLibrary from "@/components/sections/MovesLibrary";

export const metadata: Metadata = {
  title: "Moves Library // AROUND",
  description: "Explore cardistry techniques through interactive 3D move studies.",
};

export default function MovesPage() {
  return <MovesLibrary />;
}
