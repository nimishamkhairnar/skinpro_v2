"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  X,
  Send,
  Stethoscope,
  Loader2,
  Sparkles,
  Bot,
  User as UserIcon,
  Zap,
  ChevronDown,
  RefreshCw,
  Plus,
} from "lucide-react"

interface Msg {
  role: "user" | "assistant"
  text: string
  ts: number
}

const DEFAULT_PROMPTS = [
  { icon: "✨", text: "Build me a routine" },
  { icon: "🧴", text: "What helps with acne?" },
  { icon: "🌞", text: "Best SPF for me?" },
  { icon: "💧", text: "How to fix dryness" },
  { icon: "🔬", text: "Explain retinol" },
]

const TEASERS = [
  "Got a skin question? Ask me ✨",
  "I've read your scan — let's chat",
  "What's bothering your skin today?",
  "Need a routine? I'm here",
]

const PRETTY: Record<string, string> = {
  dark_circles: "dark circles",
  blackheads: "blackheads",
}
const pretty = (c: string) => PRETTY[c] || c

function quickPromptsFor(analysis: any): { icon: string; text: string }[] {
  if (!analysis?.concerns) return DEFAULT_PROMPTS
  const top = Object.entries(analysis.concerns)
    .filter(([k]) => k !== "hydration" && k !== "evenness")
    .sort((a, b) => (b[1] as number) - (a[1] as number))
    .slice(0, 3)
    .map(([k]) => k as string)
  const out: { icon: string; text: string }[] = []
  if (top[0]) out.push({ icon: "🎯", text: `What's causing my ${pretty(top[0])}?` })
  out.push({ icon: "✨", text: "Build me a routine" })
  if (top[1]) out.push({ icon: "🧪", text: `Best ingredients for ${pretty(top[1])}` })
  out.push({ icon: "🛍️", text: "Recommend products" })
  if (top[2]) out.push({ icon: "💡", text: `Tips for ${pretty(top[2])}` })
  return out
}

