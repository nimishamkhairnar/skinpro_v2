"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MessageCircle, X, Send, Stethoscope, Loader2, Sparkles } from "lucide-react"

interface Msg {
  role: "user" | "assistant"
  text: string
  ts: number
}

const DEFAULT_PROMPTS = [
  "What helps with acne?",
  "Build me a routine",
  "Explain retinol",
  "Pigmentation tips",
  "Recommend products",
]

const PRETTY: Record<string, string> = {
  dark_circles: "dark circles",
  blackheads: "blackheads",
}
const pretty = (c: string) => PRETTY[c] || c

function quickPromptsFor(analysis: any): string[] {
  if (!analysis?.concerns) return DEFAULT_PROMPTS
  const top = Object.entries(analysis.concerns)
    .filter(([k]) => k !== "hydration" && k !== "evenness")
    .sort((a, b) => (b[1] as number) - (a[1] as number))
    .slice(0, 3)
    .map(([k]) => k as string)
  const out: string[] = []
  if (top[0]) out.push(`What's causing my ${pretty(top[0])}?`)
  out.push("Build me a routine")
  if (top[1]) out.push(`Best ingredients for ${pretty(top[1])}`)
  out.push("Recommend products")
  if (top[2]) out.push(`Tips for ${pretty(top[2])}`)
  return out
}

export function AiDoctorChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([])
  const [input, setInput] = useState("")
  const [streaming, setStreaming] = useState(false)
  const [lastAnalysis, setLastAnalysis] = useState<any>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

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

  useEffect(() => {
    try { localStorage.setItem("skinpro:chat", JSON.stringify(messages.slice(-30))) } catch {}
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [messages])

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
    } catch (err: any) {
      setMessages((m) => {
        const next = [...m]
        next[next.length - 1] = { role: "assistant", text: "Sorry, I couldn't reach the assistant. Please try again.", ts: Date.now() }
        return next
      })
    } finally {
      setStreaming(false)
    }
  }

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open AI skincare assistant"
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 group active:scale-95 transition-transform"
        >
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 opacity-60 blur-xl group-hover:opacity-90 transition" />
          <span className="relative flex items-center gap-2 rounded-full bg-gradient-to-br from-blue-600 via-indigo-600 to-emerald-500 text-white pl-3 pr-4 py-2.5 sm:pl-4 sm:pr-5 sm:py-3 shadow-2xl shadow-blue-600/40 ring-2 ring-white/20">
            <span className="relative flex w-8 h-8 sm:w-9 sm:h-9 items-center justify-center rounded-full bg-white/20 backdrop-blur shrink-0">
              <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-blue-600" />
            </span>
            <span className="font-bold text-sm sm:text-base hidden sm:inline">Ask AI Doctor</span>
            <span className="font-bold text-sm sm:hidden">AI</span>
          </span>
        </button>
      )}

      {open && (
        <Card
          className="fixed z-50 flex flex-col shadow-2xl border-0 overflow-hidden bg-card
                     inset-x-2 bottom-20 top-2 rounded-3xl
                     sm:inset-auto sm:bottom-6 sm:right-6 sm:top-auto sm:left-auto
                     sm:w-[400px] sm:h-[640px] sm:max-h-[calc(100vh-3rem)] sm:rounded-3xl
                     ring-1 ring-border/60"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          {/* Premium gradient header */}
          <div className="relative p-3.5 sm:p-4 bg-gradient-to-br from-blue-600 via-indigo-600 to-emerald-500 text-white shrink-0 overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative w-11 h-11 bg-white/15 backdrop-blur rounded-2xl flex items-center justify-center ring-1 ring-white/20 shrink-0">
                  <Stethoscope className="w-5 h-5" />
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-blue-600" />
                </div>
                <div>
                  <div className="font-bold text-[15px] leading-tight">SkinInsight AI</div>
                  <div className="text-[11px] opacity-90 flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                    {lastAnalysis ? "Personalised to your scan" : "Ready to chat"}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="w-9 h-9 flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 active:scale-95 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <ScrollArea className="flex-1 min-h-0 px-3 py-3 sm:p-4 bg-gradient-to-b from-background to-muted/20">
            <div ref={scrollRef} className="space-y-3">
              {messages.length === 0 && (
                <div className="text-center py-6">
                  <div className="relative inline-block mb-4">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary to-fuchsia-500 blur-2xl opacity-40" />
                    <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 flex items-center justify-center shadow-xl">
                      <Sparkles className="w-7 h-7 text-white" />
                    </div>
                  </div>
                  <div className="font-bold text-base text-foreground">Hi, I'm your skin coach</div>
                  {lastAnalysis ? (
                    <>
                      <div className="text-xs text-muted-foreground mt-1.5 max-w-[260px] mx-auto">
                        I've read your latest scan — every reply is tailored to your skin.
                      </div>
                      <div className="mt-4 mx-auto max-w-[280px] rounded-2xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-fuchsia-500/5 p-3 text-left shadow-sm">
                        <div className="text-[10px] uppercase tracking-[0.15em] text-primary font-bold mb-1.5">From your scan</div>
                        <div className="text-sm text-foreground leading-relaxed">
                          <span className="font-bold capitalize">{lastAnalysis.skinType?.label}</span> skin · score <span className="font-bold">{Math.round(lastAnalysis.overallScore)}</span>
                          {lastAnalysis.skinAge ? <> · skin age ~<span className="font-bold">{lastAnalysis.skinAge.estimate}</span></> : null}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-muted-foreground mt-1.5 max-w-[260px] mx-auto">
                      Run a face scan first — I'll personalise every answer to your real concerns.
                    </div>
                  )}
                </div>
              )}

              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap break-words overflow-wrap-anywhere shadow-sm ${
                      m.role === "user"
                        ? "bg-gradient-to-br from-primary to-fuchsia-600 text-primary-foreground rounded-br-md"
                        : "bg-card border border-border/60 text-foreground rounded-bl-md"
                    }`}
                    style={{ wordBreak: "break-word", overflowWrap: "anywhere" }}
                  >
                    {m.text || (streaming && i === messages.length - 1 ? <Loader2 className="w-4 h-4 animate-spin" /> : null)}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>

          {messages.length === 0 && (
            <div className="px-3 pb-2 flex flex-wrap gap-1.5 shrink-0">
              {quickPromptsFor(lastAnalysis).map((p) => (
                <button
                  key={p}
                  onClick={() => send(p)}
                  className="text-xs px-3 py-1.5 rounded-full border-2 border-border bg-card hover:border-primary/40 hover:bg-primary/5 active:scale-95 transition font-medium"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <div className="p-2.5 sm:p-3 border-t border-border/60 flex gap-2 shrink-0 bg-card">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder="Ask about your skin…"
              className="min-h-[44px] max-h-[88px] resize-none text-sm rounded-2xl border-2 focus-visible:border-primary/60"
              rows={1}
            />
            <Button
              size="icon-lg"
              onClick={() => send()}
              disabled={!input.trim() || streaming}
              aria-label="Send message"
              className="shrink-0 bg-gradient-to-br from-primary via-fuchsia-500 to-amber-500 hover:opacity-95 shadow-lg shadow-primary/30"
            >
              {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </Card>
      )}
    </>
  )
}
