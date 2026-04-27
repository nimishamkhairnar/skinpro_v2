"use client"

import { Button } from "@/components/ui/button"
import { Shield, Zap, Heart, Sparkles, ScanFace, Activity, Sun, Droplets, MessageCircle, Star } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

const ROTATING_INSIGHTS = [
  { icon: Activity, label: "Acne", value: 32, color: "#ef4444" },
  { icon: Sun, label: "Pigmentation", value: 41, color: "#a855f7" },
  { icon: Droplets, label: "Oiliness", value: 58, color: "#eab308" },
  { icon: Heart, label: "Hydration", value: 72, color: "#10b981" },
]

export function HeroSection() {
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2200)
    return () => clearInterval(id)
  }, [])
  const cur = ROTATING_INSIGHTS[tick % ROTATING_INSIGHTS.length]
  const CurIcon = cur.icon

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center pt-20 pb-12 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-background to-secondary/5" />
      <div className="absolute top-20 left-[10%] w-72 h-72 sm:w-96 sm:h-96 bg-primary/10 rounded-full blur-3xl animate-blob" />
      <div className="absolute top-40 right-[10%] w-72 h-72 sm:w-96 sm:h-96 bg-secondary/10 rounded-full blur-3xl animate-blob-reverse animation-delay-2000" />
      <div className="absolute bottom-20 left-[30%] w-64 h-64 sm:w-80 sm:h-80 bg-primary/8 rounded-full blur-3xl animate-blob animation-delay-4000" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiM5QzkyQUMiIGZpbGwtb3BhY2l0eT0iMC4wNCI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          {/* Left: copy */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <div className="animate-fade-in-up inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs sm:text-sm font-medium mb-5">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
              SkinInsight Pro v7.1 · live multi-angle AI
            </div>

            <h1 className="animate-fade-in-up delay-100 text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold leading-[1.05] tracking-tight mb-5">
              <span className="text-foreground">Your skin, </span>
              <span className="gradient-text">decoded in seconds.</span>
            </h1>

            <p className="animate-fade-in-up delay-200 text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto lg:mx-0 mb-3 text-pretty leading-relaxed">
              A 30-second face scan grades 10 concerns, maps every region, predicts your skin age, and builds a routine that actually works for you.
            </p>

            <p className="animate-fade-in-up delay-300 text-sm sm:text-base text-secondary font-medium mb-8 lg:max-w-xl">
              No appointments. No waiting. Just clarity, every morning.
            </p>

            <div className="animate-fade-in-up delay-400 flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3 sm:gap-4 mb-10">
              <Button
                size="lg"
                onClick={() => {
                  const el = document.getElementById("prediction")
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "start" })
                    // Wait for scroll to settle, then auto-start the camera
                    setTimeout(() => {
                      window.dispatchEvent(new CustomEvent("skinpro:startScan"))
                    }, 600)
                  }
                }}
                className="gap-2.5 w-full sm:w-auto px-8 text-base sm:text-lg h-12 sm:h-14 shadow-lg shadow-primary/25 animate-pulse-glow rounded-xl font-semibold"
              >
                <ScanFace className="w-5 h-5" /> Start Live Scan
              </Button>
              <Button size="lg" variant="outline" asChild className="gap-2.5 w-full sm:w-auto px-8 text-base sm:text-lg h-12 sm:h-14 rounded-xl font-semibold border-2 hover:bg-primary/5 hover:border-primary/50 transition-all">
                <Link href="#about">How it works</Link>
              </Button>
            </div>

            <div className="animate-fade-in-up delay-500 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-3 text-sm">
              <div className="flex items-center gap-1.5">
                <div className="flex">{[0,1,2,3,4].map((i) => <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />)}</div>
                <span className="text-muted-foreground">4.9 user rating</span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground"><Shield className="w-4 h-4 text-primary" /> Privacy-first</div>
              <div className="flex items-center gap-1.5 text-muted-foreground"><Zap className="w-4 h-4 text-secondary" /> Results in &lt;30s</div>
            </div>
          </div>

          {/* Right: animated mock scanner card */}
          <div className="lg:col-span-5 animate-fade-in-up delay-300">
            <div className="relative mx-auto max-w-md">
              <div className="absolute -top-2 -left-4 z-20 hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card shadow-lg border border-border text-xs font-medium animate-fade-in-up">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Hydration 72
              </div>
              <div className="absolute top-12 -right-4 z-20 hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card shadow-lg border border-border text-xs font-medium animate-fade-in-up delay-200">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Oiliness 58
              </div>
              <div className="absolute bottom-12 -left-6 z-20 hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card shadow-lg border border-border text-xs font-medium animate-fade-in-up delay-400">
                <span className="w-2 h-2 rounded-full bg-purple-500" /> Pigmentation 41
              </div>
              <div className="absolute -bottom-2 -right-2 z-20 hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card shadow-lg border border-border text-xs font-medium animate-fade-in-up delay-500">
                <span className="w-2 h-2 rounded-full bg-red-500" /> Acne 32
              </div>

              <div className="relative aspect-[4/5] rounded-3xl overflow-hidden border border-border shadow-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
                <svg viewBox="0 0 100 125" className="absolute inset-0 w-full h-full opacity-40">
                  <defs>
                    <radialGradient id="face-glow" cx="50%" cy="42%" r="38%">
                      <stop offset="0%" stopColor="#fda4af" stopOpacity="0.55" />
                      <stop offset="60%" stopColor="#7c3aed" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="transparent" />
                    </radialGradient>
                  </defs>
                  <ellipse cx="50" cy="55" rx="22" ry="30" fill="url(#face-glow)" />
                </svg>

                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative w-[78%] aspect-square">
                    <div className="absolute inset-0 rounded-full border-2 border-emerald-400/50" />
                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-400 animate-spin" style={{ animationDuration: "3s" }} />
                    <div className="absolute inset-2 rounded-full border border-dashed border-white/30" />
                    <div className="absolute inset-x-0 top-1/2 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse" />
                  </div>
                </div>

                <span className="absolute top-[34%] left-[38%] w-3 h-3 rounded-full bg-yellow-400 animate-ping" />
                <span className="absolute top-[34%] left-[38%] w-3 h-3 rounded-full bg-yellow-400" />
                <span className="absolute top-[42%] right-[34%] w-3 h-3 rounded-full bg-red-500 animate-ping" style={{ animationDelay: "0.4s" }} />
                <span className="absolute top-[42%] right-[34%] w-3 h-3 rounded-full bg-red-500" />
                <span className="absolute top-[55%] left-[44%] w-2.5 h-2.5 rounded-full bg-purple-500 animate-ping" style={{ animationDelay: "0.8s" }} />
                <span className="absolute top-[55%] left-[44%] w-2.5 h-2.5 rounded-full bg-purple-500" />

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-medium backdrop-blur">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Scanning
                  </div>
                  <div className="text-[11px] text-white/70 font-mono">3/3 angles</div>
                </div>

                <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-md rounded-xl p-3 border border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: cur.color + "33", color: cur.color }}>
                      <CurIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <div className="text-xs font-semibold text-white">{cur.label}</div>
                        <div className="text-xs font-mono text-white/80">{cur.value}/100</div>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full transition-all duration-700 rounded-full" style={{ width: `${cur.value}%`, background: cur.color }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-card/80 border border-border/50 backdrop-blur shadow-md">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Overall</div>
                  <div className="text-2xl font-bold gradient-text leading-none">78<span className="text-sm text-muted-foreground font-normal">/100</span></div>
                </div>
                <div className="h-10 w-px bg-border" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Skin age</div>
                  <div className="text-base font-semibold leading-none">~26 <span className="text-xs text-emerald-500">balanced</span></div>
                </div>
                <div className="h-10 w-px bg-border" />
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Type</div>
                  <div className="text-base font-semibold leading-none">Combo</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="animate-fade-in-up delay-700 mt-12 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto">
          {[
            { icon: ScanFace, label: "Live face scanner", sub: "auto-captures angles" },
            { icon: Activity, label: "10 concern scores", sub: "with regional map" },
            { icon: MessageCircle, label: "AI doctor chat", sub: "stream answers 24/7" },
            { icon: Heart, label: "Routine + tracker", sub: "build a streak" },
          ].map((item) => (
            <div key={item.label} className="glass-card flex items-center gap-3 p-3.5 rounded-2xl bg-card/60 border border-border/50 backdrop-blur-sm">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <item.icon className="w-5 h-5 text-primary" />
              </div>
              <div className="text-left min-w-0">
                <p className="font-semibold text-foreground text-sm leading-tight truncate">{item.label}</p>
                <p className="text-[11px] text-muted-foreground truncate">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-background to-transparent pointer-events-none" />
    </section>
  )
}
