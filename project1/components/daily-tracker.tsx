"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Droplet,
  Sun,
  Moon,
  Plus,
  Minus,
  Sparkles,
  Flame,
  Trophy,
  Share2,
  Zap,
  Target,
  Lock,
  CheckCircle2,
  RefreshCw,
} from "lucide-react"

const DAILY_GOAL_ML = 2500
const DEFAULT_ROUTINE = {
  morning: ["Gentle cleanser", "Vitamin C serum", "Moisturizer", "SPF 50"],
  evening: ["Gentle cleanser", "Treatment (retinol/BHA)", "Moisturizer"],
}

const todayKey = () => new Date().toISOString().slice(0, 10)
const dayKey = (offsetDaysBack: number) => {
  const d = new Date()
  d.setDate(d.getDate() - offsetDaysBack)
  return d.toISOString().slice(0, 10)
}
const dayLabel = (offsetDaysBack: number) => {
  const d = new Date()
  d.setDate(d.getDate() - offsetDaysBack)
  return d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 1)
}

interface DayState {
  water: number
  morning: boolean[]
  evening: boolean[]
}

const emptyDay = (): DayState => ({
  water: 0,
  morning: DEFAULT_ROUTINE.morning.map(() => false),
  evening: DEFAULT_ROUTINE.evening.map(() => false),
})

function loadDay(key: string): DayState {
  if (typeof window === "undefined") return emptyDay()
  try {
    const raw = localStorage.getItem(`skinpro:daily:${key}`)
    if (raw) {
      const parsed = JSON.parse(raw) as DayState
      // Defensive: ensure arrays exist with right length
      return {
        water: typeof parsed.water === "number" ? parsed.water : 0,
        morning: Array.isArray(parsed.morning) && parsed.morning.length === DEFAULT_ROUTINE.morning.length
          ? parsed.morning
          : DEFAULT_ROUTINE.morning.map(() => false),
        evening: Array.isArray(parsed.evening) && parsed.evening.length === DEFAULT_ROUTINE.evening.length
          ? parsed.evening
          : DEFAULT_ROUTINE.evening.map(() => false),
      }
    }
  } catch {}
  return emptyDay()
}

/* ─────────────  XP / level math  ───────────── */
const XP_PER_STEP = 15
const XP_HYDRATION_GOAL = 40
const XP_HALF_HYDRATION = 15
const XP_STREAK_BONUS = 10 // per active streak day
const XP_PER_LEVEL = 200

function levelFromXp(xp: number) {
  return Math.max(1, Math.floor(xp / XP_PER_LEVEL) + 1)
}
function xpInLevel(xp: number) {
  return xp % XP_PER_LEVEL
}

