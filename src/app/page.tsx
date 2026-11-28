import { LandingHeader } from "@/components/landing/landing-header";
import { Hero } from "@/components/landing/hero";
import { Features, HowItWorks, Intro } from "@/components/landing/sections";
import { AnatomyPreview, FinalCta, GlobalSection, LandingFooter, SafetySection, TrackingPreview, TrustSection } from "@/components/landing/previews";

export default function LandingPage() {
  return (
    <div className="bg-noise relative min-h-dvh overflow-x-clip">
      <LandingHeader />
      <main>
        <Hero />
        <Intro />
        <Features />
        <HowItWorks />
        <AnatomyPreview />
        <TrackingPreview />
        <SafetySection />
        <GlobalSection />
        <TrustSection />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
