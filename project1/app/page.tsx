import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { HowItWorks } from "@/components/how-it-works"
import { FeaturesSection } from "@/components/features-section"
import { PredictionSection } from "@/components/prediction-section"
import { ProgressSection } from "@/components/progress-section"
import { DiseaseInfoSection } from "@/components/disease-info-section"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <HeroSection />
      <HowItWorks />
      <FeaturesSection />
      <PredictionSection />
      <ProgressSection />
      <DiseaseInfoSection />
      <Footer />
    </main>
  )
}
