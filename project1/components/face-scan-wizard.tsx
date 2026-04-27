"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Camera, Upload, CheckCircle2, Loader2, RefreshCw, Sparkles, Activity, Sun, Droplets, Flame, Wind, Eye, Heart, Layers, Zap, ShieldCheck,
  Image as ImageIcon, ScanFace, AlertTriangle, TrendingUp, Pill, MapPin, Share2, Download, Moon, Circle,
} from "lucide-react"
const ANGLES = [
  { id: "front", label: "Front", hint: "Look straight at the camera", emoji: "😊" },
  { id: "left", label: "Left side", hint: "Slowly turn your head right", emoji: "↩️" },
  { id: "right", label: "Right side", hint: "Slowly turn your head left", emoji: "↪️" },
] as const
type AngleId = typeof ANGLES[number]["id"]

interface Region { oiliness: number; redness: number; spots: number; coverage: number }
interface AnalysisResult {
  anglesAnalyzed: number; agreement: number
  skinType: { label: string; confidence: number; scores: Record<string, number> }
  skinAge?: { estimate: number; band: string }
  concerns: Record<string, number>
  regions?: Record<string, Region>
  severityAlerts?: Array<{ level: string; concern: string; message: string }>
  ingredientPriority?: Array<{ ingredient: string; helps: string[]; score: number }>
  lesionCount: number; overallScore: number
  heatmap?: string; heatmapLegend?: Record<string, string>
  recommendations?: Array<{ concern: string; severity: number; level: string; tip: string; ingredients?: string[] }>
  routine?: Record<string, string[]>
  diet?: string[]; lifestyle?: string[]
  perAngle?: Array<{ label: string; confidence: number; overall: number }>
  version?: string
}

const CONCERN_META: Record<string, { icon: any; label: string; positive?: boolean; color: string }> = {
  acne: { icon: Activity, label: "Acne", color: "#ef4444" },
  pigmentation: { icon: Sun, label: "Pigmentation", color: "#a855f7" },
  redness: { icon: Flame, label: "Redness", color: "#f97316" },
  oiliness: { icon: Droplets, label: "Oiliness", color: "#eab308" },
  dryness: { icon: Wind, label: "Dryness", color: "#06b6d4" },
  pores: { icon: Eye, label: "Pores", color: "#64748b" },
  wrinkles: { icon: Layers, label: "Wrinkles", color: "#8b5cf6" },
  dullness: { icon: Zap, label: "Dullness", color: "#94a3b8" },
  dark_circles: { icon: Moon, label: "Dark circles", color: "#6366f1" },
  blackheads: { icon: Circle, label: "Blackheads", color: "#475569" },
  hydration: { icon: Heart, label: "Hydration", positive: true, color: "#10b981" },
  evenness: { icon: ShieldCheck, label: "Tone Evenness", positive: true, color: "#10b981" },
}
const REGION_LABELS: Record<string, string> = {
  forehead: "Forehead", left_cheek: "Left cheek", right_cheek: "Right cheek", nose: "Nose / T-zone", chin: "Chin",
}

function severityClass(score: number, positive = false) {
  const v = positive ? 100 - score : score
  if (v >= 70) return "bg-red-500"
  if (v >= 50) return "bg-orange-500"
  if (v >= 30) return "bg-yellow-500"
  return "bg-emerald-500"
}
function severityText(level: string) {
  return ({ high: "text-red-600 bg-red-50 border-red-200", medium: "text-amber-700 bg-amber-50 border-amber-200", low: "text-blue-700 bg-blue-50 border-blue-200" } as any)[level] || "text-muted-foreground"
}

function pushHistoryEntry(result: AnalysisResult) {
  if (typeof window === "undefined") return
  try {
    const key = "skinpro:history"
    const raw = localStorage.getItem(key)
    const arr: any[] = raw ? JSON.parse(raw) : []
    arr.push({ ts: Date.now(), date: new Date().toISOString().slice(0, 10), overall: result.overallScore, skinType: result.skinType.label, concerns: result.concerns, heatmap: result.heatmap })
    localStorage.setItem(key, JSON.stringify(arr.slice(-180)))
    localStorage.setItem("skinpro:lastAnalysis", JSON.stringify(result))
    window.dispatchEvent(new Event("skinpro:history-updated"))
    window.dispatchEvent(new CustomEvent("skinpro:analysis", { detail: result }))
  } catch {}
}

