"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ShoppingBag, ExternalLink, Sparkles, Star, Filter, Truck, Heart, Droplets, Sun, FlaskConical, Snowflake } from "lucide-react"

interface Product {
  name: string
  brand: string
  price: string
  tier: string
  concerns: string[]
  key_ingredients: string[]
  url: string
  image?: string
  category?: string
  rating?: number
  reviews?: number
}

const TIERS = [
  { id: "", label: "All" },
  { id: "drugstore", label: "Drugstore" },
  { id: "affordable", label: "Affordable" },
  { id: "premium", label: "Premium" },
]

const PRETTY: Record<string, string> = {
  dark_circles: "dark circles",
  blackheads: "blackheads",
}

const CATEGORY_META: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  cleanser: { icon: Droplets, color: "text-sky-600", bg: "from-sky-100 to-blue-100 dark:from-sky-900/40 dark:to-blue-900/40", label: "Cleanser" },
  serum: { icon: FlaskConical, color: "text-purple-600", bg: "from-purple-100 to-fuchsia-100 dark:from-purple-900/40 dark:to-fuchsia-900/40", label: "Serum" },
  moisturizer: { icon: Snowflake, color: "text-emerald-600", bg: "from-emerald-100 to-teal-100 dark:from-emerald-900/40 dark:to-teal-900/40", label: "Moisturizer" },
  sunscreen: { icon: Sun, color: "text-amber-600", bg: "from-amber-100 to-orange-100 dark:from-amber-900/40 dark:to-orange-900/40", label: "Sunscreen" },
  treatment: { icon: Sparkles, color: "text-rose-600", bg: "from-rose-100 to-pink-100 dark:from-rose-900/40 dark:to-pink-900/40", label: "Treatment" },
}

function pretty(c: string) {
  return PRETTY[c] || c
}

function StarRow({ rating = 0 }: { rating?: number }) {
  const r = Math.max(0, Math.min(5, rating))
  return (
    <div className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} className={`w-3 h-3 ${i <= Math.round(r) ? "fill-amber-400 text-amber-400" : "fill-muted text-muted-foreground/40"}`} />
      ))}
    </div>
  )
}

