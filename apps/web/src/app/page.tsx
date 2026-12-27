import { FeaturedListingsSection } from "@/components/home/FeaturedListingsSection";
import { HeroSection } from "@/components/home/HeroSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { PopularCategoriesSection } from "@/components/home/PopularCategoriesSection";
import { SellerCtaSection } from "@/components/home/SellerCtaSection";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { WhyChooseSection } from "@/components/home/WhyChooseSection";

export default function HomePage() {
  return (
    <main className="min-h-[calc(100vh-4rem)]">
      <HeroSection />
      <FeaturedListingsSection />
      <HowItWorksSection />
      <PopularCategoriesSection />
      <WhyChooseSection />
      <TestimonialsSection />
      <SellerCtaSection />
    </main>
  );
}
