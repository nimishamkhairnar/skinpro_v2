"use client"

import { useEffect, useState } from "react"
import { Home, ScanFace, Sparkles, ShoppingBag, Calendar } from "lucide-react"

const TABS = [
  { id: "home", label: "Home", icon: Home, target: "#home" },
  { id: "tracker", label: "Routine", icon: Sparkles, target: "#tracker" },
  { id: "scan", label: "Scan", icon: ScanFace, target: "#prediction", primary: true },
  { id: "products", label: "Shop", icon: ShoppingBag, target: "#products" },
  { id: "calendar", label: "Progress", icon: Calendar, target: "#calendar" },
]

export function MobileBottomNav() {
  const [active, setActive] = useState("home")

  useEffect(() => {
    const onScroll = () => {
      const ids = ["home", "tracker", "prediction", "products", "calendar"]
      let found = "home"
      for (const id of ids) {
        const el = document.getElementById(id)
        if (!el) continue
        const r = el.getBoundingClientRect()
        if (r.top <= 120 && r.bottom > 120) {
          found =
            id === "prediction" ? "scan" :
            id === "tracker" ? "tracker" :
            id === "products" ? "products" :
            id === "calendar" ? "calendar" : "home"
        }
      }
      setActive(found)
    }
    window.addEventListener("scroll", onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const go = (target: string, id: string) => {
    if (id === "scan") {
      const el = document.getElementById("prediction")
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" })
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent("skinpro:startScan"))
      }, 500)
      return
    }
    const el = document.querySelector(target) as HTMLElement | null
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" })
    else if (target.startsWith("#")) window.location.hash = target
  }

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-card/95 backdrop-blur-xl border-t border-border/60 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.4)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="grid grid-cols-5 items-end h-[68px] px-1">
        {TABS.map((t) => {
          const Icon = t.icon
          const isActive = active === t.id
          if (t.primary) {
            return (
              <button
                key={t.id}
                onClick={() => go(t.target, t.id)}
                aria-label={t.label}
                className="relative flex flex-col items-center justify-end h-full -mt-7 active:scale-90 transition-transform touch-manipulation"
              >
                {/* Halo glow under FAB */}
                <span className="absolute -top-2 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 opacity-40 blur-xl pointer-events-none" />
                <div className={`relative w-16 h-16 rounded-[22px] bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 flex items-center justify-center shadow-[0_10px_30px_-5px_rgba(168,85,247,0.6)] ring-[5px] ring-background transition-all ${isActive ? "scale-105" : ""}`}>
                  <Icon className="w-7 h-7 text-white drop-shadow" strokeWidth={2.5} />
                  {isActive && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white shadow" />
                  )}
                </div>
                <span className="relative text-[10px] font-extrabold mt-1 text-foreground tracking-wide">{t.label}</span>
              </button>
            )
          }
          return (
            <button
              key={t.id}
              onClick={() => go(t.target, t.id)}
              aria-label={t.label}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 h-full transition-all duration-200 active:scale-90 touch-manipulation ${
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-1 rounded-b-full bg-gradient-to-r from-primary to-fuchsia-500" />
              )}
              <div className={`flex items-center justify-center w-10 h-10 rounded-2xl transition-all ${
                isActive ? "bg-primary/10" : ""
              }`}>
                <Icon className={`transition-all ${isActive ? "w-[22px] h-[22px] scale-110" : "w-5 h-5"}`} strokeWidth={isActive ? 2.6 : 2} />
              </div>
              <span className={`text-[10px] transition-all ${isActive ? "font-extrabold" : "font-semibold"}`}>{t.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
