import { Header } from "@/components/layout/AppHeader";
import { HeroHome } from "@/components/home/HomeHeroSection";
import { SolutionsSection } from "@/components/home/HomeSolutionsSection";
import { ImpactSection } from "@/components/home/HomeImpactSection";
import { TestimonialsSection } from "@/components/home/HomeTestimonialsSection";
import { CtaSection } from "@/components/home/HomeCtaSection";
import { Footer } from "@/components/layout/AppFooter";
import { MobileNav } from "@/components/layout/BottomMobileNav";
import { usePageTracking } from "@/hooks/useAnalytics";

const Home = () => {
  usePageTracking();
  
  return (
    <div className="app-page">
      <Header />
      <main>
        <HeroHome />
        <SolutionsSection />
        <ImpactSection />
        <TestimonialsSection />
        <CtaSection />
      </main>
      <Footer />
      <MobileNav />
    </div>
  );
};

export default Home;
