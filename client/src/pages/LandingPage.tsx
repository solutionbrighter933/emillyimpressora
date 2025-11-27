import { useEffect } from "react";
import ParticleBackground from "@/components/landing/ParticleBackground";
import Header from "@/components/landing/Header";
import HeroSection from "@/components/landing/HeroSection";
import FeaturesSection from "@/components/landing/FeaturesSection";
import SpecificationsSection from "@/components/landing/SpecificationsSection";
import ReviewsSection from "@/components/landing/ReviewsSection";
import BenefitsSection from "@/components/landing/BenefitsSection";
import CTASection from "@/components/landing/CTASection";
import Footer from "@/components/landing/Footer";
import EmillyChat from "@/components/EmillyChat";
import { trackViewContent } from "@/lib/metaPixel";

export default function LandingPage() {
  useEffect(() => {
    trackViewContent('iDPRT MT610 - Impressora Térmica Inkless', 'impressora_termica', 39.98);
  }, []);

  return (
    <div className="relative min-h-screen bg-background" data-testid="landing-page">
      <ParticleBackground />
      <Header />
      <main className="relative z-10">
        <HeroSection />
        <FeaturesSection />
        <SpecificationsSection />
        <ReviewsSection />
        <BenefitsSection />
        <CTASection />
      </main>
      <Footer />
      <EmillyChat />
    </div>
  );
}
