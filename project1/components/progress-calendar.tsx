"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, TrendingDown, Calendar as CalIcon } from "lucide-react"

interface HistEntry {
  ts: number
  date: string
  overall: number
  skinType: string
  concerns: Record<string, number>
}

function loadHistory(): HistEntry[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem("skinpro:history")
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function monthGrid(d: Date) {
  const year = d.getFullYear()
  const month = d.getMonth()
  const firstDay = new Date(year, month, 1)
  const start = new Date(firstDay)
  start.setDate(start.getDate() - firstDay.getDay()) // back to Sunday
  const cells: { date: string; inMonth: boolean }[] = []
  for (let i = 0; i < 42; i++) {
    const cur = new Date(start)
    cur.setDate(start.getDate() + i)
    cells.push({
      date: cur.toISOString().slice(0, 10),
      inMonth: cur.getMonth() === month,
    })
  }
  return cells
}

export function ProgressCalendar() {
  const [history, setHistory] = useState<HistEntry[]>([])
  const [cursor, setCursor] = useState(() => new Date())

  useEffect(() => {
    setHistory(loadHistory())
    const h = () => setHistory(loadHistory())
    window.addEventListener("skinpro:history-updated", h)
    return () => window.removeEventListener("skinpro:history-updated", h)
  }, [])

  const byDate = useMemo(() => {
    const m: Record<string, HistEntry> = {}
    for (const e of history) {
      const prev = m[e.date]
      if (!prev || e.ts > prev.ts) m[e.date] = e
    }
    return m
  }, [history])

  const cells = useMemo(() => monthGrid(cursor), [cursor])

  const sorted = [...history].sort((a, b) => a.ts - b.ts)
  const last = sorted[sorted.length - 1]
  const prev = sorted[sorted.length - 2]
  const delta = last && prev ? last.overall - prev.overall : 0

  const monthLabel = cursor.toLocaleString(undefined, { month: "long", year: "numeric" })

  const cellColor = (d: string) => {
    const e = byDate[d]
    if (!e) return ""
    const v = e.overall
    if (v >= 75) return "bg-emerald-500 text-white"
    if (v >= 60) return "bg-emerald-300"
    if (v >= 45) return "bg-yellow-300"
    return "bg-red-300"
  }

  return (
    <section id="progress" className="py-16 bg-muted/30">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-3"><CalIcon className="w-3 h-3 mr-1" /> Progress</Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-2">Skin progress calendar</h2>
          <p className="text-muted-foreground">Each scan is logged. Watch your overall score change over weeks.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          <Card>
            <CardContent className="p-5">
              <div className="text-sm text-muted-foreground">Total scans</div>
              <div className="text-3xl font-bold">{history.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="text-sm text-muted-foreground">Latest score</div>
              <div className="text-3xl font-bold flex items-center gap-2">
                {last ? Math.round(last.overall) : "—"}
                {last && prev && (
                  delta > 0 ? <TrendingUp className="w-5 h-5 text-emerald-500" /> :
                  delta < 0 ? <TrendingDown className="w-5 h-5 text-red-500" /> : null
                )}
                {last && prev && delta !== 0 && (
                  <span className={`text-sm ${delta > 0 ? "text-emerald-500" : "text-red-500"}`}>
                    {delta > 0 ? "+" : ""}{delta.toFixed(1)}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="text-sm text-muted-foreground">Skin type (latest)</div>
              <div className="text-3xl font-bold">{last?.skinType || "—"}</div>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <button onClick={() => { const d = new Date(cursor); d.setMonth(d.getMonth() - 1); setCursor(d) }} className="px-3 py-1 rounded border hover:bg-muted">‹</button>
              <div className="font-semibold">{monthLabel}</div>
              <button onClick={() => { const d = new Date(cursor); d.setMonth(d.getMonth() + 1); setCursor(d) }} className="px-3 py-1 rounded border hover:bg-muted">›</button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-xs text-muted-foreground mb-1">
              {["S","M","T","W","T","F","S"].map((d, i) => <div key={i} className="text-center">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((c, i) => {
                const e = byDate[c.date]
                return (
                  <div
                    key={i}
                    title={e ? `${c.date} · score ${Math.round(e.overall)}` : c.date}
                    className={`aspect-square rounded text-xs flex items-center justify-center border transition ${
                      c.inMonth ? "border-border" : "border-transparent text-muted-foreground/40"
                    } ${cellColor(c.date)}`}
                  >
                    {Number(c.date.slice(8))}
                  </div>
                )
              })}
            </div>
            <div className="flex flex-wrap gap-3 mt-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-emerald-500" /> 75+</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-emerald-300" /> 60+</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-yellow-300" /> 45+</div>
              <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-red-300" /> below 45</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