interface LiveMetrics {
  facePresent: boolean; centered: boolean; brightness: number; faceCoverage: number
  spots: { x: number; y: number; r: number; type: "acne" | "shine" | "dark" }[]
}

export function FaceScanWizard() {
  const [tab, setTab] = useState<"scan" | "upload">("scan")
  const [angles, setAngles] = useState<Record<AngleId, string | null>>({ front: null, left: null, right: null })
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [activeAngle, setActiveAngle] = useState<AngleId>("front")
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [autoCapture, setAutoCapture] = useState(true)
  const [live, setLive] = useState<LiveMetrics>({ facePresent: false, centered: false, brightness: 0, faceCoverage: 0, spots: [] })
  const [stableMs, setStableMs] = useState(0)

  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const captureRef = useRef<HTMLCanvasElement>(null)
  const analyzerRef = useRef<HTMLCanvasElement>(null)
  const lastStableRef = useRef<number>(0)

  useEffect(() => () => { stream?.getTracks().forEach((t) => t.stop()) }, [stream])

  const startCamera = async () => {
    setError(null)
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } }, audio: false,
      })
      setStream(s)
      if (videoRef.current) videoRef.current.srcObject = s
    } catch { setError("Camera unavailable. Please use Upload tab instead.") }
  }

  const analyzeFrame = useCallback((): LiveMetrics | null => {
    const v = videoRef.current; const c = analyzerRef.current
    if (!v || !c || !v.videoWidth) return null
    const W = 160; const H = Math.round((v.videoHeight / v.videoWidth) * W)
    c.width = W; c.height = H
    const ctx = c.getContext("2d", { willReadFrequently: true }); if (!ctx) return null
    ctx.drawImage(v, 0, 0, W, H)
    const data = ctx.getImageData(0, 0, W, H).data

    let skinPx = 0, totalLum = 0, cxAcc = 0, cyAcc = 0
    const spots: LiveMetrics["spots"] = []
    for (let y = 0; y < H; y += 2) {
      for (let x = 0; x < W; x += 2) {
        const i = (y * W + x) * 4
        const r = data[i], g = data[i + 1], b = data[i + 2]
        const Y = 0.299 * r + 0.587 * g + 0.114 * b
        const Cr = (r - Y) * 0.713 + 128
        const Cb = (b - Y) * 0.564 + 128
        totalLum += Y
        if (Cr >= 133 && Cr <= 173 && Cb >= 77 && Cb <= 127 && Y > 40) {
          skinPx++; cxAcc += x; cyAcc += y
        }
      }
    }
    const sampledPx = (W * H) / 4
    const coverage = skinPx / sampledPx
    const brightness = totalLum / sampledPx / 255
    const cx = skinPx > 0 ? cxAcc / skinPx / W : 0.5
    const cy = skinPx > 0 ? cyAcc / skinPx / H : 0.5

    if (skinPx > sampledPx * 0.05) {
      const stride = 12
      for (let y = stride; y < H - stride && spots.length < 18; y += stride) {
        for (let x = stride; x < W - stride && spots.length < 18; x += stride) {
          const i = (y * W + x) * 4
          const r = data[i], g = data[i + 1], b = data[i + 2]
          const Y = 0.299 * r + 0.587 * g + 0.114 * b
          const Cr = (r - Y) * 0.713 + 128
          const Cb = (b - Y) * 0.564 + 128
          if (!(Cr >= 133 && Cr <= 173 && Cb >= 77 && Cb <= 127)) continue
          const max = Math.max(r, g, b), min = Math.min(r, g, b)
          const sat = max === 0 ? 0 : (max - min) / max
          if (Y > 200 && sat < 0.25) { spots.push({ x: x / W, y: y / H, r: 6, type: "shine" }); continue }
          const j = ((y - 6) * W + (x - 6)) * 4
          const Yn = 0.299 * data[j] + 0.587 * data[j + 1] + 0.114 * data[j + 2]
          if (Yn - Y > 25 && r > g + 10) spots.push({ x: x / W, y: y / H, r: 7, type: "acne" })
          else if (Yn - Y > 30) spots.push({ x: x / W, y: y / H, r: 6, type: "dark" })
        }
      }
    }

    const facePresent = coverage > 0.06
    const centered = facePresent && Math.abs(cx - 0.5) < 0.18 && Math.abs(cy - 0.5) < 0.22 && brightness > 0.25 && brightness < 0.85
    return { facePresent, centered, brightness, faceCoverage: coverage, spots }
  }, [])

  const renderOverlay = useCallback((m: LiveMetrics, t: number) => {
    const v = videoRef.current; const o = overlayRef.current
    if (!v || !o || !v.videoWidth) return
    o.width = v.clientWidth; o.height = v.clientHeight
    const ctx = o.getContext("2d"); if (!ctx) return
    ctx.clearRect(0, 0, o.width, o.height)
    const W = o.width, H = o.height
    const cx = W / 2, cy = H / 2
    const ovalRX = W * 0.28, ovalRY = H * 0.40

    // Minimal face oval guide
    ctx.lineWidth = 2
    ctx.setLineDash([8, 8])
    ctx.strokeStyle = m.centered ? "rgba(16,185,129,0.85)" : m.facePresent ? "rgba(245,158,11,0.85)" : "rgba(255,255,255,0.4)"
    ctx.beginPath(); ctx.ellipse(cx, cy, ovalRX, ovalRY, 0, 0, Math.PI * 2); ctx.stroke()
    ctx.setLineDash([])

    if (m.centered) {
      // Soft scan sweep line
      const sweepY = cy - ovalRY + ((t / 12) % (ovalRY * 2))
      const grad = ctx.createLinearGradient(0, sweepY - 30, 0, sweepY + 30)
      grad.addColorStop(0, "rgba(16,185,129,0)")
      grad.addColorStop(0.5, "rgba(16,185,129,0.55)")
      grad.addColorStop(1, "rgba(16,185,129,0)")
      ctx.fillStyle = grad
      ctx.beginPath(); ctx.ellipse(cx, sweepY, ovalRX, 6, 0, 0, Math.PI * 2); ctx.fill()

      // Under-eye ROI hint (where dark circles are detected)
      ctx.strokeStyle = "rgba(99,102,241,0.55)"
      ctx.lineWidth = 1.5
      ctx.setLineDash([3, 4])
      const eyeY = cy - ovalRY * 0.15
      const eyeH = ovalRY * 0.18
      ctx.strokeRect(cx - ovalRX * 0.55, eyeY, ovalRX * 0.45, eyeH)
      ctx.strokeRect(cx + ovalRX * 0.10, eyeY, ovalRX * 0.45, eyeH)
      ctx.setLineDash([])
    }

    // Live spot markers (small, clean)
    for (const s of m.spots) {
      const sx = s.x * W, sy = s.y * H
      const color = s.type === "acne" ? "#ef4444" : s.type === "shine" ? "#eab308" : "#a855f7"
      ctx.strokeStyle = color; ctx.lineWidth = 1.5
      const pulse = 1 + 0.2 * Math.sin(t / 280)
      ctx.beginPath(); ctx.arc(sx, sy, 5 * pulse, 0, Math.PI * 2); ctx.stroke()
    }
  }, [])

  const captureCurrent = useCallback(() => {
    const v = videoRef.current; const c = captureRef.current
    if (!v || !c) return
    c.width = v.videoWidth; c.height = v.videoHeight
    const ctx = c.getContext("2d"); if (!ctx) return
    ctx.drawImage(v, 0, 0)
    const dataUrl = c.toDataURL("image/jpeg", 0.92)
    setAngles((a) => {
      const next = { ...a, [activeAngle]: dataUrl }
      const idx = ANGLES.findIndex((x) => x.id === activeAngle)
      for (let off = 1; off <= ANGLES.length; off++) {
        const cand = ANGLES[(idx + off) % ANGLES.length]
        if (!next[cand.id]) { setActiveAngle(cand.id); break }
      }
      return next
    })
    lastStableRef.current = 0; setStableMs(0)
  }, [activeAngle])

  useEffect(() => {
    if (!stream) return
    let raf = 0; let prevTs = performance.now()
    const tick = (ts: number) => {
      const dt = ts - prevTs; prevTs = ts
      const m = analyzeFrame()
      if (m) {
        setLive(m); renderOverlay(m, ts)
        if (autoCapture && tab === "scan" && m.centered && !angles[activeAngle]) {
          lastStableRef.current += dt; setStableMs(lastStableRef.current)
          if (lastStableRef.current > 1400) captureCurrent()
        } else { lastStableRef.current = 0; setStableMs(0) }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [stream, analyzeFrame, renderOverlay, autoCapture, activeAngle, angles, tab, captureCurrent])

  const onUpload = (angle: AngleId, file: File) => {
    const reader = new FileReader()
    reader.onload = () => setAngles((a) => ({ ...a, [angle]: String(reader.result) }))
    reader.readAsDataURL(file)
  }
  const reset = () => { setAngles({ front: null, left: null, right: null }); setResult(null); setError(null); setActiveAngle("front") }

  const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => (await fetch(dataUrl)).blob()

  const analyze = async () => {
    const filled = Object.entries(angles).filter(([, v]) => !!v)
    if (filled.length === 0) { setError("Please capture or upload at least one photo."); return }
    setAnalyzing(true); setError(null)
    try {
      const fd = new FormData()
      for (const [id, dataUrl] of filled) {
        const blob = await dataUrlToBlob(dataUrl as string)
        fd.append(id, blob, `${id}.jpg`)
      }
      const res = await fetch("/api/analyze-multi", { method: "POST", body: fd })
      const json = await res.json()
      if (!json.success) throw new Error(json.error || "Analysis failed")
      setResult(json.analysis); pushHistoryEntry(json.analysis)
      stream?.getTracks().forEach((t) => t.stop()); setStream(null)
      setTimeout(() => document.getElementById("analysis-result")?.scrollIntoView({ behavior: "smooth", block: "start" }), 100)
    } catch (e: any) { setError(e.message || "Something went wrong.") }
    finally { setAnalyzing(false) }
  }

  const filledCount = Object.values(angles).filter(Boolean).length

  return (
    <section id="prediction" className="py-20 bg-gradient-to-b from-background via-muted/30 to-background">
      <div className="container mx-auto max-w-5xl px-4">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-4">
            <ScanFace className="w-3 h-3 mr-1" /> Live skin scan
          </Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-2">Scan your skin</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Three angles. Auto-captured when you hold steady. Spots, dark circles and shine are detected live.
          </p>
        </div>

        {!result && (
          <Card className="overflow-hidden">
            <CardContent className="p-6">
              <Tabs value={tab} onValueChange={(v) => setTab(v as "scan" | "upload")}>
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="scan"><ScanFace className="w-4 h-4 mr-2" /> Live scan</TabsTrigger>
                  <TabsTrigger value="upload"><Upload className="w-4 h-4 mr-2" /> Upload photos</TabsTrigger>
                </TabsList>

                <TabsContent value="scan">
                  <div className="grid grid-cols-3 gap-3 mb-5">
                    {ANGLES.map((a, i) => {
                      const captured = !!angles[a.id]; const active = activeAngle === a.id
                      return (
                        <button key={a.id} onClick={() => setActiveAngle(a.id)}
                          className={`relative rounded-xl border-2 p-3 text-left transition ${
                            captured ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-950/30" :
                            active ? "border-primary ring-2 ring-primary/30 bg-primary/5" : "border-border"
                          }`}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Step {i + 1}</div>
                            {captured ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : active ? <div className="w-2 h-2 rounded-full bg-primary animate-pulse" /> : null}
                          </div>
                          <div className="font-semibold text-sm flex items-center gap-1"><span>{a.emoji}</span> {a.label}</div>
                          <div className="text-xs text-muted-foreground">{a.hint}</div>
                          {captured && angles[a.id] && (
                            <img src={angles[a.id]!} alt="" className="absolute -bottom-2 -right-2 w-12 h-12 rounded-lg object-cover border-2 border-white shadow" />
                          )}
                        </button>
                      )
                    })}
                  </div>

                  <div className="relative rounded-2xl bg-black overflow-hidden mb-4 aspect-[4/3] mx-auto max-w-2xl">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" style={{ transform: "scaleX(-1)" }} />
                    <canvas ref={overlayRef} className="absolute inset-0 w-full h-full pointer-events-none" />
                    <canvas ref={captureRef} className="hidden" />
                    <canvas ref={analyzerRef} className="hidden" />

                    {stream && (
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <div className={`px-3 py-1.5 rounded-full text-xs font-medium backdrop-blur ${
                          live.centered ? "bg-emerald-500/90 text-white" :
                          live.facePresent ? "bg-amber-500/90 text-white" :
                          "bg-black/60 text-white"
                        }`}>
                          {live.centered ? "✓ Hold steady… capturing" : live.facePresent ? "Center your face" : "Looking for your face…"}
                        </div>
                        <div className="flex gap-1.5">
                          {live.spots.length > 0 && (
                            <div className="px-2 py-1 rounded-full text-[10px] font-medium bg-black/60 text-white backdrop-blur">
                              {live.spots.length} spot{live.spots.length !== 1 ? "s" : ""}
                            </div>
                          )}
                          <div className="px-2 py-1 rounded-full text-[10px] font-medium bg-black/60 text-white backdrop-blur">
                            {Math.round(live.brightness * 100)}% light
                          </div>
                        </div>
                      </div>
                    )}

                    {stream && live.centered && !angles[activeAngle] && stableMs > 0 && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
                        <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 transition-all" style={{ width: `${Math.min(100, (stableMs / 1400) * 100)}%` }} />
                      </div>
                    )}

                    {!stream && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
                        <ScanFace className="w-16 h-16 text-blue-400 mb-3" />
                        <Button size="lg" onClick={startCamera}><Camera className="w-4 h-4 mr-2" /> Enable camera</Button>
                        <p className="text-xs text-slate-400 mt-3">Frames are processed locally — your video never leaves your device until you press Analyze.</p>
                      </div>
                    )}
                  </div>

                  {stream && (
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <label className="flex items-center gap-2 text-sm cursor-pointer">
                        <input type="checkbox" checked={autoCapture} onChange={(e) => setAutoCapture(e.target.checked)} className="w-4 h-4" />
                        Auto-capture when steady
                      </label>
                      <Button onClick={captureCurrent} variant="outline" size="sm">
                        <Camera className="w-4 h-4 mr-2" /> Capture {ANGLES.find(x => x.id === activeAngle)?.label}
                      </Button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground justify-center pt-2">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Acne</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500" /> Shine</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-500" /> Dark spots</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 rounded border border-indigo-500 border-dashed" /> Eye ROI</span>
                  </div>
                </TabsContent>

                <TabsContent value="upload">
                  <div className="grid md:grid-cols-3 gap-4">
                    {ANGLES.map((a) => (
                      <label key={a.id} className="cursor-pointer">
                        <div className="rounded-xl border-2 border-dashed border-border hover:border-primary aspect-square overflow-hidden flex items-center justify-center relative">
                          {angles[a.id] ? (
                            <img src={angles[a.id]!} alt={a.label} className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-center p-4 text-muted-foreground">
                              <ImageIcon className="w-8 h-8 mx-auto mb-2" />
                              <div className="font-medium text-sm">{a.label}</div>
                              <div className="text-xs">{a.hint}</div>
                            </div>
                          )}
                        </div>
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onUpload(a.id, e.target.files[0])} />
                      </label>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>

              <div className="mt-6 flex flex-wrap items-center gap-3 justify-between">
                <div className="text-sm text-muted-foreground">{filledCount}/3 angles captured · more = higher confidence</div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={reset}><RefreshCw className="w-4 h-4 mr-2" /> Reset</Button>
                  <Button onClick={analyze} disabled={analyzing || filledCount === 0} size="lg">
                    {analyzing ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing…</> :
                      <><Sparkles className="w-4 h-4 mr-2" /> Analyze {filledCount > 1 ? `${filledCount} angles` : "photo"}</>}
                  </Button>
                </div>
              </div>
              {error && <div className="mt-4 text-sm text-red-500">{error}</div>}
            </CardContent>
          </Card>
        )}

        {result && <AnalysisDisplay result={result} onReset={reset} />}
      </div>
    </section>
  )
}

function AnalysisDisplay({ result, onReset }: { result: AnalysisResult; onReset: () => void }) {
  const concernEntries = Object.entries(result.concerns)
  const topConcerns = concernEntries.filter(([k]) => k !== "hydration" && k !== "evenness").sort((a, b) => b[1] - a[1]).slice(0, 3)
  const positives = concernEntries.filter(([k, v]) => (k === "hydration" || k === "evenness") && v >= 60)

  const share = async () => {
    const text = `My SkinInsight Pro scan: ${result.skinType.label} skin · overall ${Math.round(result.overallScore)}/100${result.skinAge ? ` · skin-age ~${result.skinAge.estimate}` : ""}.`
    if (navigator.share) { try { await navigator.share({ title: "SkinInsight Pro", text }) } catch {} }
    else { await navigator.clipboard.writeText(text); alert("Summary copied to clipboard") }
  }
  const downloadJson = () => {
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob); const a = document.createElement("a")
    a.href = url; a.download = `skin-scan-${new Date().toISOString().slice(0, 10)}.json`; a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div id="analysis-result" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary"><TrendingUp className="w-3 h-3 mr-1" /> {result.anglesAnalyzed}-angle ensemble</Badge>
          <Badge variant="outline">Agreement {Math.round((result.agreement || 0) * 100)}%</Badge>
          {result.version && <Badge variant="outline">v{result.version}</Badge>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={share}><Share2 className="w-4 h-4 mr-1" /> Share</Button>
          <Button variant="outline" size="sm" onClick={downloadJson}><Download className="w-4 h-4 mr-1" /> Export</Button>
          <Button variant="outline" size="sm" onClick={onReset}><RefreshCw className="w-4 h-4 mr-1" /> New scan</Button>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-500/10 to-emerald-500/10 border-blue-200 dark:border-blue-900">
          <CardContent className="p-5 text-center">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Overall</div>
            <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-emerald-500 bg-clip-text text-transparent">{Math.round(result.overallScore)}</div>
            <div className="text-xs text-muted-foreground mt-1">/ 100</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5 text-center">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Skin type</div>
            <div className="text-2xl font-bold">{result.skinType.label}</div>
            <div className="text-xs text-muted-foreground mt-1">{Math.round(result.skinType.confidence * 100)}% confidence</div>
          </CardContent>
        </Card>
        {result.skinAge && (
          <Card>
            <CardContent className="p-5 text-center">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Skin age</div>
              <div className="text-2xl font-bold">~{result.skinAge.estimate}</div>
              <div className="text-xs text-muted-foreground mt-1 capitalize">{result.skinAge.band}</div>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="p-5 text-center">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Spots detected</div>
            <div className="text-2xl font-bold">{result.lesionCount}</div>
            <div className="text-xs text-muted-foreground mt-1">across {result.anglesAnalyzed} view{result.anglesAnalyzed > 1 ? "s" : ""}</div>
          </CardContent>
        </Card>
      </div>

      {result.severityAlerts && result.severityAlerts.length > 0 && (
        <div className="space-y-2">
          {result.severityAlerts.map((a, i) => (
            <div key={i} className={`flex items-start gap-3 p-3 rounded-lg border ${severityText(a.level)}`}>
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="font-medium capitalize text-sm">{a.concern} · {a.level} priority</div>
                <div className="text-sm">{a.message}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-4">
        {result.heatmap && (
          <Card className="md:col-span-2">
            <CardContent className="p-4">
              <div className="text-sm font-medium mb-2 flex items-center gap-2"><Activity className="w-4 h-4" /> Concern heatmap (front view)</div>
              <img src={result.heatmap} alt="heatmap" className="w-full rounded-lg" />
              {result.heatmapLegend && (
                <div className="flex flex-wrap gap-3 text-xs mt-3">
                  {Object.entries(result.heatmapLegend).map(([k, v]) => (
                    <div key={k} className="flex items-center gap-1"><div className="w-3 h-3 rounded" style={{ background: k }} /> {v}</div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="p-5">
            <div className="text-sm font-medium mb-3">Top focus areas</div>
            <ol className="space-y-3">
              {topConcerns.map(([k, v], i) => {
                const meta = CONCERN_META[k] || { icon: Activity, label: k, color: "#888" }
                const Icon = meta.icon
                return (
                  <li key={k} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-white" style={{ background: meta.color }}><Icon className="w-4 h-4" /></div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold capitalize">{i + 1}. {meta.label}</div>
                      <div className="text-xs text-muted-foreground">Score {Math.round(v)}/100</div>
                    </div>
                  </li>
                )
              })}
            </ol>
            {positives.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <div className="text-xs font-medium text-emerald-600 mb-1">✓ Strengths</div>
                {positives.map(([k, v]) => (<div key={k} className="text-xs text-muted-foreground capitalize">{k} · {Math.round(v)}/100</div>))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {result.regions && Object.keys(result.regions).length > 0 && (
        <Card>
          <CardContent className="p-5">
            <div className="text-sm font-medium mb-4 flex items-center gap-2"><MapPin className="w-4 h-4" /> Regional breakdown</div>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
              {Object.entries(result.regions).map(([rk, rv]) => {
                const max = Math.max(rv.oiliness, rv.redness, rv.spots)
                return (
                  <div key={rk} className="rounded-lg border p-3">
                    <div className="font-semibold text-sm mb-2">{REGION_LABELS[rk] || rk}</div>
                    <div className="space-y-1.5 text-xs">
                      <RegionBar label="Oil" value={rv.oiliness} color="bg-yellow-500" />
                      <RegionBar label="Redness" value={rv.redness} color="bg-orange-500" />
                      <RegionBar label="Spots" value={rv.spots} color="bg-purple-500" />
                    </div>
                    {max < 25 && <Badge variant="outline" className="mt-2 text-[10px]">Healthy</Badge>}
                    {max >= 50 && <Badge className="mt-2 bg-orange-500 text-white text-[10px]">Needs care</Badge>}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-6">
          <div className="text-sm font-medium mb-4">All concerns (averaged across angles)</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {concernEntries.map(([k, v]) => {
              const meta = CONCERN_META[k] || { icon: Activity, label: k, color: "#888" }
              const Icon = meta.icon
              return (
                <div key={k} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm font-medium"><Icon className="w-4 h-4" style={{ color: meta.color }} /> {meta.label}</div>
                    <span className="text-sm font-semibold">{Math.round(v)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full transition-all ${severityClass(v, meta.positive)}`} style={{ width: `${v}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {result.ingredientPriority && result.ingredientPriority.length > 0 && (
        <Card className="bg-gradient-to-br from-emerald-50/50 to-blue-50/50 dark:from-emerald-950/20 dark:to-blue-950/20">
          <CardContent className="p-6">
            <div className="text-sm font-medium mb-1 flex items-center gap-2"><Pill className="w-4 h-4" /> Ingredient priority</div>
            <div className="text-xs text-muted-foreground mb-4">Look for these in your products, ranked for your concerns.</div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {result.ingredientPriority.map((ip, i) => (
                <div key={i} className="rounded-lg border p-3 bg-background">
                  <div className="flex items-center justify-between mb-1">
                    <div className="font-semibold text-sm">{ip.ingredient}</div>
                    <Badge variant="outline" className="text-[10px]">#{i + 1}</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {ip.helps.map((h, j) => (<Badge key={j} variant="secondary" className="text-[10px] capitalize">{h}</Badge>))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {result.recommendations && result.recommendations.length > 0 && (
        <Card>
          <CardContent className="p-6">
            <div className="text-sm font-medium mb-4">Top recommendations</div>
            <div className="grid md:grid-cols-2 gap-4">
              {result.recommendations.slice(0, 4).map((r, i) => (
                <div key={i} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold capitalize">{r.concern}</div>
                    <Badge variant="secondary">{r.level}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{r.tip}</p>
                  {r.ingredients && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.ingredients.map((ing, j) => (<Badge key={j} variant="outline" className="text-xs">{ing}</Badge>))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {result.routine && (
        <div className="grid md:grid-cols-3 gap-4">
          {Object.entries(result.routine).map(([when, steps]) => (
            <Card key={when}>
              <CardContent className="p-5">
                <div className="font-semibold capitalize mb-3 flex items-center gap-2">
                  {when === "morning" ? <Sun className="w-4 h-4 text-amber-500" /> :
                   when === "evening" ? <Layers className="w-4 h-4 text-indigo-500" /> :
                   <Sparkles className="w-4 h-4 text-purple-500" />} {when}
                </div>
                <ol className="space-y-2 text-sm">
                  {steps.map((s, i) => (<li key={i} className="flex gap-2"><span className="text-muted-foreground flex-shrink-0">{i + 1}.</span> {s}</li>))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {result.diet && (
          <Card><CardContent className="p-5">
            <div className="font-semibold mb-3">Diet tips</div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">{result.diet.map((d, i) => <li key={i}>{d}</li>)}</ul>
          </CardContent></Card>
        )}
        {result.lifestyle && (
          <Card><CardContent className="p-5">
            <div className="font-semibold mb-3">Lifestyle tips</div>
            <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">{result.lifestyle.map((d, i) => <li key={i}>{d}</li>)}</ul>
          </CardContent></Card>
        )}
      </div>

      <p className="text-xs text-center text-muted-foreground italic">
        SkinInsight Pro is not a medical device and does not diagnose disease. For persistent or severe issues, consult a dermatologist.
      </p>
    </div>
  )
}

function RegionBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-[10px] text-muted-foreground mb-0.5"><span>{label}</span><span>{Math.round(value)}</span></div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden"><div className={`h-full ${color}`} style={{ width: `${Math.min(100, value)}%` }} /></div>
    </div>
  )
}
