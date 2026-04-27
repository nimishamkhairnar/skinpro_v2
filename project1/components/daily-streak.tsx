"use client"

import { useEffect, useMemo, useState } from "react"
import { Flame, Calendar, Trophy, Camera, ArrowRight, Zap, Target, Lock } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const STORAGE_KEY = "skinpro:streak"
const QUEST_KEY = "skinpro:dailyQuest"

type StreakState = {
  current: number
  longest: number
  lastDateISO: string | null // YYYY-MM-DD
  totalScans: number
  history: string[] // last 30 ISO dates with a scan
}

const DAILY_QUESTS = [
  { id: "scan", icon: Camera, label: "Today's quick scan", reward: "+1 day streak", target: "scan" },
  { id: "spf", icon: Zap, label: "Apply SPF before 11 AM", reward: "Glow boost", target: "tip" },
  { id: "water", icon: Target, label: "Drink 2L of water", reward: "Hydration win", target: "tip" },
  { id: "patch", icon: Trophy, label: "Patch-test new product", reward: "Safety star", target: "tip" },
]

function todayKey() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

function daysBetween(a: string, b: string) {
  const da = new Date(a + "T00:00:00")
  const db = new Date(b + "T00:00:00")
  return Math.round((db.getTime() - da.getTime()) / 86400000)
}

