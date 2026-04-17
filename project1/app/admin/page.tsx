"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  Users,
  Activity,
  Camera,
  Upload,
  Shield,
  BarChart3,
  LogOut,
  Settings,
  Eye,
  Server,
  Home,
  Sparkles,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/components/auth-provider"
import { ThemeToggle } from "@/components/theme-toggle"

const stats = [
  { label: "Total Scans", value: "1,247", icon: Camera, change: "+12%", color: "text-primary", bg: "bg-primary/10" },
  { label: "Active Users", value: "89", icon: Users, change: "+5%", color: "text-secondary", bg: "bg-secondary/10" },
  { label: "Diseases Detected", value: "342", icon: Activity, change: "+8%", color: "text-chart-1", bg: "bg-chart-1/10" },
  { label: "Accuracy Rate", value: "90%", icon: Shield, change: "+2%", color: "text-primary", bg: "bg-primary/10" },
]

const recentScans = [
  { id: 1, user: "user@skininsight.com", disease: "Healthy", skinType: "Normal", confidence: 99, time: "2 min ago" },
  { id: 2, user: "guest", disease: "Ringworm", skinType: "Dry", confidence: 74, time: "15 min ago" },
  { id: 3, user: "user@skininsight.com", disease: "Healthy", skinType: "Oily", confidence: 95, time: "1 hr ago" },
  { id: 4, user: "guest", disease: "Lupus", skinType: "Dry", confidence: 68, time: "2 hr ago" },
  { id: 5, user: "guest", disease: "Scalp Infections", skinType: "Normal", confidence: 82, time: "3 hr ago" },
  { id: 6, user: "user@skininsight.com", disease: "Healthy", skinType: "Normal", confidence: 97, time: "4 hr ago" },
]

const diseaseDistribution = [
  { name: "Healthy", count: 523, percentage: 42, color: "bg-green-500" },
  { name: "Ringworm", count: 312, percentage: 25, color: "bg-primary" },
  { name: "Scalp Infections", count: 214, percentage: 17, color: "bg-chart-4" },
  { name: "Lupus", count: 198, percentage: 16, color: "bg-secondary" },
]

const skinTypeDistribution = [
  { name: "Normal", count: 445, percentage: 36, color: "bg-primary" },
  { name: "Oily", count: 412, percentage: 33, color: "bg-secondary" },
  { name: "Dry", count: 390, percentage: 31, color: "bg-chart-4" },
]

