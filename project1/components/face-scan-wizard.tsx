"use client"

import { useEffect, useRef, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Camera,
  Upload,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  Activity,
  Sun,
  Droplets,
  Flame,
  Wind,
  Eye,
  Heart,
  Layers,
  Zap,
  ShieldCheck,
  TrendingUp,
  Image as ImageIcon,
} from "lucide-react"

const ANGLES = [
  { id: "front", label: "Front", hint: "Look straight at camera" },
  { id: "left", label: "Left side", hint: "Turn head 30° to the right (camera sees left cheek)" },
  { id: "right", label: "Right side", hint: "Turn head 30° to the left (camera sees right cheek)" },
] as const

type AngleId = typeof ANGLES[number]["id"]

interface AnalysisResult {
  anglesAnalyzed: number
  agreement: number
  skinType: { label: string; confidence: number; scores: Record<string, number>; agreement?: number }
  concerns: Record<string, number>
  lesionCount: number
  overallScore: number
  heatmap?: string
  heatmapLegend?: Record<string, string>
  recommendations?: Array<{ concern: string; severity: number; level: string; tip: string; ingredients?: string[] }>
  routine?: Record<string, string[]>
  diet?: string[]
  lifestyle?: string[]
  perAngle?: Array<{ label: string; confidence: number; overall: number }>
  version?: string
}

const CONCERN_META: Record<string, { icon: any; label: string; positive?: boolean }> = {
  acne: { icon: Activity, label: "Acne" },
  pigmentation: { icon: Sun, label: "Pigmentation" },
  redness: { icon: Flame, label: "Redness" },
  oiliness: { icon: Droplets, label: "Oiliness" },
  dryness: { icon: Wind, label: "Dryness" },
  pores: { icon: Eye, label: "Pores" },
  wrinkles: { icon: Layers, label: "Wrinkles" },
  dullness: { icon: Zap, label: "Dullness" },
  hydration: { icon: Heart, label: "Hydration", positive: true },
  evenness: { icon: ShieldCheck, label: "Tone Evenness", positive: true },
}

function severityClass(score: number, positive = false) {
  const v = positive ? 100 - score : score
  if (v >= 70) return "bg-red-500"
  if (v >= 50) return "bg-orange-500"
  if (v >= 30) return "bg-yellow-500"
  return "bg-emerald-500"
}

function pushHistoryEntry(result: AnalysisResult) {
  if (typeof window === "undefined") return
  try {
    const key = "skinpro:history"
    const raw = localStorage.getItem(key)
    const arr: any[] = raw ? JSON.parse(raw) : []
    arr.push({
      ts: Date.now(),
      date: new Date().toISOString().slice(0, 10),
      overall: result.overallScore,
      skinType: result.skinType.label,
      concerns: result.concerns,
    })
    localStorage.setItem(key, JSON.stringify(arr.slice(-180)))
    window.dispatchEvent(new Event("skinpro:history-updated"))
    window.dispatchEvent(new CustomEvent("skinpro:analysis", { detail: result }))
  } catch {}
}