export function ProductRecommendations() {
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [tier, setTier] = useState("")
  const [concerns, setConcerns] = useState<string[]>([])
  const [activeConcern, setActiveConcern] = useState<string>("")

  useEffect(() => {
    const pull = (a: any) => {
      if (!a?.concerns) return
      const top = Object.entries(a.concerns)
        .filter(([k]) => k !== "hydration" && k !== "evenness")
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 4)
        .map(([k]) => k)
      setConcerns(top)
    }
    try {
      const raw = localStorage.getItem("skinpro:lastAnalysis")
      if (raw) pull(JSON.parse(raw))
    } catch {}
    const h = (e: any) => pull(e.detail)
    window.addEventListener("skinpro:analysis", h as any)
    return () => window.removeEventListener("skinpro:analysis", h as any)
  }, [])

  const concernQuery = useMemo(() => {
    if (activeConcern) return activeConcern
    return concerns.join(",")
  }, [activeConcern, concerns])

  useEffect(() => {
    setLoading(true)
    const qs = new URLSearchParams()
    if (concernQuery) qs.set("concerns", concernQuery)
    if (tier) qs.set("tier", tier)
    fetch(`/api/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((j) => setItems(j.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [concernQuery, tier])

  const hasScan = concerns.length > 0

  return (
    <section id="products" className="py-20 bg-gradient-to-b from-muted/20 via-background to-background">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-3"><ShoppingBag className="w-3 h-3 mr-1" /> Real products</Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-2">Picked for your skin</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            {hasScan
              ? "Filtered by your top concerns. Tap a chip to focus on one, or change the price tier."
              : "Run a face scan and we'll match products to your real concerns. Browse below in the meantime."}
          </p>
        </div>

        {hasScan && (
          <div className="flex flex-wrap justify-center gap-2 mb-3">
            <button
              onClick={() => setActiveConcern("")}
              className={`text-xs px-3 py-1.5 rounded-full border transition ${
                activeConcern === "" ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted"
              }`}
            >
              All my concerns
            </button>
            {concerns.map((c) => (
              <button
                key={c}
                onClick={() => setActiveConcern(c)}
                className={`text-xs px-3 py-1.5 rounded-full border capitalize transition ${
                  activeConcern === c ? "bg-primary text-primary-foreground border-primary" : "bg-background hover:bg-muted"
                }`}
              >
                {pretty(c)}
              </button>
            ))}
          </div>
        )}

        <div className="flex justify-center items-center gap-2 mb-8 flex-wrap">
          <Filter className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground mr-1">Price:</span>
          {TIERS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTier(t.id)}
              className={`text-xs px-3 py-1.5 rounded-full border transition ${
                tier === t.id ? "bg-foreground text-background border-foreground" : "bg-background hover:bg-muted"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="rounded-xl border bg-card animate-pulse h-[420px]" />
            ))}
          </div>
        )}

        {!loading && items.length === 0 && (
          <Card className="border-dashed">
            <CardContent className="p-10 text-center text-muted-foreground">
              <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <div className="text-sm">No matches with this filter — try widening the tier or clearing the concern.</div>
            </CardContent>
          </Card>
        )}

        {!loading && items.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {items.map((p, i) => {
              const matchScore = activeConcern
                ? (p.concerns.includes(activeConcern) ? 1 : 0)
                : p.concerns.filter((c) => concerns.includes(c)).length
              const cat = CATEGORY_META[p.category || ""] || { icon: ShoppingBag, color: "text-slate-500", bg: "from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900", label: "Skincare" }
              const CatIcon = cat.icon
              const isBestMatch = matchScore >= 2
              return (
                <Card
                  key={`${p.name}-${i}`}
                  className="group relative overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 border-border/60 flex flex-col bg-card"
                >
                  {isBestMatch && (
                    <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-[10px] font-bold uppercase tracking-wider py-1 px-3 text-center shadow">
                      ★ Best match for your skin
                    </div>
                  )}
                  <div className={`relative aspect-square bg-gradient-to-br ${cat.bg} overflow-hidden ${isBestMatch ? "pt-6" : ""}`}>
                    {/* Stylized fallback always present */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <CatIcon className={`w-16 h-16 ${cat.color} opacity-25`} strokeWidth={1.5} />
                      <div className={`mt-2 text-[10px] font-bold uppercase tracking-wider ${cat.color} opacity-50`}>{cat.label}</div>
                    </div>
                    {p.image && (
                      <img
                        src={p.image}
                        alt={p.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 mix-blend-multiply dark:mix-blend-normal"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none" }}
                      />
                    )}
                    {/* Floating chips */}
                    <div className="absolute top-2 left-2 right-2 flex items-start justify-between gap-2">
                      <Badge className={`capitalize bg-background/95 text-foreground border-0 shadow-sm backdrop-blur text-[10px] ${isBestMatch ? "mt-6" : ""}`}>
                        {p.tier}
                      </Badge>
                      <button className={`w-8 h-8 rounded-full bg-background/90 backdrop-blur flex items-center justify-center text-muted-foreground hover:text-rose-500 transition shadow-sm ${isBestMatch ? "mt-6" : ""}`} aria-label="Save">
                        <Heart className="w-4 h-4" />
                      </button>
                    </div>
                    {/* Quick view CTA on hover */}
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="absolute bottom-0 left-0 right-0 bg-foreground text-background py-2 text-xs font-semibold text-center translate-y-full group-hover:translate-y-0 transition-transform duration-300 flex items-center justify-center gap-1.5">
                      <ExternalLink className="w-3 h-3" /> Quick view
                    </a>
                  </div>

                  <CardContent className="p-4 flex flex-col flex-1">
                    {/* Brand & category */}
                    <div className="flex items-center justify-between mb-1">
                      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{p.brand}</div>
                      <div className={`text-[10px] flex items-center gap-1 ${cat.color}`}>
                        <CatIcon className="w-3 h-3" /> {cat.label}
                      </div>
                    </div>
                    <h3 className="font-semibold text-sm leading-snug mb-2 line-clamp-2 min-h-[2.5rem] group-hover:text-primary transition-colors">
                      {p.name}
                    </h3>
                    {/* Rating row */}
                    <div className="flex items-center gap-2 mb-2">
                      <StarRow rating={p.rating || 0} />
                      <span className="text-[11px] font-semibold text-foreground">{p.rating?.toFixed(1) || "—"}</span>
                      {p.reviews && <span className="text-[10px] text-muted-foreground">({p.reviews >= 1000 ? `${(p.reviews/1000).toFixed(1)}k` : p.reviews})</span>}
                    </div>
                    {/* Concern chips */}
                    <div className="flex flex-wrap gap-1 mb-3">
                      {p.concerns.slice(0, 3).map((c, j) => (
                        <Badge
                          key={j}
                          variant="outline"
                          className={`text-[10px] capitalize px-1.5 py-0 ${
                            concerns.includes(c) ? "border-emerald-400 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30" : ""
                          }`}
                        >
                          {pretty(c)}
                        </Badge>
                      ))}
                    </div>
                    {/* Footer: price + CTA */}
                    <div className="mt-auto pt-3 border-t border-border/60">
                      <div className="flex items-end justify-between mb-2">
                        <div>
                          <div className="text-[10px] text-muted-foreground">Price</div>
                          <div className="text-xl font-bold tracking-tight">{p.price}</div>
                        </div>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mb-1">
                          <Truck className="w-3 h-3" /> Free delivery
                        </div>
                      </div>
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className="block">
                        <Button size="sm" className="w-full gap-1.5 h-9 text-xs font-semibold">
                          <ShoppingBag className="w-3.5 h-3.5" /> Shop now
                        </Button>
                      </a>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {!hasScan && (
          <div className="text-center mt-8">
            <a href="#prediction">
              <Button variant="outline" size="sm">Run a face scan for tailored picks</Button>
            </a>
          </div>
        )}
      </div>
    </section>
  )
}