function timeAgo(ts: number) {
  const diff = (Date.now() - ts) / 1000
  if (diff < 60) return "now"
  if (diff < 3600) return `${Math.floor(diff / 60)}m`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`
  return `${Math.floor(diff / 86400)}d`
}

export function AiDoctorChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState("")
  const [streaming, setStreaming] = useState(false)
  const [lastAnalysis, setLastAnalysis] = useState<any>(null)
  const [teaserIdx, setTeaserIdx] = useState(-1) // -1 = hidden
  const [showScrollDown, setShowScrollDown] = useState(false)
  const [kbInset, setKbInset] = useState(0) // px the visual viewport is shorter than layout viewport (mobile keyboard)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Hydrate persisted state
  useEffect(() => {
    try {
      const m = localStorage.getItem("skinpro:chat")
      if (m) setMessages(JSON.parse(m))
      const a = localStorage.getItem("skinpro:lastAnalysis")
      if (a) setLastAnalysis(JSON.parse(a))
    } catch {}
    const handler = (e: any) => {
      const detail = e.detail
      if (detail) {
        setLastAnalysis(detail)
        try { localStorage.setItem("skinpro:lastAnalysis", JSON.stringify(detail)) } catch {}
      }
    }
    window.addEventListener("skinpro:analysis", handler as any)
    return () => window.removeEventListener("skinpro:analysis", handler as any)
  }, [])

  // Persist and auto-scroll
  useEffect(() => {
    try { localStorage.setItem("skinpro:chat", JSON.stringify(messages.slice(-30))) } catch {}
    requestAnimationFrame(() => {
      if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    })
  }, [messages])

  // Lock body scroll when open on mobile
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow
      document.body.style.overflow = "hidden"
      // focus input on desktop
      if (window.innerWidth >= 640) setTimeout(() => inputRef.current?.focus(), 200)
      return () => { document.body.style.overflow = prev }
    }
  }, [open])

  // Visual viewport tracking — keeps the chat above the mobile keyboard
  useEffect(() => {
    if (!open) { setKbInset(0); return }
    const vv = (typeof window !== "undefined" && window.visualViewport) || null
    if (!vv) return
    const update = () => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      setKbInset(inset)
      // keep latest message visible after keyboard opens
      requestAnimationFrame(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      })
    }
    update()
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
    }
  }, [open])

  // Teaser bubble — show after 8s, then rotate every 12s while closed
  useEffect(() => {
    if (open) { setTeaserIdx(-1); return }
    const seenKey = "skinpro:chatTeaserSeen"
    const seen = typeof window !== "undefined" ? localStorage.getItem(seenKey) : "1"
    if (seen) return
    const first = setTimeout(() => setTeaserIdx(0), 6000)
    const rotate = setInterval(() => {
      setTeaserIdx((i) => (i < 0 ? 0 : (i + 1) % TEASERS.length))
    }, 14000)
    const hide = setTimeout(() => {
      setTeaserIdx(-1)
      try { localStorage.setItem(seenKey, "1") } catch {}
    }, 60000)
    return () => { clearTimeout(first); clearInterval(rotate); clearTimeout(hide) }
  }, [open])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight
    setShowScrollDown(distFromBottom > 120)
  }

  const send = async (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || streaming) return
    setInput("")
    const userMsg: Msg = { role: "user", text: msg, ts: Date.now() }
    setMessages((m) => [...m, userMsg, { role: "assistant", text: "", ts: Date.now() }])
    setStreaming(true)

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          lastAnalysis: lastAnalysis
            ? {
                skin_type: lastAnalysis.skinType,
                concerns: lastAnalysis.concerns,
                overall_score: lastAnalysis.overallScore,
                skin_age: lastAnalysis.skinAge,
              }
            : null,
          stream: true,
        }),
      })
      if (!res.body) throw new Error("no stream")
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n\n")
        buffer = lines.pop() || ""
        for (const line of lines) {
          if (!line.startsWith("data:")) continue
          const payload = line.slice(5).trim()
          if (!payload) continue
          try {
            const obj = JSON.parse(payload)
            if (obj.delta) {
              setMessages((m) => {
                const next = [...m]
                next[next.length - 1] = { ...next[next.length - 1], text: next[next.length - 1].text + obj.delta }
                return next
              })
            }
          } catch {}
        }
      }
    } catch {
      setMessages((m) => {
        const next = [...m]
        next[next.length - 1] = { role: "assistant", text: "Sorry, I couldn't reach the assistant. Please try again.", ts: Date.now() }
        return next
      })
    } finally {
      setStreaming(false)
    }
  }

  const clearChat = () => {
    if (!confirm("Start a new conversation?")) return
    setMessages([])
    try { localStorage.removeItem("skinpro:chat") } catch {}
  }

  const prompts = useMemo(() => quickPromptsFor(lastAnalysis), [lastAnalysis])
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.text)
  const followUps = useMemo(() => {
    if (!lastAssistant || streaming) return []
    return [
      { icon: "📋", text: "Give me steps" },
      { icon: "🛍️", text: "Suggest products" },
      { icon: "❓", text: "Why?" },
    ]
  }, [lastAssistant, streaming])

  return (
    <>
      {/* === Floating action button === */}
      {!open && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex items-end gap-2">
          {/* Teaser speech bubble */}
          {teaserIdx >= 0 && (
            <div
              key={teaserIdx}
              className="hidden xs:block sm:block animate-fade-in-up mb-2"
              style={{ animationDuration: "0.4s" }}
            >
              <div className="relative max-w-[200px] bg-card border border-border/60 rounded-2xl rounded-br-sm px-3.5 py-2 shadow-elevated text-xs font-semibold text-foreground">
                {TEASERS[teaserIdx]}
                <button
                  onClick={(e) => { e.stopPropagation(); setTeaserIdx(-1); try { localStorage.setItem("skinpro:chatTeaserSeen", "1") } catch {} }}
                  aria-label="Dismiss"
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-background border border-border flex items-center justify-center hover:scale-110 transition"
                >
                  <X className="w-3 h-3" />
                </button>
                {/* tail */}
                <div className="absolute -bottom-1 right-3 w-3 h-3 bg-card border-r border-b border-border/60 rotate-45" />
              </div>
            </div>
          )}

          <button
            onClick={() => setOpen(true)}
            aria-label="Open AI skincare assistant"
            className="relative group w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full active:scale-90 transition-all duration-300"
          >
            {/* Soft glow shadow on the floor */}
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-12 h-3 bg-black/30 dark:bg-black/60 blur-md rounded-full opacity-60" />
            {/* Outer aurora halo */}
            <span className="absolute -inset-3 rounded-full bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 opacity-40 blur-2xl group-hover:opacity-70 transition-opacity duration-500 animate-pulse-glow" />
            {/* Conic ring */}
            <span
              aria-hidden
              className="absolute -inset-[3px] rounded-full opacity-80"
              style={{
                background: "conic-gradient(from 0deg, #6366f1, #ec4899, #f59e0b, #10b981, #6366f1)",
                animation: "spin 8s linear infinite",
                WebkitMask: "radial-gradient(circle, transparent 64%, black 65%)",
                mask: "radial-gradient(circle, transparent 64%, black 65%)",
              }}
            />
            {/* === 3D Glass Orb === */}
            <span
              className="absolute inset-0 rounded-full overflow-hidden"
              style={{
                background: "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.95) 0%, rgba(186,130,255,0.85) 22%, rgba(99,102,241,0.95) 55%, rgba(67,56,202,1) 100%)",
                boxShadow: "inset 0 -6px 14px rgba(0,0,0,0.35), inset 0 6px 12px rgba(255,255,255,0.45), 0 12px 28px rgba(99,102,241,0.55), 0 4px 10px rgba(236,72,153,0.4)",
              }}
            >
              {/* glossy highlight (top) */}
              <span
                aria-hidden
                className="absolute top-1.5 left-1/2 -translate-x-1/2 w-9 h-3.5 rounded-full opacity-80 blur-[1px]"
                style={{ background: "linear-gradient(to bottom, rgba(255,255,255,0.95), rgba(255,255,255,0))" }}
              />
              {/* glossy highlight (bottom rim) */}
              <span
                aria-hidden
                className="absolute bottom-1 left-1/2 -translate-x-1/2 w-10 h-2 rounded-full opacity-30 blur-[1px]"
                style={{ background: "linear-gradient(to top, rgba(255,255,255,0.7), rgba(255,255,255,0))" }}
              />
              {/* center icon */}
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="relative flex items-center justify-center w-9 h-9 rounded-full bg-white/15 backdrop-blur-sm" style={{ boxShadow: "inset 0 1px 2px rgba(255,255,255,0.5), inset 0 -1px 2px rgba(0,0,0,0.25)" }}>
                  <Sparkles className="w-5 h-5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]" strokeWidth={2.4} />
                </span>
              </span>
            </span>
            {/* Online dot */}
            <span className="absolute bottom-1 right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-2 ring-white shadow-md">
              <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-70" />
            </span>
            {/* Unread dot */}
            {messages.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 ring-2 ring-background shadow-lg flex items-center justify-center text-[9px] font-extrabold text-white">
                {Math.min(messages.filter((m) => m.role === "assistant" && m.text).length, 9)}
              </span>
            )}
          </button>
        </div>
      )}

      {/* === Mobile backdrop === */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm sm:bg-black/30 animate-fade-in"
          style={{ animationDuration: "0.2s" }}
        />
      )}

      {/* === Chat panel === */}
      {open && (
        <div
          ref={panelRef}
          className="fixed z-50 flex flex-col overflow-hidden bg-background
                     inset-x-0 bottom-0 top-0
                     sm:inset-auto sm:bottom-6 sm:right-6 sm:top-auto sm:left-auto
                     sm:w-[420px] sm:h-[680px] sm:max-h-[calc(100vh-3rem)]
                     sm:rounded-3xl sm:shadow-elevated sm:border sm:border-border/60
                     animate-slide-up-mobile"
          style={{
            animationDuration: "0.32s",
            // Shrink panel from the bottom when keyboard pushes up the visual viewport (mobile only).
            // On sm+ we keep our floating size and rely on max-h.
            bottom: kbInset > 0 ? `${kbInset}px` : 0,
            paddingBottom: kbInset > 0 ? "0px" : "env(safe-area-inset-bottom, 0px)",
            paddingTop: "env(safe-area-inset-top, 0px)",
            transition: "bottom 0.18s ease-out",
          }}
        >
          {/* === Premium aurora header === */}
          <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-fuchsia-600 text-white">
            <div className="absolute inset-0 opacity-50" style={{ background: "radial-gradient(120% 80% at 0% 0%, rgba(236,72,153,0.5) 0%, transparent 60%), radial-gradient(120% 80% at 100% 100%, rgba(245,158,11,0.4) 0%, transparent 60%)" }} />
            <div className="absolute inset-0 mesh-dots opacity-20" />

            {/* iOS-style drag handle on mobile */}
            <div className="sm:hidden flex justify-center pt-2 pb-1 relative">
              <div className="w-10 h-1 rounded-full bg-white/40" />
            </div>

            <div className="relative px-4 py-3 sm:p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="relative w-12 h-12 sm:w-12 sm:h-12 shrink-0">
                  <div className="absolute inset-0 rounded-2xl bg-white/15 backdrop-blur ring-1 ring-white/30" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Stethoscope className="w-6 h-6" strokeWidth={2.4} />
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-2 ring-blue-600">
                    <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="font-extrabold text-base leading-tight truncate">SkinInsight AI</div>
                    <span className="px-1.5 py-0.5 rounded-md bg-white/20 backdrop-blur text-[9px] font-bold tracking-widest">PRO</span>
                  </div>
                  <div className="text-[11px] opacity-90 flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300" />
                    <span className="font-semibold truncate">
                      {streaming ? "Typing…" : lastAnalysis ? "Personalised to your scan" : "Online · ready to chat"}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    onClick={clearChat}
                    aria-label="New chat"
                    className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 transition"
                    title="New chat"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close chat"
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 transition"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>
            </div>
          </div>

          {/* === Messages === */}
          <div
            ref={scrollRef}
            onScroll={onScroll}
            className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none px-3 py-4 sm:px-4 bg-gradient-to-b from-background via-background to-muted/20"
          >
            <div className="space-y-3.5">
              {messages.length === 0 && (
                <div className="text-center pt-2 pb-4 animate-fade-in-up">
                  <div className="relative inline-block mb-4">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 blur-2xl opacity-60 animate-pulse-glow" />
                    <div className="relative w-20 h-20 rounded-3xl bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 flex items-center justify-center shadow-glow-primary">
                      <Sparkles className="w-10 h-10 text-white" />
                    </div>
                  </div>
                  <div className="font-extrabold text-xl text-foreground tracking-tight">Hey, I'm your skin coach</div>
                  <div className="text-sm text-muted-foreground mt-2 max-w-[280px] mx-auto leading-relaxed">
                    {lastAnalysis
                      ? "I've read your latest scan — every reply is tailored to you."
                      : "Run a scan first, or ask me anything about skincare."}
                  </div>

                  {lastAnalysis && (
                    <div className="mt-5 mx-auto max-w-[300px] rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-fuchsia-500/5 to-amber-500/5 p-3.5 text-left shadow-soft">
                      <div className="flex items-center gap-1.5 mb-2">
                        <Zap className="w-3 h-3 text-primary" fill="currentColor" />
                        <div className="text-[10px] uppercase tracking-[0.15em] text-primary font-extrabold">From your scan</div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-xl bg-card/80 p-2 border border-border/40">
                          <div className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold">Type</div>
                          <div className="font-extrabold text-sm capitalize truncate">{lastAnalysis.skinType?.label}</div>
                        </div>
                        <div className="rounded-xl bg-card/80 p-2 border border-border/40">
                          <div className="text-[9px] uppercase tracking-wider text-muted-foreground font-bold">Score</div>
                          <div className="font-extrabold text-sm gradient-text-aurora">{Math.round(lastAnalysis.overallScore)}</div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {messages.map((m, i) => {
                const isUser = m.role === "user"
                const prev = messages[i - 1]
                const showAvatar = !isUser && (!prev || prev.role !== m.role)
                const isStreamingThis = streaming && i === messages.length - 1 && !m.text
                return (
                  <div
                    key={i}
                    className={`flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"} animate-fade-in-up`}
                    style={{ animationDuration: "0.28s" }}
                  >
                    {!isUser && (
                      <div className={`shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-fuchsia-600 flex items-center justify-center shadow-md ${showAvatar ? "" : "opacity-0"}`}>
                        <Bot className="w-3.5 h-3.5 text-white" strokeWidth={2.6} />
                      </div>
                    )}
                    <div className={`flex flex-col ${isUser ? "items-end" : "items-start"} max-w-[80%]`}>
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words shadow-sm ${
                          isUser
                            ? "bg-gradient-to-br from-primary via-fuchsia-600 to-pink-600 text-white rounded-br-md shadow-glow-pink"
                            : "bg-card border border-border/60 text-foreground rounded-bl-md"
                        }`}
                        style={{ wordBreak: "break-word", overflowWrap: "anywhere" }}
                      >
                        {isStreamingThis ? (
                          <span className="flex items-center gap-1.5 py-0.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "0ms" }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "120ms" }} />
                            <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: "240ms" }} />
                          </span>
                        ) : (
                          m.text
                        )}
                      </div>
                      <div className={`text-[10px] text-muted-foreground/70 mt-1 px-1 font-medium ${isUser ? "text-right" : ""}`}>
                        {timeAgo(m.ts)}
                      </div>
                    </div>
                    {isUser && (
                      <div className="shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-primary to-fuchsia-600 flex items-center justify-center shadow-md">
                        <UserIcon className="w-3.5 h-3.5 text-white" strokeWidth={2.6} />
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Floating scroll-to-bottom */}
          {showScrollDown && (
            <button
              onClick={() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight }}
              className="absolute bottom-32 right-4 w-9 h-9 rounded-full bg-card border border-border shadow-elevated flex items-center justify-center hover:scale-110 transition z-10"
              aria-label="Scroll to latest"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          )}

          {/* === Quick prompts (initial) === */}
          {messages.length === 0 && (
            <div className="px-3 sm:px-4 pb-2 shrink-0">
              <div className="flex gap-1.5 overflow-x-auto scrollbar-none pb-1 -mx-1 px-1 snap-x snap-mandatory">
                {prompts.map((p) => (
                  <button
                    key={p.text}
                    onClick={() => send(p.text)}
                    className="snap-start shrink-0 inline-flex items-center gap-1.5 text-xs px-3 py-2 rounded-full border border-border/60 bg-card hover:border-primary/40 hover:bg-primary/5 active:scale-95 transition font-semibold whitespace-nowrap"
                  >
                    <span className="text-sm leading-none">{p.icon}</span>
                    <span>{p.text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* === Follow-up suggestions after assistant reply === */}
          {messages.length > 0 && followUps.length > 0 && (
            <div className="px-3 sm:px-4 pb-2 shrink-0">
              <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
                {followUps.map((p) => (
                  <button
                    key={p.text}
                    onClick={() => send(p.text)}
                    className="shrink-0 inline-flex items-center gap-1 text-[11px] px-2.5 py-1.5 rounded-full border border-primary/20 bg-primary/5 hover:bg-primary/10 active:scale-95 transition font-bold text-primary whitespace-nowrap"
                  >
                    <span>{p.icon}</span>
                    <span>{p.text}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* === Input === */}
          <div className="shrink-0 border-t border-border/60 bg-card/80 backdrop-blur px-3 py-2.5 sm:px-4 sm:py-3">
            <div className="flex items-end gap-2">
              <button
                onClick={clearChat}
                aria-label="New chat"
                disabled={messages.length === 0}
                className="hidden sm:flex shrink-0 w-10 h-10 items-center justify-center rounded-xl border border-border/60 bg-card hover:bg-muted active:scale-95 transition disabled:opacity-40 disabled:pointer-events-none"
                title="New chat"
              >
                <Plus className="w-4 h-4" />
              </button>
              <div className="flex-1 relative">
                <Textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      send()
                    }
                  }}
                  placeholder="Ask about your skin…"
                  className="min-h-[44px] max-h-[120px] resize-none text-[14px] rounded-2xl border border-border/70 bg-background focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 pr-2 py-2.5"
                  rows={1}
                />
              </div>
              <button
                onClick={() => send()}
                disabled={!input.trim() || streaming}
                aria-label="Send message"
                className="relative shrink-0 w-11 h-11 rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 text-white flex items-center justify-center shadow-glow-primary active:scale-95 transition disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed disabled:saturate-50"
              >
                {streaming ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" strokeWidth={2.4} />}
              </button>
            </div>
            <div className="text-[10px] text-muted-foreground/70 text-center mt-1.5 font-medium">
              AI guidance · not medical advice. Press <kbd className="px-1 py-0.5 rounded bg-muted text-[9px] font-bold">Enter</kbd> to send
            </div>
          </div>
        </div>
      )}
    </>
  )
}
