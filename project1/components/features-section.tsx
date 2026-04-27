"use client"

import {
  ScanFace,
  Layers,
  MessageCircle,
  Calendar,
  Pill,
  Lock,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export function FeaturesSection() {
  return (
    <section className="py-16 sm:py-24 relative overflow-hidden">
      <div className="absolute inset-0 mesh-dots opacity-20" />
      <div className="absolute top-0 left-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-fuchsia-500/5 rounded-full blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <div className="text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest mb-4">
            <Sparkles className="w-3 h-3" /> Features
          </div>
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-foreground mb-4 tracking-tighter leading-[0.95] text-balance">
            Everything you need to{" "}
            <span className="gradient-text-aurora">glow up</span>
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto text-pretty text-base sm:text-lg">
            One scan unlocks a complete skincare workflow — from diagnosis to daily routine to long-term progress.
          </p>
        </div>

        {/* Bento grid */}
        <div className="grid grid-cols-6 auto-rows-[minmax(140px,auto)] gap-4 sm:gap-5">

          {/* HERO feature — spans 4 cols × 2 rows on lg */}
          <div className="col-span-6 lg:col-span-4 lg:row-span-2 relative rounded-3xl overflow-hidden border border-border/60 bg-gradient-to-br from-primary/8 via-fuchsia-500/8 to-amber-500/8 p-6 sm:p-8 lift-on-hover group">
            <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-br from-primary/30 to-fuchsia-500/30 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-700" />
            <div className="relative">
              <div className="inline-flex w-14 h-14 rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 items-center justify-center shadow-glow-primary mb-5">
                <ScanFace className="w-7 h-7 text-white" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-3">Live multi-angle face scan</h3>
              <p className="text-muted-foreground text-sm sm:text-base leading-relaxed mb-5 max-w-md">
                Real-time face detection auto-captures front + both sides for a true 3D read. Each angle is analysed for 10 concerns and mapped to your face regions — no manual tagging.
              </p>
              <div className="flex flex-wrap gap-2 mb-5">
                {["Auto-capture", "Quality gates", "Region map", "Privacy-first"].map((c) => (
                  <span key={c} className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-card border border-border/60 text-foreground/80">
                    {c}
                  </span>
                ))}
              </div>
              <Link href="/#prediction" className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:gap-2 transition-all">
                Try it now →
              </Link>

              {/* Visual mock */}
              <div className="hidden lg:block absolute right-6 bottom-6 w-44 aspect-[4/5] rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 to-indigo-950 border border-white/10 shadow-2xl">
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative w-[78%] aspect-square">
                    <div className="absolute inset-0 rounded-full border-2 border-emerald-400/40" />
                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-400 animate-spin" style={{ animationDuration: "3s" }} />
                  </div>
                </div>
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[8px] font-bold backdrop-blur">● LIVE</span>
                </div>
              </div>
            </div>
          </div>

          {/* 10 concerns */}
          <div className="col-span-6 sm:col-span-3 lg:col-span-2 rounded-3xl border border-border/60 bg-gradient-to-br from-emerald-500/5 to-teal-500/5 p-6 lift-on-hover group relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/15 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center shadow-md mb-4">
                <Layers className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-extrabold mb-2">10 concern scores</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Acne, pigmentation, redness, oiliness, hydration, pores, wrinkles, dullness, tone &amp; texture.
              </p>
            </div>
          </div>

          {/* Ingredients */}
          <div className="col-span-6 sm:col-span-3 lg:col-span-2 rounded-3xl border border-border/60 bg-gradient-to-br from-amber-500/5 to-orange-500/5 p-6 lift-on-hover group relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-amber-500/15 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-md mb-4">
                <Pill className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-extrabold mb-2">Ingredient priority</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Niacinamide, retinol, AHAs, SPF — ranked by what your skin actually needs.
              </p>
            </div>
          </div>

          {/* AI doctor chat */}
          <div className="col-span-6 sm:col-span-3 lg:col-span-3 rounded-3xl border border-border/60 bg-gradient-to-br from-blue-500/5 via-indigo-500/5 to-purple-500/5 p-6 lift-on-hover group relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-48 h-48 bg-blue-500/15 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-md">
                  <MessageCircle className="w-6 h-6 text-white" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">● ONLINE</span>
              </div>
              <h3 className="text-lg font-extrabold mb-2">AI skin coach</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                Stream answers about your routine, ingredients, and concerns 24/7 — every reply tailored to your latest scan.
              </p>
              <div className="space-y-1.5 max-w-xs">
                <div className="text-[11px] px-3 py-1.5 rounded-2xl rounded-bl-sm bg-card border border-border/60 inline-block">
                  What's the best SPF for combo skin?
                </div>
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="col-span-6 sm:col-span-3 lg:col-span-3 rounded-3xl border border-border/60 bg-gradient-to-br from-fuchsia-500/5 via-pink-500/5 to-rose-500/5 p-6 lift-on-hover group relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-48 h-48 bg-fuchsia-500/15 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <div className="relative">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-fuchsia-500 to-pink-500 flex items-center justify-center shadow-md">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-600 border border-fuchsia-500/30">+18% AVG</span>
              </div>
              <h3 className="text-lg font-extrabold mb-2">Track your glow</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                Daily routine, water, streaks, and a calendar of every scan so you can see your skin improve over time.
              </p>
              {/* mini progress dots */}
              <div className="flex gap-1">
                {[40, 55, 60, 68, 72, 78, 82].map((v, i) => (
                  <div key={i} className="flex-1 rounded-full bg-gradient-to-t from-fuchsia-400 to-pink-400" style={{ height: `${v / 4}px`, minHeight: 8 }} />
                ))}
              </div>
            </div>
          </div>

          {/* Privacy */}
          <div className="col-span-6 sm:col-span-3 lg:col-span-2 rounded-3xl border border-border/60 bg-gradient-to-br from-slate-500/5 to-zinc-500/5 p-6 lift-on-hover group relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-slate-500/15 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-slate-700 to-zinc-700 flex items-center justify-center shadow-md mb-4">
                <Lock className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-extrabold mb-2">Private by design</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Frames processed locally. No images stored on our servers — ever.
              </p>
            </div>
          </div>

          {/* Speed */}
          <div className="col-span-6 sm:col-span-3 lg:col-span-2 rounded-3xl border border-border/60 bg-gradient-to-br from-yellow-500/5 to-amber-500/5 p-6 lift-on-hover group relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-yellow-500/15 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-yellow-400 to-amber-500 flex items-center justify-center shadow-md mb-4">
                <Zap className="w-6 h-6 text-white" fill="currentColor" />
              </div>
              <h3 className="text-lg font-extrabold mb-2">Under 30 seconds</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                From open-app to full report — faster than your morning coffee brew.
              </p>
            </div>
          </div>

          {/* Calendar */}
          <div className="col-span-6 sm:col-span-3 lg:col-span-2 rounded-3xl border border-border/60 bg-gradient-to-br from-cyan-500/5 to-sky-500/5 p-6 lift-on-hover group relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-cyan-500/15 rounded-full blur-2xl group-hover:scale-110 transition-transform duration-500" />
            <div className="relative">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-sky-500 flex items-center justify-center shadow-md mb-4">
                <Calendar className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-extrabold mb-2">Glow calendar</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Every scan timestamped on a streak calendar. Look back, see how far you've come.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 sm:mt-16 text-center">
          <Button size="xl" asChild className="bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 text-white font-bold shadow-glow-primary px-8 shine-sweep">
            <Link href="/#prediction">Try every feature free →</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