/* ─────────────  Mascot component  ───────────── */
function Mascot({
  pct,
  streak,
  allDone,
}: {
  pct: number // 0-100 today completion
  streak: number
  allDone: boolean
}) {
  // Mood from completion
  const mood = pct >= 100 ? "ecstatic" : pct >= 60 ? "happy" : pct >= 25 ? "neutral" : "sad"

  // Color tier from streak
  const tier =
    streak >= 100 ? 4 :
    streak >= 30  ? 3 :
    streak >= 14  ? 2 :
    streak >= 7   ? 1 :
    0
  const palettes = [
    { a: "#67e8f9", b: "#3b82f6", glow: "rgba(59,130,246,0.55)" }, // cool
    { a: "#fbbf24", b: "#f97316", glow: "rgba(249,115,22,0.6)" }, // warm
    { a: "#fb7185", b: "#e11d48", glow: "rgba(225,29,72,0.6)" }, // hot
    { a: "#c084fc", b: "#7c3aed", glow: "rgba(124,58,237,0.65)" }, // mythic
    { a: "#fde68a", b: "#f59e0b", glow: "rgba(245,158,11,0.75)" }, // legendary gold
  ]
  const p = palettes[tier]

  // Number of visible flame "tongues" — caps at 5
  const flames = Math.min(5, streak === 0 ? 0 : Math.max(1, Math.floor(streak / 3) + 1))

  return (
    <div className="relative w-44 h-44 sm:w-52 sm:h-52 shrink-0 mx-auto">
      {/* Outer aura — pulses harder at higher tiers */}
      <div
        className="absolute inset-0 rounded-full blur-2xl mascot-aura"
        style={{ background: p.glow, opacity: 0.5 + tier * 0.08 }}
      />

      {/* Floating sparkles when streak active */}
      {streak >= 3 && (
        <>
          <span className="absolute -top-2 left-6 text-amber-300 mascot-sparkle-a">✦</span>
          <span className="absolute top-3 -right-1 text-fuchsia-300 mascot-sparkle-b">✦</span>
          <span className="absolute bottom-6 -left-2 text-cyan-300 mascot-sparkle-c">✦</span>
        </>
      )}
      {allDone && (
        <span className="absolute -top-3 right-4 text-emerald-300 text-xl mascot-sparkle-a">★</span>
      )}

      {/* Flames at the base */}
      {flames > 0 && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-2 flex gap-0.5 items-end pointer-events-none">
          {Array.from({ length: flames }).map((_, i) => (
            <span
              key={i}
              className="block mascot-flame"
              style={{
                width: 10 + Math.abs(i - Math.floor(flames / 2)) * -1 + (i === Math.floor(flames / 2) ? 4 : 0) + 8,
                height: i === Math.floor(flames / 2) ? 32 : 22,
                background: `linear-gradient(to top, ${p.b}, ${p.a}, #fff7ed)`,
                borderRadius: "50% 50% 30% 30% / 60% 60% 40% 40%",
                animationDelay: `${i * 0.12}s`,
                opacity: 0.9,
                filter: "drop-shadow(0 0 6px " + p.glow + ")",
              }}
            />
          ))}
        </div>
      )}

      {/* Mascot orb (the "Glowy" character) */}
      <svg viewBox="0 0 200 200" className="absolute inset-0 mascot-bob">
        <defs>
          <radialGradient id="orbGrad" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor={p.a} />
            <stop offset="100%" stopColor={p.b} />
          </radialGradient>
          <radialGradient id="orbHighlight" cx="35%" cy="25%" r="22%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>

        {/* body */}
        <circle cx="100" cy="100" r="62" fill="url(#orbGrad)" />
        {/* highlight */}
        <ellipse cx="78" cy="78" rx="22" ry="14" fill="url(#orbHighlight)" />
        {/* cheeks */}
        <ellipse cx="70" cy="118" rx="9" ry="5" fill="#fda4af" opacity={0.55} />
        <ellipse cx="130" cy="118" rx="9" ry="5" fill="#fda4af" opacity={0.55} />

        {/* eyes (blinking) */}
        <g className="mascot-eye">
          <ellipse cx="84" cy="98" rx="5" ry="7" fill="#0f172a" />
          <circle cx="86" cy="95" r="1.6" fill="#fff" />
        </g>
        <g className="mascot-eye">
          <ellipse cx="116" cy="98" rx="5" ry="7" fill="#0f172a" />
          <circle cx="118" cy="95" r="1.6" fill="#fff" />
        </g>

        {/* mouth — varies by mood */}
        {mood === "ecstatic" && (
          <path d="M82 122 Q100 145 118 122 Q100 132 82 122" fill="#0f172a" />
        )}
        {mood === "happy" && (
          <path d="M84 124 Q100 138 116 124" stroke="#0f172a" strokeWidth="3" fill="none" strokeLinecap="round" />
        )}
        {mood === "neutral" && (
          <line x1="86" y1="126" x2="114" y2="126" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
        )}
        {mood === "sad" && (
          <path d="M86 130 Q100 120 114 130" stroke="#0f172a" strokeWidth="3" fill="none" strokeLinecap="round" />
        )}

        {/* crown when allDone or tier>=3 */}
        {(allDone || tier >= 3) && (
          <g transform="translate(72,28)">
            <path d="M0 22 L8 6 L18 18 L28 0 L38 18 L48 6 L56 22 Z" fill="#fbbf24" stroke="#92400e" strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="28" cy="11" r="2.5" fill="#ef4444" />
          </g>
        )}
      </svg>
    </div>
  )
}

