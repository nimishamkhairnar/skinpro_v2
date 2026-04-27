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

  return (
    <section id="tracker" className="py-16 bg-background">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-3">
            <Sparkles className="w-3 h-3 mr-1" /> Daily wellness
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-2">Your skincare day</h2>
          <p className="text-muted-foreground">Hydration + consistent routine = visible results in 4–12 weeks.</p>
          {streak > 0 && (
            <Badge className="mt-3 bg-orange-500 text-white">🔥 {streak}-day streak</Badge>
          )}
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          <Card className="md:col-span-1">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 font-semibold">
                  <Droplet className="w-5 h-5 text-blue-500" /> Water
                </div>
                <Badge variant="outline">{state.water} / {DAILY_GOAL_ML} ml</Badge>
              </div>

              <div className="relative h-40 w-24 mx-auto rounded-2xl border-2 border-blue-300 overflow-hidden bg-blue-50 dark:bg-blue-950/30">
                <div
                  className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-blue-600 to-blue-400 transition-all duration-500"
                  style={{ height: `${waterPct}%` }}
                />
                <div className="absolute inset-0 flex items-center justify-center font-bold text-lg">
                  {Math.round(waterPct)}%
                </div>
              </div>

              <div className="flex gap-2 justify-center mt-4">
                <Button size="sm" variant="outline" onClick={() => addWater(-250)}><Minus className="w-3 h-3" /></Button>
                <Button size="sm" onClick={() => addWater(250)}><Plus className="w-3 h-3 mr-1" /> 250 ml</Button>
                <Button size="sm" onClick={() => addWater(500)}><Plus className="w-3 h-3 mr-1" /> 500 ml</Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-semibold">
                  <Sun className="w-5 h-5 text-amber-500" /> Morning
                </div>
                <Badge variant="outline">{morningDone}/{state.morning.length}</Badge>
              </div>
              <ul className="space-y-2">
                {DEFAULT_ROUTINE.morning.map((step, i) => (
                  <li key={i}>
                    <button
                      onClick={() => toggleStep("morning", i)}
                      className={`w-full text-left flex items-center gap-2 p-2 rounded-md border transition ${
                        state.morning[i] ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 line-through" : "hover:bg-muted"
                      }`}
                    >
                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${state.morning[i] ? "bg-emerald-500 border-emerald-500" : "border-muted-foreground"}`}>
                        {state.morning[i] && <span className="text-white text-xs">✓</span>}
                      </div>
                      <span className="text-sm">{step}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 font-semibold">
                  <Moon className="w-5 h-5 text-indigo-500" /> Evening
                </div>
                <Badge variant="outline">{eveningDone}/{state.evening.length}</Badge>
              </div>
              <ul className="space-y-2">
                {DEFAULT_ROUTINE.evening.map((step, i) => (
                  <li key={i}>
                    <button
                      onClick={() => toggleStep("evening", i)}
                      className={`w-full text-left flex items-center gap-2 p-2 rounded-md border transition ${
                        state.evening[i] ? "bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 line-through" : "hover:bg-muted"
                      }`}
                    >
                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${state.evening[i] ? "bg-emerald-500 border-emerald-500" : "border-muted-foreground"}`}>
                        {state.evening[i] && <span className="text-white text-xs">✓</span>}
                      </div>
                      <span className="text-sm">{step}</span>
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
