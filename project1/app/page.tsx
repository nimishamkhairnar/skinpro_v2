import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { TipsTicker } from "@/components/tips-ticker"
import { HowItWorks } from "@/components/how-it-works"
import { FeaturesSection } from "@/components/features-section"
import { FaceScanWizard } from "@/components/face-scan-wizard"
import { DailyStreak } from "@/components/daily-streak"
import { DailyTracker } from "@/components/daily-tracker"
import { ProductRecommendations } from "@/components/product-recommendations"
import { ScanComparison } from "@/components/scan-comparison"
import { ProgressCalendar } from "@/components/progress-calendar"
import { DiseaseInfoSection } from "@/components/disease-info-section"
import { Footer } from "@/components/footer"
import { AiDoctorChat } from "@/components/ai-doctor-chat"
import { SectionDots } from "@/components/section-dots"

export default function Home() {
  return (
    <main className="min-h-screen">
      <Navbar />
      <SectionDots />
      <HeroSection />
      <TipsTicker />
      <HowItWorks />
      <FeaturesSection />
      <DailyStreak />
      <FaceScanWizard />
      <DailyTracker />
      <ProductRecommendations />
      <ScanComparison />
      <ProgressCalendar />
      <DiseaseInfoSection />
      <Footer />
      <AiDoctorChat />
    </main>
  )
}
