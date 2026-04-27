"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Droplet, Sun, Moon, Calendar as CalIcon, Plus, Minus, Sparkles } from "lucide-react"

const DAILY_GOAL_ML = 2500
const DEFAULT_ROUTINE = {
  morning: ["Gentle cleanser", "Vitamin C serum", "Moisturizer", "SPF 50"],
  evening: ["Gentle cleanser", "Treatment (retinol/BHA)", "Moisturizer"],
}

const todayKey = () => new Date().toISOString().slice(0, 10)

interface DayState {
  water: number
  morning: boolean[]
  evening: boolean[]
}

function loadDay(): DayState {
  if (typeof window === "undefined") return { water: 0, morning: DEFAULT_ROUTINE.morning.map(() => false), evening: DEFAULT_ROUTINE.evening.map(() => false) }
  try {
    const raw = localStorage.getItem(`skinpro:daily:${todayKey()}`)
    if (raw) return JSON.parse(raw)
  } catch {}
  return { water: 0, morning: DEFAULT_ROUTINE.morning.map(() => false), evening: DEFAULT_ROUTINE.evening.map(() => false) }
}

export function DailyTracker() {
  const [state, setState] = useState<DayState>(() => loadDay())
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    setState(loadDay())
    // compute streak: consecutive days with at least one routine step + water > 0
    let s = 0
    for (let i = 0; i < 365; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      try {
        const raw = localStorage.getItem(`skinpro:daily:${key}`)
        if (!raw) break
        const day: DayState = JSON.parse(raw)
        const did = day.water > 0 || day.morning.some(Boolean) || day.evening.some(Boolean)
        if (!did) break
        s++
      } catch { break }
    }
    setStreak(s)
  }, [])

  const persist = (next: DayState) => {
    setState(next)
    try { localStorage.setItem(`skinpro:daily:${todayKey()}`, JSON.stringify(next)) } catch {}
  }

  const addWater = (delta: number) => {
    persist({ ...state, water: Math.max(0, Math.min(5000, state.water + delta)) })
  }

  const toggleStep = (when: "morning" | "evening", idx: number) => {
    const next = { ...state, [when]: state[when].map((v, i) => (i === idx ? !v : v)) }
    persist(next as DayState)
  }

  const waterPct = Math.min(100, (state.water / DAILY_GOAL_ML) * 100)
  const morningDone = state.morning.filter(Boolean).length
  const eveningDone = state.evening.filter(Boolean).length
  const totalSteps = state.morning.length + state.evening.length
  const totalDone = morningDone + eveningDone
  const overallPct = Math.round((totalDone / totalSteps) * 100)
  const allDone = totalDone === totalSteps && state.water >= DAILY_GOAL_ML * 0.6

  return (
    <section id="tracker" className="py-12 sm:py-16 bg-gradient-to-b from-background via-muted/20 to-background">
      <div className="container mx-auto max-w-6xl px-4">
        {/* Premium header */}
        <div className="text-center mb-8 sm:mb-10">
          <Badge variant="secondary" className="mb-3 px-3 py-1 rounded-full">
            <Sparkles className="w-3 h-3 mr-1.5" /> Daily ritual
          </Badge>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-2 tracking-tight">
            Today's <span className="bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 bg-clip-text text-transparent">glow plan</span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto">
            Tap each step as you do it. Consistency = visible results in 4–12 weeks.
          </p>

          {/* Progress ring + streak pill */}
          <div className="mt-5 inline-flex items-center gap-3 px-4 py-2 rounded-full bg-card border-2 border-border/60 shadow-sm">
            <div className="relative w-9 h-9">
              <svg viewBox="0 0 36 36" className="w-9 h-9 -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" strokeWidth="3" className="text-muted" />
                <circle
                  cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={`${overallPct * 0.974} 100`}
                  className="text-primary transition-all duration-500"
                  stroke="url(#trackerGrad)"
                />
                <defs>
                  <linearGradient id="trackerGrad" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="#f59e0b" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-[10px] font-bold">{overallPct}%</div>
            </div>
            <div className="text-left">
              <div className="text-xs font-bold leading-tight">{totalDone}/{totalSteps} steps done</div>
              {streak > 0 ? (
                <div className="text-[11px] text-muted-foreground leading-tight">🔥 {streak}-day streak — keep going!</div>
              ) : (
                <div className="text-[11px] text-muted-foreground leading-tight">Start your streak today</div>
              )}
            </div>
          </div>
        </div>

        {allDone && (
          <div className="max-w-2xl mx-auto mb-6 rounded-3xl border-2 border-emerald-300/60 bg-gradient-to-br from-emerald-500/10 via-teal-500/10 to-emerald-500/5 p-5 text-center">
            <div className="text-3xl mb-1">🎉</div>
            <div className="font-bold text-lg">All done — you crushed today!</div>
            <div className="text-xs text-muted-foreground mt-1">Same time tomorrow keeps the streak alive.</div>
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
          {/* Hydration card — premium */}
          <Card className="md:col-span-1 overflow-hidden border-2 border-border/60 bg-gradient-to-br from-blue-500/5 to-cyan-500/5">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 font-bold">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-md">
                    <Droplet className="w-4 h-4 text-white" fill="currentColor" />
                  </div>
                  Hydration
                </div>
                <Badge variant="outline" className="font-mono text-[11px]">{state.water}/{DAILY_GOAL_ML}ml</Badge>
              </div>

              <div className="relative h-44 w-28 mx-auto rounded-3xl border-2 border-blue-300/60 overflow-hidden bg-gradient-to-b from-blue-50 to-blue-100/40 dark:from-blue-950/40 dark:to-blue-900/20 shadow-inner">
                <div
                  className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-blue-600 via-blue-500 to-cyan-400 transition-all duration-700 ease-out"
                  style={{ height: `${waterPct}%` }}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-white/30 blur-sm" />
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="font-extrabold text-2xl mix-blend-difference text-white">{Math.round(waterPct)}%</div>
                  <div className="text-[10px] font-semibold mix-blend-difference text-white/90 uppercase tracking-widest">of goal</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 mt-5">
                <Button size="sm" variant="outline" onClick={() => addWater(-250)} className="rounded-xl"><Minus className="w-3.5 h-3.5" /></Button>
                <Button size="sm" onClick={() => addWater(250)} className="rounded-xl">+250</Button>
                <Button size="sm" onClick={() => addWater(500)} className="rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500">+500</Button>
              </div>
            </CardContent>
          </Card>

          {/* Morning routine */}
          <Card className="overflow-hidden border-2 border-border/60 bg-gradient-to-br from-amber-500/5 to-orange-500/5">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 font-bold">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-md">
                    <Sun className="w-4 h-4 text-white" fill="currentColor" />
                  </div>
                  Morning
                </div>
                <Badge variant="outline" className="font-mono text-[11px]">{morningDone}/{state.morning.length}</Badge>
              </div>
              <ul className="space-y-2">
                {DEFAULT_ROUTINE.morning.map((step, i) => (
                  <li key={i}>
                    <button
                      onClick={() => toggleStep("morning", i)}
                      className={`w-full text-left flex items-center gap-3 p-3 rounded-2xl border-2 transition-all active:scale-[0.98] touch-manipulation ${
                        state.morning[i]
                          ? "bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-emerald-400/60"
                          : "bg-card border-border/60 hover:border-amber-400/60"
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition ${
                        state.morning[i]
                          ? "bg-gradient-to-br from-emerald-500 to-teal-500 border-emerald-500 shadow-md"
                          : "border-muted-foreground/40"
                      }`}>
                        {state.morning[i] && <span className="text-white text-xs font-bold">✓</span>}
                      </div>
                      <span className={`text-sm font-medium flex-1 ${state.morning[i] ? "text-muted-foreground line-through" : "text-foreground"}`}>{step}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Evening routine */}
          <Card className="overflow-hidden border-2 border-border/60 bg-gradient-to-br from-indigo-500/5 to-purple-500/5">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 font-bold">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md">
                    <Moon className="w-4 h-4 text-white" fill="currentColor" />
                  </div>
                  Evening
                </div>
                <Badge variant="outline" className="font-mono text-[11px]">{eveningDone}/{state.evening.length}</Badge>
              </div>
              <ul className="space-y-2">
                {DEFAULT_ROUTINE.evening.map((step, i) => (
                  <li key={i}>
                    <button
                      onClick={() => toggleStep("evening", i)}
                      className={`w-full text-left flex items-center gap-3 p-3 rounded-2xl border-2 transition-all active:scale-[0.98] touch-manipulation ${
                        state.evening[i]
                          ? "bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-emerald-400/60"
                          : "bg-card border-border/60 hover:border-indigo-400/60"
                      }`}
                    >
                      <div className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition ${
                        state.evening[i]
                          ? "bg-gradient-to-br from-emerald-500 to-teal-500 border-emerald-500 shadow-md"
                          : "border-muted-foreground/40"
                      }`}>
                        {state.evening[i] && <span className="text-white text-xs font-bold">✓</span>}
                      </div>
                      <span className={`text-sm font-medium flex-1 ${state.evening[i] ? "text-muted-foreground line-through" : "text-foreground"}`}>{step}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}
