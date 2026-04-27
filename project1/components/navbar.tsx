"use client"

import Link from "next/link"
import { useState, useEffect } from "react"
import { Menu, X, LogIn, LogOut, Shield, User, UserPlus, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { useAuth } from "@/components/auth-provider"

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/#prediction", label: "Live Scan" },
  { href: "/#tracker", label: "Routine" },
  { href: "/#products", label: "Products" },
  { href: "/pricing", label: "Pricing" },
]

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { user, logout } = useAuth()

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  const handleLogout = async () => {
    await logout()
  }

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled
        ? "bg-card/90 backdrop-blur-xl border-b border-border/50 shadow-sm"
        : "bg-transparent backdrop-blur-sm"
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 flex items-center justify-center shadow-glow-primary group-hover:scale-105 transition-transform">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            <span className="text-lg sm:text-xl font-extrabold text-foreground tracking-tight">
              SkinInsight <span className="gradient-text-aurora">AI</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="relative px-3.5 py-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all font-medium text-sm group"
              >
                {link.label}
                <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-primary rounded-full group-hover:w-4 transition-all duration-300" />
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <>
                {user.role === "admin" && (
                  <Button variant="outline" size="sm" asChild className="gap-1.5 rounded-xl h-9 border-primary/30 hover:bg-primary/5">
                    <Link href="/admin">
                      <Shield className="w-3.5 h-3.5" />
                      Admin
                    </Link>
                  </Button>
                )}
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-muted/50 border border-border/50">
                  <User className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground max-w-[120px] truncate">{user.name}</span>
                  {(user as any).plan && (user as any).plan !== "free" && (
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${(user as any).plan === "premium" ? "bg-amber-500/20 text-amber-600" : "bg-primary/20 text-primary"}`}>
                      {(user as any).plan}
                    </span>
                  )}
                </div>
                <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5 rounded-xl h-9 text-muted-foreground hover:text-foreground">
                  <LogOut className="w-3.5 h-3.5" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" size="sm" asChild className="gap-1.5 rounded-xl h-9 border-border/50">
                  <Link href="/login">
                    <LogIn className="w-3.5 h-3.5" />
                    Sign In
                  </Link>
                </Button>
                <Button variant="ghost" size="sm" asChild className="gap-1.5 rounded-xl h-9">
                  <Link href="/signup">
                    <UserPlus className="w-3.5 h-3.5" />
                    Sign up
                  </Link>
                </Button>
              </>
            )}
            <Button asChild size="sm" className="rounded-xl h-9 font-bold bg-gradient-to-r from-primary via-fuchsia-500 to-amber-500 text-white shadow-glow-primary hover:opacity-95 shine-sweep border-0">
              <Link href="/#prediction">Start Scan</Link>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-2">
            <ThemeToggle />
            <button
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div className="md:hidden bg-card/95 backdrop-blur-xl border-b border-border/50 animate-in slide-in-from-top-2 duration-200">
          <div className="px-4 py-3 space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="block px-3 py-3 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all font-medium"
                onClick={() => setIsOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-3 mt-2 border-t border-border/50 space-y-2">
              <Button asChild className="w-full rounded-xl h-11 font-semibold shadow-md shadow-primary/20">
                <Link href="/#prediction" onClick={() => setIsOpen(false)}>Get Started</Link>
              </Button>
              {user ? (
                <>
                  {user.role === "admin" && (
                    <Button variant="outline" asChild className="w-full gap-2 rounded-xl h-11">
                      <Link href="/admin" onClick={() => setIsOpen(false)}>
                        <Shield className="w-4 h-4" />
                        Admin Dashboard
                      </Link>
                    </Button>
                  )}
                  <Button variant="ghost" className="w-full gap-2 rounded-xl h-11 text-muted-foreground" onClick={() => { handleLogout(); setIsOpen(false) }}>
                    <LogOut className="w-4 h-4" />
                    Logout ({user.name})
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" asChild className="w-full gap-2 rounded-xl h-11">
                    <Link href="/login" onClick={() => setIsOpen(false)}>
                      <LogIn className="w-4 h-4" />
                      Sign In
                    </Link>
                  </Button>
                  <Button variant="ghost" asChild className="w-full gap-2 rounded-xl h-11">
                    <Link href="/signup" onClick={() => setIsOpen(false)}>
                      <UserPlus className="w-4 h-4" />
                      Create account
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  )
}