function loadStreak(): StreakState {
  if (typeof window === "undefined") {
    return { current: 0, longest: 0, lastDateISO: null, totalScans: 0, history: [] }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return { current: 0, longest: 0, lastDateISO: null, totalScans: 0, history: [] }
}

function saveStreak(s: StreakState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch {}
}

const BADGES = [
  { days: 3, name: "Sprout", emoji: "🌱", color: "from-emerald-400 to-teal-400" },
  { days: 7, name: "Glow Up", emoji: "✨", color: "from-violet-400 to-fuchsia-400" },
  { days: 14, name: "Radiant", emoji: "🔥", color: "from-amber-400 to-orange-400" },
  { days: 30, name: "Skin Pro", emoji: "👑", color: "from-rose-400 to-pink-500" },
  { days: 60, name: "Dermatologist", emoji: "🧬", color: "from-sky-400 to-indigo-500" },
]

export function DailyStreak() {
  const [state, setState] = useState<StreakState>({ current: 0, longest: 0, lastDateISO: null, totalScans: 0, history: [] })
  const [questDone, setQuestDone] = useState<Record<string, boolean>>({})

  // ── load on mount + listen for new scans dispatched by the wizard
  useEffect(() => {
    setState(loadStreak())
    try {
      const q = localStorage.getItem(QUEST_KEY + ":" + todayKey())
      if (q) setQuestDone(JSON.parse(q))
    } catch {}

    const onScan = () => bumpStreak()
    window.addEventListener("skinpro:analysis", onScan as any)
    return () => window.removeEventListener("skinpro:analysis", onScan as any)
  }, [])

  function bumpStreak() {
    setState((prev) => {
      const today = todayKey()
      if (prev.lastDateISO === today) {
        const next = { ...prev, totalScans: prev.totalScans + 1 }
        saveStreak(next)
        return next
      }
      let current = 1
      if (prev.lastDateISO && daysBetween(prev.lastDateISO, today) === 1) {
        current = prev.current + 1
      }
      const history = Array.from(new Set([...(prev.history || []), today])).slice(-30)
      const next: StreakState = {
        current,
        longest: Math.max(prev.longest, current),
        lastDateISO: today,
        totalScans: prev.totalScans + 1,
        history,
      }
      saveStreak(next)
      // mark daily quest "scan" as complete
      const today2 = todayKey()
      const q = { ...questDone, scan: true }
      setQuestDone(q)
      try { localStorage.setItem(QUEST_KEY + ":" + today2, JSON.stringify(q)) } catch {}
      return next
    })
  }

  function toggleQuest(id: string) {
    if (id === "scan") return // scan is auto-completed by an actual scan
    const today = todayKey()
    const q = { ...questDone, [id]: !questDone[id] }
    setQuestDone(q)
    try { localStorage.setItem(QUEST_KEY + ":" + today, JSON.stringify(q)) } catch {}
  }

  const last7 = useMemo(() => {
    const out: { date: string; done: boolean; isToday: boolean; label: string }[] = []
    const today = new Date()
    const set = new Set(state.history)
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
      out.push({
        date: iso,
        done: set.has(iso),
        isToday: i === 0,
        label: ["S", "M", "T", "W", "T", "F", "S"][d.getDay()],
      })
    }
    return out
  }, [state.history])

  const completedToday = state.lastDateISO === todayKey()
  const nextBadge = BADGES.find((b) => state.current < b.days) || BADGES[BADGES.length - 1]
  const prevBadge = [...BADGES].reverse().find((b) => state.current >= b.days)
  const progressToNext = prevBadge
    ? ((state.current - prevBadge.days) / (nextBadge.days - prevBadge.days)) * 100
    : (state.current / nextBadge.days) * 100

  const startScan = () => {
    const el = document.getElementById("prediction")
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" })
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("skinpro:startScan"))
      }, 500)
    }
  }

  return (
    <section className="py-10 sm:py-12 bg-gradient-to-b from-background to-muted/20">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="grid lg:grid-cols-3 gap-4 sm:gap-5">
          {/* ── Streak card ── */}
          <Card className="relative overflow-hidden p-6 sm:p-7 bg-gradient-to-br from-orange-500 via-rose-500 to-fuchsia-600 text-white border-0 lg:col-span-2">
            <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-amber-300/20 blur-3xl" />
            <div className="relative grid sm:grid-cols-[auto_1fr_auto] gap-5 sm:gap-6 items-center">
              {/* Flame */}
              <div className="relative shrink-0">
                <div className="absolute inset-0 bg-amber-300/40 rounded-full blur-2xl animate-pulse" />
                <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shadow-xl border border-white/20">
                  <Flame className={`w-10 h-10 sm:w-12 sm:h-12 ${state.current > 0 ? "text-amber-200 drop-shadow-lg" : "text-white/40"}`} fill={state.current > 0 ? "currentColor" : "none"} />
                </div>
                {state.current >= 7 && (
                  <span className="absolute -bottom-1 -right-1 text-2xl">🔥</span>
                )}
              </div>

              {/* Streak counts + 7-day strip */}
              <div className="min-w-0">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-4xl sm:text-5xl font-black tracking-tight">{state.current}</span>
                  <span className="text-sm sm:text-base font-semibold text-white/80">day streak</span>
                </div>
                <p className="text-xs sm:text-sm text-white/80 mt-1 mb-4">
                  {state.current === 0
                    ? "Start your glow journey today — one scan = +1 day."
                    : completedToday
                    ? `Beautiful — you've kept it going! Best ever: ${state.longest} days.`
                    : `Don't break the streak — scan today to keep ${state.current} alive.`}
                </p>

                {/* Last 7 days */}
                <div className="flex items-center gap-1.5">
                  {last7.map((d) => (
                    <div key={d.date} className="flex-1 min-w-0 flex flex-col items-center gap-1">
                      <div
                        className={`relative w-full aspect-square max-w-[44px] rounded-lg flex items-center justify-center text-xs font-bold transition-all ${
                          d.done
                            ? "bg-white text-rose-600 shadow-md"
                            : d.isToday
                            ? "bg-white/20 ring-2 ring-white/60 text-white"
                            : "bg-white/10 text-white/50"
                        }`}
                      >
                        {d.done ? "✓" : d.label}
                        {d.isToday && !d.done && (
                          <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-white animate-pulse" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* CTA */}
              <div className="sm:ml-2">
                <Button
                  size="lg"
                  onClick={startScan}
                  disabled={completedToday}
                  className={`w-full sm:w-auto rounded-xl font-bold gap-2 h-12 px-5 ${
                    completedToday
                      ? "bg-white/20 text-white/70 hover:bg-white/20"
                      : "bg-white text-rose-600 hover:bg-amber-100 shadow-xl"
                  }`}
                >
                  {completedToday ? "Done today ✓" : (<><Camera className="w-4 h-4" /> Scan now</>)}
                </Button>
              </div>
            </div>

            {/* Progress to next badge */}
            <div className="relative mt-5 pt-5 border-t border-white/15">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-white/80 font-medium">
                  Next badge: <span className="font-bold">{nextBadge.emoji} {nextBadge.name}</span>
                </span>
                <span className="font-bold">{state.current}/{nextBadge.days} days</span>
              </div>
              <div className="relative h-2 bg-white/15 rounded-full overflow-hidden">
                <div
                  className="absolute inset-y-0 left-0 bg-white rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, Math.max(0, progressToNext))}%` }}
                />
              </div>
            </div>
          </Card>

          {/* ── Daily quests card ── */}
          <Card className="p-5 sm:p-6 bg-card border-2 border-border/60 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-primary/5 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary">Today's plan</div>
                  <div className="font-bold text-lg mt-0.5">Daily quests</div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-primary" />
                </div>
              </div>

              <div className="space-y-2">
                {DAILY_QUESTS.map((q) => {
                  const Icon = q.icon
                  const done = q.id === "scan" ? completedToday : !!questDone[q.id]
                  return (
                    <button
                      key={q.id}
                      onClick={() => (q.id === "scan" ? startScan() : toggleQuest(q.id))}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border transition-all text-left ${
                        done
                          ? "bg-emerald-500/10 border-emerald-500/30"
                          : "bg-muted/30 border-border hover:border-primary/40 hover:bg-muted/60"
                      }`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          done ? "bg-emerald-500 text-white" : "bg-background border border-border text-muted-foreground"
                        }`}
                      >
                        {done ? "✓" : <Icon className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-sm font-semibold leading-tight ${done ? "line-through opacity-60" : ""}`}>
                          {q.label}
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">{q.reward}</div>
                      </div>
                      {q.id === "scan" && !done && (
                        <ArrowRight className="w-4 h-4 text-primary shrink-0" />
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Stats footer */}
              <div className="mt-4 pt-4 border-t border-border/50 grid grid-cols-2 gap-3 text-center">
                <div>
                  <div className="text-xl font-black tracking-tight">{state.totalScans}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Total scans</div>
                </div>
                <div>
                  <div className="text-xl font-black tracking-tight flex items-center justify-center gap-1">
                    {state.longest} <Trophy className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Best streak</div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Badge gallery */}
        <div className="mt-5 flex items-center gap-2 sm:gap-3 overflow-x-auto pb-1 -mx-1 px-1">
          {BADGES.map((b) => {
            const unlocked = state.longest >= b.days
            return (
              <div
                key={b.name}
                className={`shrink-0 flex items-center gap-2 px-3 py-2 rounded-full border-2 text-xs font-semibold transition ${
                  unlocked
                    ? `border-transparent bg-gradient-to-r ${b.color} text-white shadow-md`
                    : "border-dashed border-border text-muted-foreground bg-muted/30"
                }`}
              >
                <span className="text-base">{unlocked ? b.emoji : <Lock className="w-3 h-3 inline" />}</span>
                <span>{b.name}</span>
                <span className="opacity-70">· {b.days}d</span>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
