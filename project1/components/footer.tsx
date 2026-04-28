"use client"

import Link from "next/link"
import { Mail, MapPin, Heart, ArrowRight, Sparkles, ScanFace, Instagram, Twitter, Github, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Footer() {
  return (
    <footer id="contact" className="relative overflow-hidden">
      {/* ── Premium CTA banner ── */}
      <div className="relative">
        <div className="absolute inset-0 aurora-bg opacity-80" />
        <div className="absolute inset-0 mesh-dots opacity-30" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="relative max-w-4xl mx-auto rounded-[2rem] overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary via-fuchsia-600 to-amber-500" />
            <div className="absolute inset-0 mesh-dots opacity-20" />
            <div className="absolute -top-20 -right-20 w-72 h-72 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-white/10 rounded-full blur-3xl" />

            <div className="relative p-8 sm:p-12 lg:p-14 text-center text-white">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur border border-white/20 text-[11px] font-bold uppercase tracking-widest mb-5">
                <Sparkles className="w-3 h-3" /> Free forever to start
              </div>
              <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tighter leading-[0.95] mb-4">
                Ready to glow?
              </h2>
              <p className="text-base sm:text-lg text-white/90 max-w-xl mx-auto mb-8">
                Run your first scan in under 30 seconds. No signup, no card, no commitments.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  size="xl"
                  asChild
                  className="bg-white text-primary hover:bg-white/95 font-bold gap-2 shine-sweep px-8"
                >
                  <Link href="/#prediction">
                    <ScanFace className="w-5 h-5" /> Start free scan
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </Button>
                <Button
                  size="xl"
                  asChild
                  variant="outline"
                  className="border-2 border-white/40 bg-white/10 backdrop-blur text-white hover:bg-white/20 font-bold gap-2 px-7"
                >
                  <Link href="/pricing">See pricing</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main footer ── */}
      <div className="bg-card/50 backdrop-blur-xl border-t border-border/60 relative">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[40rem] h-[40rem] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-2 md:grid-cols-12 gap-8 lg:gap-10">
            {/* Brand */}
            <div className="col-span-2 md:col-span-5">
              <Link href="/" className="inline-flex items-center gap-2.5 mb-5 group">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 flex items-center justify-center shadow-glow-primary">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-extrabold tracking-tight">
                  SkinInsight <span className="gradient-text-aurora">AI</span>
                </span>
              </Link>
              <p className="text-muted-foreground max-w-md leading-relaxed text-sm sm:text-[15px] mb-6">
                <strong className="text-foreground/90">SkinInsight AI</strong> (also known as Skin Insight AI or Skin Score) is a free AI skin analysis web app. Scan your face, score 10 concerns, and get a routine that actually works for your skin.
              </p>

              {/* Social */}
              <div className="flex items-center gap-2.5">
                {[
                  { icon: Instagram, href: "#", label: "Instagram", color: "hover:text-pink-500 hover:bg-pink-500/10 hover:border-pink-500/30" },
                  { icon: Twitter, href: "#", label: "Twitter", color: "hover:text-sky-500 hover:bg-sky-500/10 hover:border-sky-500/30" },
                  { icon: Github, href: "https://github.com/kundu404", label: "GitHub", color: "hover:text-foreground hover:bg-foreground/10 hover:border-foreground/30" },
                  { icon: Mail, href: "mailto:business@regentatlas.in", label: "Email", color: "hover:text-emerald-500 hover:bg-emerald-500/10 hover:border-emerald-500/30" },
                ].map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target={s.href.startsWith("http") ? "_blank" : undefined}
                    rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    aria-label={s.label}
                    className={`w-10 h-10 rounded-xl bg-card border border-border/60 flex items-center justify-center text-muted-foreground transition-all active:scale-95 ${s.color}`}
                  >
                    <s.icon className="w-4 h-4" />
                  </a>
                ))}
              </div>
            </div>

            {/* Product */}
            <div className="md:col-span-2">
              <h3 className="font-bold text-foreground mb-4 text-xs uppercase tracking-widest">Product</h3>
              <ul className="space-y-3">
                {[
                  { href: "/#prediction", label: "Live Scan" },
                  { href: "/#tracker", label: "Routine" },
                  { href: "/#products", label: "Shop" },
                  { href: "/#calendar", label: "Progress" },
                ].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-muted-foreground hover:text-foreground transition-all text-sm hover:translate-x-0.5 inline-flex items-center gap-1 duration-200">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div className="md:col-span-2">
              <h3 className="font-bold text-foreground mb-4 text-xs uppercase tracking-widest">Company</h3>
              <ul className="space-y-3">
                {[
                  { href: "/how-it-works", label: "How it works" },
                  { href: "/blog", label: "Blog" },
                  { href: "/pricing", label: "Pricing" },
                  { href: "/login", label: "Sign in" },
                  { href: "/signup", label: "Sign up" },
                ].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-muted-foreground hover:text-foreground transition-all text-sm hover:translate-x-0.5 inline-flex duration-200">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div className="col-span-2 md:col-span-3">
              <h3 className="font-bold text-foreground mb-4 text-xs uppercase tracking-widest">Get in touch</h3>
              <ul className="space-y-3">
                <li>
                  <a
                    href="mailto:business@regentatlas.in"
                    className="group flex items-start gap-3 p-3 rounded-2xl bg-card border border-border/60 hover:border-primary/40 hover:shadow-soft transition-all"
                  >
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-fuchsia-500 flex items-center justify-center shrink-0 shadow-md">
                      <Mail className="w-4 h-4 text-white" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Business inquiries</div>
                      <div className="text-sm font-semibold text-foreground truncate group-hover:text-primary transition">
                        business@regentatlas.in
                      </div>
                    </div>
                  </a>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-2xl bg-card/40 border border-border/40">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Worldwide</div>
                    <div className="text-sm font-medium text-foreground">Made in India · serving 30+ countries</div>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-border/60 mt-12 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
            <p className="text-xs sm:text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} SkinInsight AI · A Regent Atlas product. All rights reserved.
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5">
              Crafted with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 animate-pulse" /> for glowing skin
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
