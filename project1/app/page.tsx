import { Navbar } from "@/components/navbar"
import { HeroSection } from "@/components/hero-section"
import { TipsTicker } from "@/components/tips-ticker"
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
import { MobileBottomNav } from "@/components/mobile-bottom-nav"

export default function Home() {
  return (
    <main className="min-h-screen pb-28 md:pb-0">
      <Navbar />
      <SectionDots />

      {/* 1 — HOOK */}
      <HeroSection />
      <TipsTicker />

      {/* 2 — RETENTION: streak + quests */}
      <DailyStreak />

      {/* 3 — CORE ACTION: live scan */}
      <FaceScanWizard />

      {/* 4 — COMMITMENT: daily routine */}
      <DailyTracker />

      {/* 5 — COMMERCE */}
      <ProductRecommendations />

      {/* 6 — LONG-TERM VALUE */}
      <ScanComparison />
      <ProgressCalendar />

      {/* 7 — SOCIAL PROOF + EDUCATION */}
      <FeaturesSection />
      <DiseaseInfoSection />

      <Footer />
      <AiDoctorChat />
      <MobileBottomNav />
    </main>
  )
}
