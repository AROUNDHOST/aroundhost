import HeroSection from "@/components/sections/HeroSection";
import MarqueeTicker from "@/components/sections/MarqueeTicker";
import DropShowcase from "@/components/sections/DropShowcase";
import AnatomySection from "@/components/sections/AnatomySection";
import BundleBuilder from "@/components/sections/BundleBuilder";
import MotionGallery from "@/components/sections/MotionGallery";
import ArchivePreview from "@/components/sections/ArchivePreview";

export default function Home() {
  return (
    <>
      <HeroSection />
      <MarqueeTicker />
      <DropShowcase />
      <AnatomySection />
      <BundleBuilder />
      <MotionGallery />
      <ArchivePreview />
    </>
  );
}
