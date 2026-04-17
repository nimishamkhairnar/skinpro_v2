"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Eye, EyeOff, Lock, Mail, ArrowRight, ArrowLeft, Sparkles, Shield, Heart, Camera, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/components/auth-provider"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showPasswordField, setShowPasswordField] = useState(false)
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const { login, user } = useAuth()
  const router = useRouter()

  if (user) {
    router.push("/")
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!showPasswordField) {
      if (!email) return
      setShowPasswordField(true)
      return
    }
    setError("")
    setIsLoading(true)
    const result = await login(email, password)
    if (result.success) {
      router.push("/")
    } else {
      setError(result.error || "Invalid credentials")
    }
    setIsLoading(false)
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Side — Branding Panel */}
      <div className="hidden lg:flex lg:w-[45%] relative bg-gradient-to-br from-primary via-primary/90 to-secondary overflow-hidden">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNiI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-80" />
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-white/5 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white w-full">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors text-sm mb-16">
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
            <h1 className="text-5xl font-bold leading-tight mb-4">
              SkinInsight<br />
              <span className="text-white/80">AI Pro</span>
            </h1>
            <p className="text-lg text-white/70 max-w-md leading-relaxed">
              Understand your skin with AI-powered analysis and personalized health recommendations.
            </p>
          </div>

          <div className="space-y-5">
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Camera className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold">Real-time Scan</p>
                <p className="text-sm text-white/60">Use your camera for instant skin analysis</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold">Health Insights</p>
                <p className="text-sm text-white/60">Diet, lifestyle & skincare recommendations</p>
              </div>
            </div>
            <div className="flex items-start gap-4 p-4 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10">
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold">Privacy First</p>
                <p className="text-sm text-white/60">Your images are never stored on our servers</p>
              </div>
            </div>
          </div>

          <p className="text-xs text-white/30">
            &copy; {new Date().getFullYear()} SkinInsight AI Pro. All rights reserved.
          </p>
        </div>
      </div>

      {/* Right Side — Login Form */}
      <div className="w-full lg:w-[55%] flex items-center justify-center bg-background px-6 py-12 relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />

        <div className="w-full max-w-md relative z-10">
          {/* Mobile back link */}
          <div className="lg:hidden mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </Link>
          </div>

          {/* Header */}
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <span className="text-lg font-semibold text-foreground lg:hidden">
                SkinInsight <span className="text-primary">AI</span>
              </span>
            </div>
            <h2 className="text-3xl font-bold text-foreground tracking-tight">
              Welcome back
            </h2>
            <p className="text-muted-foreground mt-2 text-base">
              Sign in to access your skin analysis dashboard
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-destructive/10 border border-destructive/20 text-sm text-destructive flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-destructive shrink-0" />
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground mb-2">Email address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/60" />
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 pl-12 text-base rounded-xl border-border/80 bg-muted/20 focus:bg-background focus:border-primary/50 transition-all"
                  required
                  autoFocus
                />
              </div>
            </div>

            {showPasswordField && (
              <div className="animate-in slide-in-from-top-2 duration-300">
                <label htmlFor="password" className="block text-sm font-medium text-foreground mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground/60" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 pl-12 pr-12 text-base rounded-xl border-border/80 bg-muted/20 focus:bg-background focus:border-primary/50 transition-all"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 text-base rounded-xl gap-2 font-semibold shadow-lg shadow-primary/20"
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in...
                </span>
              ) : showPasswordField ? (
                <>
                  Sign In
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>

          {!showPasswordField && (
            <button
              type="button"
              onClick={() => setShowPasswordField(true)}
              className="w-full mt-3 text-sm text-muted-foreground hover:text-primary transition-colors"
            >
              Use password instead
            </button>
          )}

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border/60" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="px-4 bg-background text-muted-foreground tracking-wider">Demo account</span>
            </div>
          </div>

          {/* Demo account */}
          <button
            type="button"
            onClick={() => { setEmail("user@skininsight.com"); setPassword("user123"); setShowPasswordField(true) }}
            className="w-full flex items-center justify-center gap-3 h-12 rounded-xl border border-border/80 bg-muted/20 hover:bg-muted/50 text-sm font-medium text-foreground transition-all hover:border-primary/30"
          >
            <Heart className="w-4 h-4 text-primary" />
            Try with demo account
          </button>

          {/* Admin link */}
          <div className="mt-6 text-center">
            <Link
              href="/admin/login"
              className="text-sm text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1.5"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin login
            </Link>
          </div>

          {/* Footer */}
          <p className="mt-8 text-center text-xs text-muted-foreground leading-relaxed">
            By continuing, you agree to our{" "}
            <span className="underline underline-offset-2 hover:text-foreground cursor-pointer transition-colors">Terms</span>
            {" "}and{" "}
            <span className="underline underline-offset-2 hover:text-foreground cursor-pointer transition-colors">Privacy Policy</span>.
          </p>
        </div>
      </div>
    </div>
  )
}
