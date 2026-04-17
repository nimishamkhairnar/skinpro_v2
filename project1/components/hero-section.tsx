"use client"

import { Button } from "@/components/ui/button"
import { Upload, Camera, Shield, Zap, Heart, Sparkles } from "lucide-react"
import Link from "next/link"

export function HeroSection() {
  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center pt-16 overflow-hidden">
      {/* Animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/5" />

      {/* Animated floating blobs */}
      <div className="absolute top-20 left-[10%] w-72 h-72 sm:w-96 sm:h-96 bg-primary/10 rounded-full blur-3xl animate-blob" />
      <div className="absolute top-40 right-[10%] w-72 h-72 sm:w-96 sm:h-96 bg-secondary/10 rounded-full blur-3xl animate-blob-reverse animation-delay-2000" />
      <div className="absolute bottom-20 left-[30%] w-64 h-64 sm:w-80 sm:h-80 bg-primary/8 rounded-full blur-3xl animate-blob animation-delay-4000" />

      {/* Dot pattern overlay */}
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiM5QzkyQUMiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="text-center max-w-4xl mx-auto">
          {/* Badge */}
          <div className="animate-fade-in-up inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6 sm:mb-8">
            <Sparkles className="w-4 h-4 animate-pulse" />
            AI-Powered Healthcare Technology
          </div>

          {/* Main Heading */}
          <h1 className="animate-fade-in-up delay-100 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold leading-[1.1] tracking-tight mb-5 sm:mb-6">
            <span className="text-foreground">SkinInsight </span>
            <span className="gradient-text">AI Pro</span>
          </h1>

          <p className="animate-fade-in-up delay-200 text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-3 sm:mb-4 text-pretty leading-relaxed px-2">
            Understand your skin. Improve it with AI guidance.
          </p>

          {/* Calming Message */}
          <p className="animate-fade-in-up delay-300 text-sm sm:text-base text-secondary font-medium max-w-xl mx-auto mb-8 sm:mb-10 text-pretty px-2">
            {"Don't stress about your skin — we're here to help you."}
          </p>

          {/* CTA Buttons */}
          <div className="animate-fade-in-up delay-400 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 mb-12 sm:mb-16 px-4">
            <Button size="lg" asChild className="gap-2.5 w-full sm:w-auto px-8 text-base sm:text-lg h-12 sm:h-14 shadow-lg shadow-primary/25 animate-pulse-glow rounded-xl font-semibold">
              <Link href="#prediction">
                <Camera className="w-5 h-5" />
                Live Scan
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="gap-2.5 w-full sm:w-auto px-8 text-base sm:text-lg h-12 sm:h-14 rounded-xl font-semibold border-2 hover:bg-primary/5 hover:border-primary/50 transition-all">
              <Link href="#prediction">
                <Upload className="w-5 h-5" />
                Upload Image
              </Link>
            </Button>
          </div>

          {/* Trust Indicators */}
          <div className="animate-fade-in-up delay-500 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto px-2">
            <div className="glass-card flex items-center justify-center gap-3 p-4 sm:p-5 rounded-2xl bg-card/60 border border-border/50 backdrop-blur-sm">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-foreground text-sm sm:text-base">Privacy First</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Images Not Stored</p>
              </div>
            </div>
            <div className="glass-card flex items-center justify-center gap-3 p-4 sm:p-5 rounded-2xl bg-card/60 border border-border/50 backdrop-blur-sm">
              <div className="w-11 h-11 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5 text-secondary" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-foreground text-sm sm:text-base">Real-time AI</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Instant Results</p>
              </div>
            </div>
            <div className="glass-card flex items-center justify-center gap-3 p-4 sm:p-5 rounded-2xl bg-card/60 border border-border/50 backdrop-blur-sm">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5 text-primary" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-foreground text-sm sm:text-base">Health Insights</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Diet & Lifestyle</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent" />
    </section>
  )
}