/* ─────────────  Component  ───────────── */
export function DailyTracker() {
  // SSR-safe: start with empty defaults so server & first client render match
  const [state, setState] = useState<DayState>(() => emptyDay())
  const [streak, setStreak] = useState(0)
  const [bestStreak, setBestStreak] = useState(0)
  const [history, setHistory] = useState<boolean[]>(() => Array(7).fill(false))
  const [mounted, setMounted] = useState(false)
  const [shareToast, setShareToast] = useState("")
  const [unlockToast, setUnlockToast] = useState<string | null>(null)

  // Load everything client-side after mount (avoids hydration mismatch)
  useEffect(() => {
    setMounted(true)
    const today = loadDay(todayKey())
    setState(today)

    // Compute streak
    let s = 0
    for (let i = 0; i < 365; i++) {
      const day = loadDay(dayKey(i))
      const did = day.water > 0 || day.morning.some(Boolean) || day.evening.some(Boolean)
      if (!did) break
      s++
    }
    setStreak(s)

    // Best streak
    try {
      const b = parseInt(localStorage.getItem("skinpro:streak:best") || "0", 10) || 0
      const newBest = Math.max(b, s)
      if (newBest !== b) localStorage.setItem("skinpro:streak:best", String(newBest))
      setBestStreak(newBest)
    } catch {}

    // 7-day history (most recent on right)
    const hist: boolean[] = []
    for (let i = 6; i >= 0; i--) {
      const day = loadDay(dayKey(i))
      hist.push(day.water > 0 || day.morning.some(Boolean) || day.evening.some(Boolean))
    }
    setHistory(hist)
  }, [])

  const persist = (next: DayState) => {
    setState(next)
    try {
      localStorage.setItem(`skinpro:daily:${todayKey()}`, JSON.stringify(next))
      // Recompute streak inline
      let s = 0
      for (let i = 0; i < 365; i++) {
        const day = i === 0 ? next : loadDay(dayKey(i))
        const did = day.water > 0 || day.morning.some(Boolean) || day.evening.some(Boolean)
        if (!did) break
        s++
      }
      setStreak(s)
      const b = parseInt(localStorage.getItem("skinpro:streak:best") || "0", 10) || 0
      const newBest = Math.max(b, s)
      if (newBest !== b) {
        localStorage.setItem("skinpro:streak:best", String(newBest))
        setBestStreak(newBest)
      }
      // Update today's slot in history
      setHistory((h) => {
        const copy = [...h]
        copy[6] = next.water > 0 || next.morning.some(Boolean) || next.evening.some(Boolean)
        return copy
      })
    } catch {}
  }

  const addWater = (delta: number) => {
    persist({ ...state, water: Math.max(0, Math.min(5000, state.water + delta)) })
  }

  const toggleStep = (when: "morning" | "evening", idx: number) => {
    const next = { ...state, [when]: state[when].map((v, i) => (i === idx ? !v : v)) }
    persist(next as DayState)
  }

  const resetToday = () => {
    if (confirm("Reset today's progress? Your streak will continue if you log again today.")) {
      persist(emptyDay())
    }
  }

  /* ─── Derived metrics ─── */
  const waterPct = Math.min(100, (state.water / DAILY_GOAL_ML) * 100)
  const morningDone = state.morning.filter(Boolean).length
  const eveningDone = state.evening.filter(Boolean).length
  const totalSteps = state.morning.length + state.evening.length
  const totalDone = morningDone + eveningDone
  const overallPct = Math.round(((totalDone + (state.water >= DAILY_GOAL_ML ? 2 : state.water >= DAILY_GOAL_ML / 2 ? 1 : 0)) / (totalSteps + 2)) * 100)
  const allDone = totalDone === totalSteps && state.water >= DAILY_GOAL_ML * 0.6

  // Today's XP earned from current state
  const todayXp = useMemo(() => {
    let xp = totalDone * XP_PER_STEP
    if (state.water >= DAILY_GOAL_ML) xp += XP_HYDRATION_GOAL
    else if (state.water >= DAILY_GOAL_ML / 2) xp += XP_HALF_HYDRATION
    if (allDone) xp += 50 // perfect day bonus
    return xp
  }, [totalDone, state.water, allDone])

  // Lifetime XP (rough): streak * baseline + today bonus
  const lifetimeXp = streak * 60 + streak * XP_STREAK_BONUS + todayXp
  const level = levelFromXp(lifetimeXp)
  const xpProgress = xpInLevel(lifetimeXp)
  const xpToNext = XP_PER_LEVEL - xpProgress

  /* ─── Quests (derived) ─── */
  type Quest = { id: string; title: string; xp: number; done: boolean; icon: typeof Sun; tone: string }
  const quests: Quest[] = [
    {
      id: "morning",
      title: "Complete morning routine",
      xp: state.morning.length * XP_PER_STEP,
      done: morningDone === state.morning.length,
      icon: Sun,
      tone: "from-amber-400 to-orange-500",
    },
    {
      id: "evening",
      title: "Complete evening routine",
      xp: state.evening.length * XP_PER_STEP,
      done: eveningDone === state.evening.length,
      icon: Moon,
      tone: "from-indigo-500 to-purple-600",
    },
    {
      id: "hydration",
      title: `Drink ${DAILY_GOAL_ML / 1000}L of water`,
      xp: XP_HYDRATION_GOAL,
      done: state.water >= DAILY_GOAL_ML,
      icon: Droplet,
      tone: "from-blue-500 to-cyan-500",
    },
    {
      id: "perfect",
      title: "Earn the Perfect Day bonus",
      xp: 50,
      done: allDone,
      icon: Sparkles,
      tone: "from-fuchsia-500 to-pink-500",
    },
  ]
  const questsDone = quests.filter((q) => q.done).length

  /* ─── Milestones ─── */
  const MILESTONES = [
    { d: 3, label: "Spark", emoji: "✨" },
    { d: 7, label: "Glow Week", emoji: "🔥" },
    { d: 14, label: "Radiant", emoji: "🌟" },
    { d: 30, label: "Mythic Glow", emoji: "👑" },
    { d: 100, label: "Legendary", emoji: "🏆" },
  ]
  const nextMilestone = MILESTONES.find((m) => streak < m.d) || MILESTONES[MILESTONES.length - 1]
  const milestonePct = Math.min(100, Math.round((streak / nextMilestone.d) * 100))

  // Detect milestone unlock
  useEffect(() => {
    if (!mounted) return
    const lastSeen = parseInt(localStorage.getItem("skinpro:streak:milestoneSeen") || "0", 10) || 0
    const justHit = MILESTONES.find((m) => streak >= m.d && lastSeen < m.d)
    if (justHit) {
      localStorage.setItem("skinpro:streak:milestoneSeen", String(justHit.d))
      setUnlockToast(`${justHit.emoji} Milestone unlocked: ${justHit.label} (${justHit.d}-day streak)`)
      window.setTimeout(() => setUnlockToast(null), 5000)
    }
  }, [streak, mounted])

  const handleShare = async () => {
    const text = `🔥 ${streak}-day skincare streak on SkinInsight AI · Level ${level} · ${lifetimeXp} XP. Join me!`
    try {
      if (navigator.share) {
        await navigator.share({ title: "My SkinInsight streak", text })
        return
      }
      await navigator.clipboard.writeText(text)
      setShareToast("Copied to clipboard!")
      window.setTimeout(() => setShareToast(""), 2000)
    } catch {
      setShareToast("Could not share")
      window.setTimeout(() => setShareToast(""), 2000)
    }
  }

  return (
    <section id="tracker" className="relative py-12 sm:py-16 bg-gradient-to-b from-background via-muted/20 to-background overflow-hidden">
      {/* Local mascot keyframes */}
      <style jsx>{`
        @keyframes mascotBob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-6px) } }
        @keyframes mascotBlink { 0%,92%,100% { transform: scaleY(1) } 95% { transform: scaleY(0.1) } }
        @keyframes mascotPulse { 0%,100% { transform: scale(1); opacity: var(--ao,0.55) } 50% { transform: scale(1.08); opacity: calc(var(--ao,0.55) + 0.12) } }
        @keyframes flameFlicker { 0%,100% { transform: scaleY(1) translateY(0); filter: brightness(1) } 50% { transform: scaleY(1.15) translateY(-2px); filter: brightness(1.18) } }
        @keyframes sparkleA { 0%,100% { opacity: 0; transform: translateY(0) scale(0.8) } 50% { opacity: 1; transform: translateY(-6px) scale(1.1) } }
        @keyframes sparkleB { 0%,100% { opacity: 0; transform: translate(0,0) scale(0.8) } 50% { opacity: 1; transform: translate(4px,-4px) scale(1.15) } }
        @keyframes sparkleC { 0%,100% { opacity: 0; transform: translate(0,0) scale(0.8) } 50% { opacity: 1; transform: translate(-4px,2px) scale(1.05) } }
        @keyframes toastIn { from { opacity: 0; transform: translateY(-12px) } to { opacity: 1; transform: translateY(0) } }
        :global(.mascot-bob) { animation: mascotBob 3.6s ease-in-out infinite }
        :global(.mascot-eye) { transform-origin: center; animation: mascotBlink 4.2s ease-in-out infinite }
        :global(.mascot-aura) { animation: mascotPulse 2.6s ease-in-out infinite }
        :global(.mascot-flame) { transform-origin: bottom center; animation: flameFlicker 0.9s ease-in-out infinite }
        :global(.mascot-sparkle-a) { animation: sparkleA 2.4s ease-in-out infinite }
        :global(.mascot-sparkle-b) { animation: sparkleB 2.7s ease-in-out infinite 0.4s }
        :global(.mascot-sparkle-c) { animation: sparkleC 3s ease-in-out infinite 0.8s }
        :global(.toast-in) { animation: toastIn 0.35s ease-out both }
      `}</style>

      {/* Unlock toast */}
      {unlockToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 toast-in">
          <div className="px-4 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-fuchsia-500 text-white font-bold text-sm shadow-2xl border border-white/20">
            {unlockToast}
          </div>
        </div>
      )}

      <div className="container mx-auto max-w-6xl px-4 relative">
        {/* Premium header */}
        <div className="text-center mb-7 sm:mb-9">
          <Badge variant="secondary" className="mb-3 px-3 py-1 rounded-full">
            <Sparkles className="w-3 h-3 mr-1.5" /> Daily quest
          </Badge>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold mb-2 tracking-tight">
            Today's <span className="bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 bg-clip-text text-transparent">glow plan</span>
          </h2>
          <p className="text-muted-foreground text-sm sm:text-base max-w-md mx-auto">
            Tap each step as you do it. Build your streak. Level up Glowy ✨
          </p>
        </div>

        {/* ──────────  Streak Hero (gamified)  ────────── */}
        <Card className="relative overflow-hidden border-2 border-primary/20 mb-5 sm:mb-6 bg-gradient-to-br from-indigo-500/5 via-fuchsia-500/5 to-amber-500/5">
          {/* ambient glows */}
          <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-fuchsia-500/15 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />
          <CardContent className="relative p-5 sm:p-7 md:p-8">
            <div className="grid md:grid-cols-[auto,1fr] gap-6 sm:gap-8 items-center">
              {/* Mascot */}
              <Mascot pct={overallPct} streak={streak} allDone={allDone} />

              {/* Stats */}
              <div className="min-w-0">
                <div className="flex items-center flex-wrap gap-2 mb-2">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500/20 to-fuchsia-500/20 border border-amber-400/40">
                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-[11px] font-extrabold tracking-wide">LEVEL {level}</span>
                  </div>
                  <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-card/80 border border-border/60">
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-[11px] font-bold">+{todayXp} XP today</span>
                  </div>
                  <button
                    onClick={handleShare}
                    className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/80 border border-border/60 hover:bg-card transition text-[11px] font-bold"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </button>
                </div>

                {/* Streak number */}
                <div className="flex items-end gap-2 sm:gap-3 mb-3">
                  <div className="flex items-baseline gap-1.5">
                    <Flame className="w-7 h-7 sm:w-8 sm:h-8 text-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.6)]" />
                    <span className="text-5xl sm:text-6xl font-black bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 bg-clip-text text-transparent leading-none tabular-nums">
                      {streak}
                    </span>
                    <span className="text-base sm:text-lg font-bold text-muted-foreground">day{streak === 1 ? "" : "s"}</span>
                  </div>
                  {bestStreak > 0 && (
                    <span className="ml-auto text-[11px] sm:text-xs text-muted-foreground font-semibold">
                      Best: <span className="text-foreground font-bold">{bestStreak}</span> 🏆
                    </span>
                  )}
                </div>

                {/* Level XP bar */}
                <div className="mb-3">
                  <div className="flex justify-between items-center mb-1.5 text-[11px] font-semibold">
                    <span className="text-muted-foreground">Lvl {level} progress</span>
                    <span className="text-foreground tabular-nums">{xpProgress} / {XP_PER_LEVEL} XP · {xpToNext} to lvl {level + 1}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-muted overflow-hidden border border-border/60">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out relative"
                      style={{
                        width: `${(xpProgress / XP_PER_LEVEL) * 100}%`,
                        background: "linear-gradient(90deg, #6366f1, #d946ef, #f59e0b)",
                      }}
                    >
                      <div className="absolute inset-0 opacity-50 mix-blend-overlay" style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.5), transparent)" }} />
                    </div>
                  </div>
                </div>

                {/* Next milestone */}
                <div>
                  <div className="flex justify-between items-center mb-1.5 text-[11px] font-semibold">
                    <span className="text-muted-foreground inline-flex items-center gap-1">
                      <Target className="w-3 h-3" />
                      Next: <span className="text-foreground">{nextMilestone.emoji} {nextMilestone.label}</span>
                    </span>
                    <span className="text-foreground tabular-nums">{streak} / {nextMilestone.d}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden border border-border/60">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{ width: `${milestonePct}%`, background: "linear-gradient(90deg, #f59e0b, #ec4899)" }}
                    />
                  </div>
                </div>

                {/* Milestone badges */}
                <div className="mt-4 flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  {MILESTONES.map((m) => {
                    const unlocked = streak >= m.d
                    return (
                      <div
                        key={m.d}
                        className={`group relative w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-base sm:text-lg border-2 transition ${
                          unlocked
                            ? "bg-gradient-to-br from-amber-400/30 to-fuchsia-500/20 border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,0.4)]"
                            : "bg-muted/40 border-border/60 grayscale opacity-60"
                        }`}
                        title={`${m.label} · ${m.d} days`}
                      >
                        {unlocked ? <span>{m.emoji}</span> : <Lock className="w-3.5 h-3.5 text-muted-foreground" />}
                        <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-muted-foreground opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                          {m.d}d
                        </span>
                      </div>
                    )
                  })}
                </div>

                {/* 7-day heatmap */}
                <div className="mt-7">
                  <div className="text-[11px] font-bold text-muted-foreground mb-1.5 uppercase tracking-wider">Last 7 days</div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {history.map((on, i) => {
                      const offset = 6 - i
                      const isToday = offset === 0
                      return (
                        <div key={i} className="flex flex-col items-center gap-1">
                          <div
                            className={`w-full aspect-square rounded-lg border-2 flex items-center justify-center transition ${
                              on
                                ? "bg-gradient-to-br from-emerald-500 to-teal-500 border-emerald-400 shadow-md"
                                : "bg-muted/40 border-border/60"
                            } ${isToday ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}`}
                          >
                            {on && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                          </div>
                          <span className={`text-[10px] font-bold ${isToday ? "text-primary" : "text-muted-foreground"}`}>{dayLabel(offset)}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ──────────  Daily Quests  ────────── */}
        <Card className="overflow-hidden border-2 border-border/60 mb-5 sm:mb-6">
          <CardContent className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-500 flex items-center justify-center shadow-md">
                  <Target className="w-4 h-4 text-white" />
                </div>
                <div>
                  <div className="font-bold leading-tight">Daily quests</div>
                  <div className="text-[11px] text-muted-foreground">{questsDone}/{quests.length} complete · resets at midnight</div>
                </div>
              </div>
              <Badge variant="outline" className="font-mono text-[11px]" suppressHydrationWarning>
                {mounted ? `+${todayXp} XP` : "+0 XP"}
              </Badge>
            </div>

            <ul className="grid sm:grid-cols-2 gap-2.5">
              {quests.map((q) => {
                const Icon = q.icon
                return (
                  <li key={q.id}>
                    <div
                      className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition ${
                        q.done
                          ? "bg-gradient-to-r from-emerald-500/10 to-teal-500/5 border-emerald-400/60"
                          : "bg-card border-border/60"
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${q.tone} flex items-center justify-center shadow-md shrink-0`}>
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className={`text-sm font-bold ${q.done ? "line-through text-muted-foreground" : ""}`}>{q.title}</div>
                        <div className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                          <Zap className="w-3 h-3 text-amber-500" />
                          +{q.xp} XP
                        </div>
                      </div>
                      {q.done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : (
                        <div className="w-5 h-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </CardContent>
        </Card>

        {/* ──────────  Hydration / Morning / Evening  ────────── */}
        <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
          {/* Hydration */}
          <Card className="md:col-span-1 overflow-hidden border-2 border-border/60 bg-gradient-to-br from-blue-500/5 to-cyan-500/5">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 font-bold">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-md">
                    <Droplet className="w-4 h-4 text-white" fill="currentColor" />
                  </div>
                  Hydration
                </div>
                <Badge variant="outline" className="font-mono text-[11px]" suppressHydrationWarning>
                  {mounted ? `${state.water}/${DAILY_GOAL_ML}ml` : `0/${DAILY_GOAL_ML}ml`}
                </Badge>
              </div>

              <div className="relative h-44 w-28 mx-auto rounded-3xl border-2 border-blue-300/60 overflow-hidden bg-gradient-to-b from-blue-50 to-blue-100/40 dark:from-blue-950/40 dark:to-blue-900/20 shadow-inner">
                <div
                  className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-blue-600 via-blue-500 to-cyan-400 transition-all duration-700 ease-out"
                  style={{ height: `${waterPct}%` }}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-white/30 blur-sm" />
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="font-extrabold text-2xl mix-blend-difference text-white" suppressHydrationWarning>
                    {mounted ? Math.round(waterPct) : 0}%
                  </div>
                  <div className="text-[10px] font-semibold mix-blend-difference text-white/90 uppercase tracking-widest">of goal</div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 mt-5">
                <Button size="sm" variant="outline" onClick={() => addWater(-250)} className="rounded-xl"><Minus className="w-3.5 h-3.5" /></Button>
                <Button size="sm" onClick={() => addWater(250)} className="rounded-xl">+250</Button>
                <Button size="sm" onClick={() => addWater(500)} className="rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500"><Plus className="w-3 h-3 mr-0.5" />500</Button>
              </div>
            </CardContent>
          </Card>

          {/* Morning */}
          <Card className="overflow-hidden border-2 border-border/60 bg-gradient-to-br from-amber-500/5 to-orange-500/5">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 font-bold">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-md">
                    <Sun className="w-4 h-4 text-white" fill="currentColor" />
                  </div>
                  Morning
                </div>
                <Badge variant="outline" className="font-mono text-[11px]" suppressHydrationWarning>
                  {mounted ? `${morningDone}/${state.morning.length}` : `0/${state.morning.length}`}
                </Badge>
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
                      <span className="text-[10px] font-bold text-amber-500 inline-flex items-center gap-0.5 shrink-0">
                        <Zap className="w-3 h-3" />+{XP_PER_STEP}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Evening */}
          <Card className="overflow-hidden border-2 border-border/60 bg-gradient-to-br from-indigo-500/5 to-purple-500/5">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2 font-bold">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-md">
                    <Moon className="w-4 h-4 text-white" fill="currentColor" />
                  </div>
                  Evening
                </div>
                <Badge variant="outline" className="font-mono text-[11px]" suppressHydrationWarning>
                  {mounted ? `${eveningDone}/${state.evening.length}` : `0/${state.evening.length}`}
                </Badge>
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
                      <span className="text-[10px] font-bold text-indigo-500 inline-flex items-center gap-0.5 shrink-0">
                        <Zap className="w-3 h-3" />+{XP_PER_STEP}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Bottom row: reset + share toast */}
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="ghost" size="sm" onClick={resetToday} className="text-xs text-muted-foreground hover:text-foreground gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" />
            Reset today
          </Button>
          {shareToast && (
            <span className="text-xs font-semibold text-emerald-600 toast-in">{shareToast}</span>
          )}
        </div>
      </div>
    </section>
  )
}