export function FaceScanWizard() {
  const [tab, setTab] = useState<"scan" | "upload">("scan")
  const [angles, setAngles] = useState<Record<AngleId, string | null>>({ front: null, left: null, right: null })
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [activeAngle, setActiveAngle] = useState<AngleId>("front")
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    return () => stream?.getTracks().forEach((t) => t.stop())
  }, [stream])

  const startCamera = async () => {
    setError(null)
    try {
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
      })
      setStream(s)
      if (videoRef.current) videoRef.current.srcObject = s
    } catch {
      setError("Camera unavailable. Please use Upload tab instead.")
    }
  }

  const capture = () => {
    if (!videoRef.current || !canvasRef.current) return
    const v = videoRef.current
    const c = canvasRef.current
    c.width = v.videoWidth
    c.height = v.videoHeight
    const ctx = c.getContext("2d")
    if (!ctx) return
    ctx.drawImage(v, 0, 0, c.width, c.height)
    const dataUrl = c.toDataURL("image/jpeg", 0.92)
    setAngles((a) => ({ ...a, [activeAngle]: dataUrl }))
    const idx = ANGLES.findIndex((x) => x.id === activeAngle)
    if (idx < ANGLES.length - 1) setActiveAngle(ANGLES[idx + 1].id)
  }

  const onUpload = (angle: AngleId, file: File) => {
    const reader = new FileReader()
    reader.onload = () => setAngles((a) => ({ ...a, [angle]: String(reader.result) }))
    reader.readAsDataURL(file)
  }

  const reset = () => {
    setAngles({ front: null, left: null, right: null })
    setResult(null)
    setError(null)
    setActiveAngle("front")
  }

  const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => {
    const r = await fetch(dataUrl)
    return r.blob()
  }

  const analyze = async () => {
    const filled = Object.entries(angles).filter(([, v]) => !!v)
    if (filled.length === 0) {
      setError("Please capture or upload at least one photo.")
      return
    }
    setAnalyzing(true)
    setError(null)
    try {
      const fd = new FormData()
      for (const [id, dataUrl] of filled) {
        const blob = await dataUrlToBlob(dataUrl as string)
        fd.append(id, blob, `${id}.jpg`)
      }
      const res = await fetch("/api/analyze-multi", { method: "POST", body: fd })
      const json = await res.json()
      if (!json.success) throw new Error(json.error || "Analysis failed")
      setResult(json.analysis)
      pushHistoryEntry(json.analysis)
    } catch (e: any) {
      setError(e.message || "Something went wrong.")
    } finally {
      setAnalyzing(false)
    }
  }

  const filledCount = Object.values(angles).filter(Boolean).length

  return (
    <section id="prediction" className="py-20 bg-gradient-to-b from-background via-muted/30 to-background">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="text-center mb-10">
          <Badge variant="secondary" className="mb-4">
            <Sparkles className="w-3 h-3 mr-1" /> SkinInsight Pro v7 · Multi-angle Scan
          </Badge>
          <h2 className="text-4xl md:text-5xl font-bold mb-3">Full-Face Skin Analysis</h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Capture three angles for the most accurate read. We average across views to maximize reliability.
          </p>
        </div>

        {!result && (
          <Card className="overflow-hidden">
            <CardContent className="p-6">
              <Tabs value={tab} onValueChange={(v) => setTab(v as "scan" | "upload")}>
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="scan"><Camera className="w-4 h-4 mr-2" /> Live scan</TabsTrigger>
                  <TabsTrigger value="upload"><Upload className="w-4 h-4 mr-2" /> Upload photos</TabsTrigger>
                </TabsList>

                <TabsContent value="scan">
                  <div className="grid md:grid-cols-3 gap-4 mb-6">
                    {ANGLES.map((a) => (
                      <button
                        key={a.id}
                        onClick={() => setActiveAngle(a.id)}
                        className={`relative rounded-xl border-2 transition aspect-square overflow-hidden ${
                          activeAngle === a.id ? "border-primary ring-2 ring-primary/30" : "border-border"
                        }`}
                      >
                        {angles[a.id] ? (
                          <img src={angles[a.id]!} alt={a.label} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground p-4">
                            <Camera className="w-8 h-8 mb-2" />
                            <span className="text-sm font-medium">{a.label}</span>
                            <span className="text-xs text-center mt-1">{a.hint}</span>
                          </div>
                        )}
                        {angles[a.id] && (
                          <div className="absolute top-2 right-2 bg-emerald-500 rounded-full p-1">
                            <CheckCircle2 className="w-4 h-4 text-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-xl bg-black/90 aspect-video relative overflow-hidden mb-4 flex items-center justify-center">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
                    {!stream && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Button size="lg" onClick={startCamera}><Camera className="w-4 h-4 mr-2" /> Enable camera</Button>
                      </div>
                    )}
                    {stream && (
                      <div className="absolute bottom-4 inset-x-0 flex justify-center">
                        <Button size="lg" onClick={capture} className="rounded-full">
                          <Camera className="w-4 h-4 mr-2" /> Capture {ANGLES.find((x) => x.id === activeAngle)?.label}
                        </Button>
                      </div>
                    )}
                    <canvas ref={canvasRef} className="hidden" />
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
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => e.target.files?.[0] && onUpload(a.id, e.target.files[0])}
                        />
                      </label>
                    ))}
                  </div>
                </TabsContent>
              </Tabs>

              <div className="mt-6 flex flex-wrap items-center gap-3 justify-between">
                <div className="text-sm text-muted-foreground">
                  {filledCount}/3 angles ready · more angles = higher confidence
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={reset}><RefreshCw className="w-4 h-4 mr-2" /> Reset</Button>
                  <Button onClick={analyze} disabled={analyzing || filledCount === 0} size="lg">
                    {analyzing ? (
                      <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing…</>
                    ) : (
                      <><Sparkles className="w-4 h-4 mr-2" /> Analyze {filledCount > 1 ? `${filledCount} angles` : "photo"}</>
                    )}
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
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Badge variant="secondary"><TrendingUp className="w-3 h-3 mr-1" /> {result.anglesAnalyzed}-angle ensemble</Badge>
          <Badge variant="outline">Agreement {Math.round((result.agreement || 0) * 100)}%</Badge>
          <Badge variant="outline">v{result.version}</Badge>
        </div>
        <Button variant="outline" onClick={onReset}><RefreshCw className="w-4 h-4 mr-2" /> New scan</Button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <Card className="md:col-span-1">
          <CardContent className="p-6 flex flex-col items-center text-center">
            <div className="text-sm text-muted-foreground mb-2">Overall score</div>
            <div className="relative w-40 h-40 mb-3">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle cx="50" cy="50" r="44" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted" />
                <circle
                  cx="50" cy="50" r="44" fill="none" strokeWidth="8" strokeLinecap="round"
                  stroke="url(#g1)"
                  strokeDasharray={`${(result.overallScore / 100) * 276} 276`}
                />
                <defs>
                  <linearGradient id="g1" x1="0" x2="1">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-4xl font-bold">{Math.round(result.overallScore)}</span>
              </div>
            </div>
            <div className="text-lg font-semibold">{result.skinType.label} skin</div>
            <div className="text-xs text-muted-foreground">
              confidence {Math.round(result.skinType.confidence * 100)}%
            </div>
            <div className="text-xs text-muted-foreground mt-1">{result.lesionCount} spots detected</div>
          </CardContent>
        </Card>

        {result.heatmap && (
          <Card className="md:col-span-2">
            <CardContent className="p-4">
              <div className="text-sm font-medium mb-2">Concern heatmap</div>
              <img src={result.heatmap} alt="heatmap" className="w-full rounded-lg" />
              {result.heatmapLegend && (
                <div className="flex flex-wrap gap-3 text-xs mt-3">
                  {Object.entries(result.heatmapLegend).map(([k, v]) => (
                    <div key={k} className="flex items-center gap-1">
                      <div className="w-3 h-3 rounded" style={{ background: k }} /> {v}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="text-sm font-medium mb-4">All concerns (averaged across angles)</div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {concernEntries.map(([k, v]) => {
              const meta = CONCERN_META[k] || { icon: Activity, label: k }
              const Icon = meta.icon
              return (
                <div key={k} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Icon className="w-4 h-4" /> {meta.label}
                    </div>
                    <span className="text-sm font-semibold">{Math.round(v)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className={`h-full transition-all ${severityClass(v, meta.positive)}`}
                      style={{ width: `${meta.positive ? v : v}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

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
                      {r.ingredients.map((ing, j) => (
                        <Badge key={j} variant="outline" className="text-xs">{ing}</Badge>
                      ))}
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
                <div className="font-semibold capitalize mb-3">{when}</div>
                <ol className="space-y-2 text-sm">
                  {steps.map((s, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-muted-foreground">{i + 1}.</span> {s}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {result.diet && (
          <Card>
            <CardContent className="p-5">
              <div className="font-semibold mb-3">Diet tips</div>
              <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
                {result.diet.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </CardContent>
          </Card>
        )}
        {result.lifestyle && (
          <Card>
            <CardContent className="p-5">
              <div className="font-semibold mb-3">Lifestyle tips</div>
              <ul className="space-y-1.5 text-sm text-muted-foreground list-disc pl-5">
                {result.lifestyle.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>

      <p className="text-xs text-center text-muted-foreground italic">
        SkinInsight Pro is not a medical device and does not diagnose disease. For persistent or severe skin issues, consult a dermatologist.
      </p>
    </div>
  )
}