export default function AdminPage() {
  const { user, isLoading, logout } = useAuth()
  const router = useRouter()
  const [mlServerStatus, setMlServerStatus] = useState<"online" | "offline" | "checking">("checking")

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      router.push("/admin/login")
    }
  }, [user, isLoading, router])

  useEffect(() => {
    async function checkServer() {
      try {
        const res = await fetch("/api/predict", { method: "GET" })
        setMlServerStatus("online")
      } catch {
        setMlServerStatus("offline")
      }
    }
    checkServer()
  }, [])

  const handleLogout = async () => {
    await logout()
    router.push("/")
  }

  if (isLoading || !user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Link href="/" className="flex items-center gap-2.5">
                <span className="text-xl font-bold text-foreground tracking-tight">
                  SkinInsight <span className="text-primary">AI</span>
                </span>
              </Link>
              <span className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider bg-foreground text-background rounded-md">
                Admin
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/50 text-sm text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-green-500" />
                {user.email}
              </div>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5 rounded-lg h-9 text-muted-foreground hover:text-foreground">
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Title */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground mt-1">Overview of SkinInsight AI platform analytics</p>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm ${
              mlServerStatus === "online"
                ? "bg-green-500/10 border-green-500/20 text-green-600 dark:text-green-400"
                : mlServerStatus === "offline"
                ? "bg-red-500/10 border-red-500/20 text-red-600 dark:text-red-400"
                : "bg-yellow-500/10 border-yellow-500/20 text-yellow-600 dark:text-yellow-400"
            }`}>
              <Server className="w-4 h-4" />
              <div className={`w-2 h-2 rounded-full ${
                mlServerStatus === "online" ? "bg-green-500" : mlServerStatus === "offline" ? "bg-red-500" : "bg-yellow-500 animate-pulse"
              }`} />
              ML Server: {mlServerStatus === "checking" ? "Checking..." : mlServerStatus}
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label} className="shadow-sm border-border/50 hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground font-medium">{stat.label}</p>
                    <p className="text-3xl font-bold text-foreground mt-1 tracking-tight">{stat.value}</p>
                    <p className="text-xs font-medium text-green-600 dark:text-green-400 mt-1.5 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      {stat.change} this week
                    </p>
                  </div>
                  <div className={`w-14 h-14 rounded-2xl ${stat.bg} flex items-center justify-center`}>
                    <stat.icon className={`w-7 h-7 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-8">
          {/* Disease Distribution */}
          <Card className="shadow-sm border-border/50">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <BarChart3 className="w-5 h-5 text-primary" />
                Disease Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {diseaseDistribution.map((item) => (
                  <div key={item.name}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-foreground font-medium">{item.name}</span>
                      <span className="text-muted-foreground font-mono text-xs">{item.count} scans ({item.percentage}%)</span>
                    </div>
                    <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.color} rounded-full transition-all duration-700`}
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Skin Type Distribution + Model Info */}
          <Card className="shadow-sm border-border/50">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-semibold">
                <Eye className="w-5 h-5 text-secondary" />
                Skin Type Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-5">
                {skinTypeDistribution.map((item) => (
                  <div key={item.name}>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-foreground font-medium">{item.name}</span>
                      <span className="text-muted-foreground font-mono text-xs">{item.count} scans ({item.percentage}%)</span>
                    </div>
                    <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                      <div
                        className={`h-full ${item.color} rounded-full transition-all duration-700`}
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {/* Model Info */}
              <div className="mt-8 p-4 rounded-2xl bg-muted/50 border border-border/50">
                <h4 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Settings className="w-4 h-4 text-muted-foreground" />
                  Model Information
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-background border border-border/50">
                    <p className="text-muted-foreground">Disease Model</p>
                    <p className="font-semibold text-foreground mt-0.5">EfficientNetB0</p>
                    <p className="text-green-600 dark:text-green-400 font-medium">~90% accuracy</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-background border border-border/50">
                    <p className="text-muted-foreground">Skin Type Model</p>
                    <p className="font-semibold text-foreground mt-0.5">EfficientNetB0</p>
                    <p className="text-chart-4 font-medium">~60% accuracy</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Scans Table */}
        <Card className="shadow-sm border-border/50 mb-8">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-lg font-semibold">
              <Activity className="w-5 h-5 text-primary" />
              Recent Scans
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-3 px-3 text-muted-foreground font-medium text-xs uppercase tracking-wider">#</th>
                    <th className="text-left py-3 px-3 text-muted-foreground font-medium text-xs uppercase tracking-wider">User</th>
                    <th className="text-left py-3 px-3 text-muted-foreground font-medium text-xs uppercase tracking-wider">Disease</th>
                    <th className="text-left py-3 px-3 text-muted-foreground font-medium text-xs uppercase tracking-wider">Skin Type</th>
                    <th className="text-left py-3 px-3 text-muted-foreground font-medium text-xs uppercase tracking-wider">Confidence</th>
                    <th className="text-left py-3 px-3 text-muted-foreground font-medium text-xs uppercase tracking-wider">Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentScans.map((scan) => (
                    <tr key={scan.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors">
                      <td className="py-3.5 px-3 text-muted-foreground font-mono text-xs">{scan.id}</td>
                      <td className="py-3.5 px-3 text-foreground font-medium">{scan.user}</td>
                      <td className="py-3.5 px-3">
                        <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-semibold ${
                          scan.disease === "Healthy"
                            ? "bg-green-500/10 text-green-600 dark:text-green-400"
                            : "bg-chart-4/10 text-chart-4"
                        }`}>
                          {scan.disease}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-medium bg-muted text-foreground">
                          {scan.skinType}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${scan.confidence >= 90 ? "bg-green-500" : scan.confidence >= 70 ? "bg-primary" : "bg-chart-4"}`}
                              style={{ width: `${scan.confidence}%` }}
                            />
                          </div>
                          <span className="text-muted-foreground font-mono text-xs w-8">{scan.confidence}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-muted-foreground text-xs">{scan.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid sm:grid-cols-3 gap-4">
          <Link href="/">
            <Card className="shadow-sm border-border/50 hover:shadow-md hover:border-primary/20 transition-all cursor-pointer h-full group">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Home className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Go to App</p>
                  <p className="text-sm text-muted-foreground">Upload & scan images</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Link href="/#prediction">
            <Card className="shadow-sm border-border/50 hover:shadow-md hover:border-secondary/20 transition-all cursor-pointer h-full group">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-secondary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Camera className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">Live Scan</p>
                  <p className="text-sm text-muted-foreground">Real-time camera detection</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          <Card className="shadow-sm border-border/50">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-chart-1/10 flex items-center justify-center">
                <Shield className="w-6 h-6 text-chart-1" />
              </div>
              <div>
                <p className="font-semibold text-foreground">Models Active</p>
                <p className="text-sm text-muted-foreground">2 TFLite models loaded</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
