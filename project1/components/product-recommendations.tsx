"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ShoppingBag, ExternalLink, Sparkles, Star, Filter } from "lucide-react"

interface Product {
  name: string
  brand: string
  price: string
  tier: string
  concerns: string[]
  key_ingredients: string[]
  url: string
  image?: string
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

function pretty(c: string) {
  return PRETTY[c] || c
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
              return (
                <Card
                  key={`${p.name}-${i}`}
                  className="group overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 border-border/60 flex flex-col"
                >
                  <div className="relative aspect-square bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 overflow-hidden">
                    {p.image ? (
                      <img
                        src={p.image}
                        alt={p.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none" }}
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                        <ShoppingBag className="w-10 h-10 opacity-40" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 right-3 flex items-start justify-between">
                      <Badge className="capitalize bg-background/95 text-foreground border-0 shadow-sm backdrop-blur">
                        {p.tier}
                      </Badge>
                      {matchScore >= 2 && (
                        <Badge className="bg-emerald-500 text-white border-0 shadow-sm">
                          <Star className="w-3 h-3 mr-0.5 fill-current" /> Match
                        </Badge>
                      )}
                    </div>
                  </div>

                  <CardContent className="p-5 flex flex-col flex-1">
                    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">
                      {p.brand}
                    </div>
                    <h3 className="font-semibold text-base leading-snug mb-2 line-clamp-2 min-h-[2.5rem]">
                      {p.name}
                    </h3>

                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {p.concerns.slice(0, 3).map((c, j) => (
                        <Badge
                          key={j}
                          variant="outline"
                          className={`text-[10px] capitalize ${
                            concerns.includes(c) ? "border-emerald-400 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30" : ""
                          }`}
                        >
                          {pretty(c)}
                        </Badge>
                      ))}
                    </div>

                    <div className="flex items-center justify-between mt-auto pt-3 border-t border-border/60">
                      <div className="text-lg font-bold">{p.price}</div>
                      <a href={p.url} target="_blank" rel="noopener noreferrer">
                        <Button size="sm" className="gap-1.5">
                          Buy <ExternalLink className="w-3.5 h-3.5" />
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
