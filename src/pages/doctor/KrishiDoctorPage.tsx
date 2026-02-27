import { Header } from "@/components/layout/AppHeader";
import { HeroSection } from "@/components/doctor/DoctorHeroSection";
import { ImageUpload } from "@/components/doctor/PlantImageUploadPanel";
import { CommonPests } from "@/components/doctor/CommonPestLibrary";
import { FeaturesSection } from "@/components/doctor/DoctorFeaturesSection";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { usePageTracking } from "@/hooks/useAnalytics";

const KrishiDoctor = () => {
  usePageTracking();
  
  return (
    <div className="app-page">
      <Header />
      <main>
        <HeroSection />
        <ImageUpload />
        <CommonPests />
        <FeaturesSection />
      </main>
      <MobileNav />
    </div>
  );
};

export default KrishiDoctor;
