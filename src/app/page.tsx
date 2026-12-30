import HeroSection from "@/components/sections/HeroSection";
import MarqueeTicker from "@/components/sections/MarqueeTicker";
import UnboxSection from "@/components/sections/UnboxSection";
import AnatomySection from "@/components/sections/AnatomySection";
import DropShowcase from "@/components/sections/DropShowcase";
import HomeDeckJourney from "@/components/home/HomeDeckJourney";

export default function Home() {
  return (
    <>
      <HomeDeckJourney />
      <HeroSection />
      <MarqueeTicker />
      <UnboxSection />
      <AnatomySection />
      <DropShowcase />
    </>
  );
}
