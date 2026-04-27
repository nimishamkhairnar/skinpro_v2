"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ShoppingBag, ExternalLink, Sparkles } from "lucide-react"

interface Product {
  name: string
  brand: string
  price: string
  tier: string
  concerns: string[]
  key_ingredients: string[]
  url: string
}

const TIERS = [
  { id: "", label: "All" },
  { id: "drugstore", label: "Drugstore" },
  { id: "affordable", label: "Affordable" },
  { id: "premium", label: "Premium" },
]

export function ProductRecommendations() {
  const [items, setItems] = useState<Product[]>([])
  const [loading, setLoading] = useState(false)
  const [tier, setTier] = useState("")
  const [concerns, setConcerns] = useState<string>("")

  useEffect(() => {
    // pull concern hints from last analysis
    try {
      const raw = localStorage.getItem("skinpro:lastAnalysis")
      if (raw) {
        const a = JSON.parse(raw)
        const top = Object.entries(a.concerns || {})
          .filter(([k]) => k !== "hydration" && k !== "evenness")
          .sort((a, b) => (b[1] as number) - (a[1] as number))
          .slice(0, 3)
          .map(([k]) => k)
        setConcerns(top.join(","))
      }
    } catch {}
    const h = (e: any) => {
      const a = e.detail
      if (!a?.concerns) return
      const top = Object.entries(a.concerns)
        .filter(([k]) => k !== "hydration" && k !== "evenness")
        .sort((a, b) => (b[1] as number) - (a[1] as number))
        .slice(0, 3)
        .map(([k]) => k)
      setConcerns(top.join(","))
    }
    window.addEventListener("skinpro:analysis", h as any)
    return () => window.removeEventListener("skinpro:analysis", h as any)
  }, [])

  useEffect(() => {
    setLoading(true)
    const qs = new URLSearchParams()
    if (concerns) qs.set("concerns", concerns)
    if (tier) qs.set("tier", tier)
    fetch(`/api/products?${qs.toString()}`)
      .then((r) => r.json())
      .then((j) => setItems(j.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [concerns, tier])

  return (
    <section id="products" className="py-16 bg-background">
      <div className="container mx-auto max-w-6xl px-4">
        <div className="text-center mb-8">
          <Badge variant="secondary" className="mb-3"><ShoppingBag className="w-3 h-3 mr-1" /> Curated picks</Badge>
          <h2 className="text-3xl md:text-4xl font-bold mb-2">Product recommendations</h2>
          <p className="text-muted-foreground">
            {concerns ? <>Tailored to your concerns: <span className="font-medium">{concerns.replace(/,/g, ", ")}</span></> : "Run a scan first for personalized picks."}
          </p>
        </div>

        <div className="flex justify-center gap-2 mb-6 flex-wrap">
          {TIERS.map((t) => (
            <Button key={t.id} variant={tier === t.id ? "default" : "outline"} size="sm" onClick={() => setTier(t.id)}>
              {t.label}
            </Button>
          ))}
        </div>

        {loading && <div className="text-center text-sm text-muted-foreground">Loading…</div>}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((p, i) => (
            <Card key={i} className="hover:shadow-lg transition">
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-2">
                  <Badge variant="outline" className="text-xs">{p.brand}</Badge>
                  <Badge variant="secondary" className="text-xs capitalize">{p.tier}</Badge>
                </div>
                <h3 className="font-semibold leading-tight mb-1">{p.name}</h3>
                <div className="text-lg font-bold text-primary mb-3">{p.price}</div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {p.key_ingredients.slice(0, 3).map((ing, j) => (
                    <Badge key={j} variant="outline" className="text-xs">{ing}</Badge>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1 mb-3">
                  {p.concerns.slice(0, 3).map((c, j) => (
                    <span key={j} className="text-xs text-muted-foreground capitalize">#{c}</span>
                  ))}
                </div>
                <a href={p.url} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline" size="sm" className="w-full">
                    <ExternalLink className="w-3 h-3 mr-1" /> View product
                  </Button>
                </a>
              </CardContent>
            </Card>
          ))}
        </div>

        {items.length === 0 && !loading && (
          <div className="text-center text-sm text-muted-foreground py-12">No products found for these filters.</div>
        )}

        <p className="text-xs text-center text-muted-foreground mt-6">
          We don't take affiliate cuts. Picks are popular, well-formulated examples — not medical advice.
        </p>
      </div>
    </section>
  )
}
