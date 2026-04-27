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
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 rounded-full shadow-2xl bg-gradient-to-br from-blue-600 to-emerald-500 text-white px-5 py-3 flex items-center gap-2 hover:scale-105 transition"
        >
          <Stethoscope className="w-5 h-5" />
          <span className="font-semibold">Ask AI Doctor</span>
        </button>
      )}

      {open && (
        <Card
          className="fixed z-50 flex flex-col shadow-2xl border-2 overflow-hidden bg-card
                     inset-x-2 bottom-20 top-2 rounded-2xl
                     sm:inset-auto sm:bottom-6 sm:right-6 sm:top-auto sm:left-auto
                     sm:w-[380px] sm:h-[600px] sm:max-h-[calc(100vh-3rem)] sm:rounded-xl"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="flex items-center justify-between p-3 sm:p-4 border-b bg-gradient-to-r from-blue-600 to-emerald-500 text-white shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center">
                <Stethoscope className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm">SkinInsight AI Doctor</div>
                <div className="text-xs opacity-90 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
                  {lastAnalysis ? "Reading your scan" : "Online"}
                </div>
              </div>
            </div>
            <button onClick={() => setOpen(false)} className="p-1 hover:bg-white/20 rounded">
              <X className="w-5 h-5" />
            </button>
          </div>

          <ScrollArea className="flex-1 min-h-0 px-3 py-3 sm:p-4">
            <div ref={scrollRef} className="space-y-3">
              {messages.length === 0 && (
                <div className="text-center text-sm text-muted-foreground py-6">
                  <Sparkles className="w-6 h-6 mx-auto mb-2 text-primary" />
                  <div className="font-medium">Hi! I'm your AI skincare assistant.</div>
                  {lastAnalysis ? (
                    <>
                      <div className="text-xs mt-1">
                        I'm reading your latest scan, so my advice is tailored to your skin.
                      </div>
                      <div className="mt-3 mx-auto max-w-[260px] rounded-lg border bg-muted/40 p-2.5 text-left">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">From your scan</div>
                        <div className="text-xs text-foreground">
                          <span className="font-semibold">{lastAnalysis.skinType?.label}</span> skin · overall <span className="font-semibold">{Math.round(lastAnalysis.overallScore)}/100</span>
                          {lastAnalysis.skinAge ? <> · age ~<span className="font-semibold">{lastAnalysis.skinAge.estimate}</span></> : null}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-xs mt-1">
                      Run a face scan first and I'll personalize every answer to your skin.
                    </div>
                  )}
                </div>
              )}

              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap break-words overflow-wrap-anywhere ${
                      m.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-foreground"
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
                  className="text-xs px-2.5 py-1 rounded-full border hover:bg-muted transition"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <div className="p-2.5 sm:p-3 border-t flex gap-2 shrink-0 bg-card">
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
              className="min-h-[40px] max-h-[88px] resize-none text-sm"
              rows={1}
            />
            <Button size="icon" onClick={() => send()} disabled={!input.trim() || streaming} className="shrink-0">
              {streaming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
          <div className="px-3 pb-2 text-[10px] text-muted-foreground text-center shrink-0">
            AI assistant · not a substitute for a dermatologist
          </div>
        </Card>
      )}
    </>
  )
}
