"use client"

import { Button } from "@/components/ui/button"
import { Shield, Zap, Heart, Sparkles, ScanFace, Activity, Sun, Droplets, Star, ArrowRight, ChevronDown, TrendingUp, Award, Users } from "lucide-react"
import Link from "next/link"
import { useEffect, useState } from "react"

const ROTATING_INSIGHTS = [
  { icon: Activity, label: "Acne", value: 32, color: "#ef4444", trend: -12 },
  { icon: Sun, label: "Pigmentation", value: 41, color: "#a855f7", trend: -8 },
  { icon: Droplets, label: "Oiliness", value: 58, color: "#eab308", trend: -5 },
  { icon: Heart, label: "Hydration", value: 72, color: "#10b981", trend: +14 },
]

const TRUST_AVATARS = [
  "https://i.pravatar.cc/64?img=47",
  "https://i.pravatar.cc/64?img=32",
  "https://i.pravatar.cc/64?img=12",
  "https://i.pravatar.cc/64?img=68",
  "https://i.pravatar.cc/64?img=24",
]

export function HeroSection() {
  const [tick, setTick] = useState(0)
  const [scanCount, setScanCount] = useState(12_413)
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2400)
    const id2 = setInterval(() => setScanCount((c) => c + Math.floor(Math.random() * 3) + 1), 4500)
    return () => { clearInterval(id); clearInterval(id2) }
  }, [])
  const cur = ROTATING_INSIGHTS[tick % ROTATING_INSIGHTS.length]
  const CurIcon = cur.icon

  const startScan = () => {
    const el = document.getElementById("prediction")
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
      setTimeout(() => window.dispatchEvent(new CustomEvent("skinpro:startScan")), 600)
    }
  }

  return (
    <section id="home" className="relative min-h-screen flex items-center justify-center pt-24 pb-12 overflow-hidden">
      <div className="absolute inset-0 aurora-bg" />
      <div className="absolute inset-0 mesh-dots opacity-40" />
      <div className="absolute top-32 left-[8%] w-[28rem] h-[28rem] bg-primary/15 rounded-full blur-3xl animate-blob" />
      <div className="absolute top-20 right-[5%] w-[32rem] h-[32rem] bg-pink-500/10 rounded-full blur-3xl animate-blob-reverse animation-delay-2000" />
      <div className="absolute bottom-20 left-[35%] w-[24rem] h-[24rem] bg-amber-400/10 rounded-full blur-3xl animate-drift animation-delay-4000" />
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent pointer-events-none z-10" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left column */}
          <div className="lg:col-span-7 text-center lg:text-left">
            <div className="animate-fade-in-up inline-flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-full bg-card/70 backdrop-blur-xl border border-border/60 shadow-elevated mb-6">
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[11px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> Live
              </span>
              <span className="text-xs sm:text-sm font-semibold text-foreground">
                <span className="font-mono font-bold text-primary">{scanCount.toLocaleString()}</span> scans today · v7.1 AI
              </span>
            </div>

            <h1 className="animate-fade-in-up delay-100 text-[2.75rem] sm:text-6xl md:text-7xl lg:text-[5.25rem] font-extrabold leading-[0.95] tracking-tighter mb-6">
              <span className="block text-foreground">Your skin,</span>
              <span className="block gradient-text-aurora">decoded in 30s.</span>
            </h1>

            <p className="animate-fade-in-up delay-200 text-lg sm:text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto lg:mx-0 mb-3 text-pretty leading-relaxed font-medium">
              Scan once. Score 10 concerns. Get an AI-built routine that actually works for <span className="text-foreground font-bold">your</span> skin.
            </p>

            <p className="animate-fade-in-up delay-300 text-sm sm:text-base text-foreground/70 mb-8 lg:max-w-xl">
              No appointments. No guesswork. Just clarity — every morning before your coffee.
            </p>

            <div className="animate-fade-in-up delay-400 flex flex-col sm:flex-row items-center lg:items-start justify-center lg:justify-start gap-3 sm:gap-4 mb-10">
              <Button
                size="xl"
                onClick={startScan}
                className="group gap-2.5 w-full sm:w-auto px-8 text-base sm:text-lg font-bold shadow-glow-primary bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 hover:opacity-95 text-white shine-sweep border-0"
              >
                <ScanFace className="w-5 h-5" /> Start Free Scan
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button size="xl" variant="outline" asChild className="gap-2 w-full sm:w-auto px-7 text-base font-semibold border-2 backdrop-blur-sm bg-card/60 hover:bg-card">
                <Link href="/how-it-works">See how it works</Link>
              </Button>
            </div>

            <div className="animate-fade-in-up delay-500 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-3">
              <div className="flex items-center gap-2.5">
                <div className="flex -space-x-2">
                  {TRUST_AVATARS.map((src, i) => (
                    <div key={i} className="avatar-ring w-8 h-8">
                      <img src={src} alt="" loading="lazy" className="w-full h-full rounded-full object-cover bg-muted" />
                    </div>
                  ))}
                </div>
                <div className="text-xs sm:text-sm">
                  <div className="flex items-center gap-1">
                    {[0,1,2,3,4].map((i) => <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
                    <span className="font-bold text-foreground ml-1">4.9</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground">from 2,800+ users</div>
                </div>
              </div>
              <div className="hidden sm:block w-px h-10 bg-border/60" />
              <div className="flex items-center gap-2 text-xs sm:text-sm text-foreground/80 font-medium">
                <div className="w-7 h-7 rounded-lg bg-emerald-500/15 flex items-center justify-center">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                </div>
                Privacy-first
              </div>
              <div className="flex items-center gap-2 text-xs sm:text-sm text-foreground/80 font-medium">
                <div className="w-7 h-7 rounded-lg bg-amber-500/15 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-amber-600" />
                </div>
                Under 30s
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="lg:col-span-5 animate-fade-in-up delay-300">
            <div className="relative mx-auto max-w-md">
              <div className="absolute -top-3 -left-6 z-20 hidden sm:flex items-center gap-2 px-3 py-2 rounded-2xl bg-card shadow-elevated border border-border/60 text-xs font-semibold animate-float">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Hydration</span>
                <span className="text-emerald-600 font-bold">72</span>
                <TrendingUp className="w-3 h-3 text-emerald-600" />
              </div>
              <div className="absolute top-16 -right-6 z-20 hidden sm:flex items-center gap-2 px-3 py-2 rounded-2xl bg-card shadow-elevated border border-border/60 text-xs font-semibold animate-float" style={{ animationDelay: "0.6s" }}>
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Oiliness</span>
                <span className="text-amber-600 font-bold">58</span>
              </div>
              <div className="absolute bottom-32 -left-8 z-20 hidden sm:flex items-center gap-2 px-3 py-2 rounded-2xl bg-card shadow-elevated border border-border/60 text-xs font-semibold animate-float" style={{ animationDelay: "1.2s" }}>
                <span className="w-2 h-2 rounded-full bg-purple-500" />
                <span>Pigment</span>
                <span className="text-purple-600 font-bold">41</span>
              </div>
              <div className="absolute -bottom-2 -right-3 z-20 hidden sm:flex items-center gap-2 px-3 py-2 rounded-2xl bg-card shadow-elevated border border-border/60 text-xs font-semibold animate-float" style={{ animationDelay: "1.8s" }}>
                <span className="w-2 h-2 rounded-full bg-red-500" />
                <span>Acne</span>
                <span className="text-red-500 font-bold">32</span>
              </div>

              <div className="absolute -inset-1 rounded-[2rem] bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 opacity-50 blur-xl" />

              <div className="relative aspect-[4/5] rounded-[1.75rem] overflow-hidden border border-white/10 shadow-2xl bg-gradient-to-br from-slate-950 via-indigo-950/80 to-slate-900">
                <div className="absolute inset-0 conic-ring opacity-25 blur-2xl" />

                <svg viewBox="0 0 100 125" className="absolute inset-0 w-full h-full">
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
                    <div className="absolute inset-0 rounded-full border-2 border-emerald-400/40" />
                    <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-400 border-r-emerald-400/60 animate-spin" style={{ animationDuration: "3s" }} />
                    <div className="absolute inset-3 rounded-full border border-dashed border-white/20" />
                    <div className="absolute inset-x-0 top-1/2 h-[2px] bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse shadow-[0_0_12px_rgba(16,185,129,0.8)]" />
                    {[
                      { p: "top-2 left-2", r: "border-t-2 border-l-2 rounded-tl-lg" },
                      { p: "top-2 right-2", r: "border-t-2 border-r-2 rounded-tr-lg" },
                      { p: "bottom-2 left-2", r: "border-b-2 border-l-2 rounded-bl-lg" },
                      { p: "bottom-2 right-2", r: "border-b-2 border-r-2 rounded-br-lg" },
                    ].map((c, i) => (
                      <span key={i} className={`absolute ${c.p} w-5 h-5 ${c.r} border-emerald-400/80`} />
                    ))}
                  </div>
                </div>

                <span className="absolute top-[34%] left-[38%] w-3 h-3 rounded-full bg-yellow-400 animate-ping" />
                <span className="absolute top-[34%] left-[38%] w-3 h-3 rounded-full bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.8)]" />
                <span className="absolute top-[42%] right-[34%] w-3 h-3 rounded-full bg-red-500 animate-ping" style={{ animationDelay: "0.4s" }} />
                <span className="absolute top-[42%] right-[34%] w-3 h-3 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                <span className="absolute top-[55%] left-[44%] w-2.5 h-2.5 rounded-full bg-purple-500 animate-ping" style={{ animationDelay: "0.8s" }} />
                <span className="absolute top-[55%] left-[44%] w-2.5 h-2.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.8)]" />

                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold backdrop-blur-md">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Scanning
                  </div>
                  <div className="text-[11px] text-white/70 font-mono px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/10">
                    3/3 angles
                  </div>
                </div>

                <div className="absolute bottom-3 left-3 right-3 bg-black/70 backdrop-blur-xl rounded-2xl p-3 border border-white/10 shadow-xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ring-2 ring-white/10" style={{ background: cur.color + "30", color: cur.color }}>
                      <CurIcon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="text-xs font-bold text-white">{cur.label}</div>
                        <div className="flex items-center gap-1.5">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${cur.trend > 0 ? "bg-emerald-500/30 text-emerald-300" : "bg-red-500/30 text-red-300"}`}>
                            {cur.trend > 0 ? "+" : ""}{cur.trend}%
                          </span>
                          <div className="text-xs font-mono text-white/90 font-bold">{cur.value}</div>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full transition-all duration-700 rounded-full" style={{ width: `${cur.value}%`, background: `linear-gradient(90deg, ${cur.color}, ${cur.color}dd)` }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-1 p-1.5 rounded-2xl glass-strong shadow-elevated">
                <div className="text-center px-2 py-2 rounded-xl">
                  <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold mb-0.5">Overall</div>
                  <div className="text-2xl font-extrabold gradient-text-aurora leading-none">78</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">/100</div>
                </div>
                <div className="text-center px-2 py-2 rounded-xl bg-card/50">
                  <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold mb-0.5">Skin age</div>
                  <div className="text-2xl font-extrabold text-foreground leading-none">~26</div>
                  <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">balanced</div>
                </div>
                <div className="text-center px-2 py-2 rounded-xl">
                  <div className="text-[9px] uppercase tracking-widest text-muted-foreground font-bold mb-0.5">Type</div>
                  <div className="text-2xl font-extrabold text-foreground leading-none">Combo</div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">balanced T-zone</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="animate-fade-in-up delay-700 mt-12 sm:mt-16 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-5xl mx-auto">
          {[
            { icon: ScanFace, label: "10 concerns scored", sub: "with regional map", color: "from-blue-500 to-indigo-500" },
            { icon: TrendingUp, label: "+18% glow score", sub: "avg in 8 weeks", color: "from-emerald-500 to-teal-500" },
            { icon: Award, label: "AI-built routine", sub: "personal to your skin", color: "from-fuchsia-500 to-pink-500" },
            { icon: Users, label: "2,800+ glowing", sub: "users worldwide", color: "from-amber-500 to-orange-500" },
          ].map((item) => (
            <div key={item.label} className="group relative flex items-center gap-3 p-4 rounded-2xl glass-strong shadow-soft hover:shadow-elevated transition-all duration-300 lift-on-hover overflow-hidden">
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${item.color} flex items-center justify-center shrink-0 shadow-md`}>
                <item.icon className="w-5 h-5 text-white" />
              </div>
              <div className="text-left min-w-0">
                <p className="font-bold text-foreground text-sm leading-tight">{item.label}</p>
                <p className="text-[11px] text-muted-foreground truncate mt-0.5">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="hidden lg:flex justify-center mt-12 animate-fade-in-up delay-700">
          <button
            onClick={() => document.getElementById("tracker")?.scrollIntoView({ behavior: "smooth" })}
            className="group flex flex-col items-center gap-1.5 text-muted-foreground hover:text-foreground transition"
            aria-label="Scroll down"
          >
            <span className="text-[10px] uppercase tracking-widest font-bold">Scroll</span>
            <ChevronDown className="w-4 h-4 animate-bounce" />
          </button>
        </div>
      </div>
    </section>
  )
}
