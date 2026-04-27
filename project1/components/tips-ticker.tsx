"use client"

import { useEffect, useState } from "react"
import { Lightbulb } from "lucide-react"

export function TipsTicker() {
  const [tips, setTips] = useState<string[]>([])
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    let cancelled = false
    const fetchTips = () => {
      fetch("/api/tips?n=10")
        .then((r) => r.json())
        .then((j) => { if (!cancelled && j.tips) setTips(j.tips) })
        .catch(() => {})
    }
    fetchTips()
    const refresh = setInterval(fetchTips, 60_000)
    return () => { cancelled = true; clearInterval(refresh) }
  }, [])

  useEffect(() => {
    if (tips.length === 0) return
    const t = setInterval(() => setIdx((i) => (i + 1) % tips.length), 5000)
    return () => clearInterval(t)
  }, [tips.length])

  if (tips.length === 0) return null
  return (
    <div className="bg-gradient-to-r from-amber-50 via-yellow-50 to-amber-50 dark:from-amber-950/30 dark:via-yellow-950/30 dark:to-amber-950/30 border-y border-amber-200 dark:border-amber-900 py-3">
      <div className="container mx-auto max-w-6xl px-4 flex items-center gap-3">
        <Lightbulb className="w-5 h-5 text-amber-600 flex-shrink-0" />
        <div className="text-sm font-medium text-amber-900 dark:text-amber-200 flex-1 truncate transition-all">
          {tips[idx]}
        </div>
        <div className="hidden sm:flex gap-1">
          {tips.slice(0, 5).map((_, i) => (
            <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === idx % 5 ? "bg-amber-600" : "bg-amber-300"}`} />
          ))}
        </div>
      </div>
    </div>
  )
}
