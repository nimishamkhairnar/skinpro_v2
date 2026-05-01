import { NextRequest, NextResponse } from "next/server"

const ML_SERVER_URL = process.env.ML_SERVER_URL || "http://127.0.0.1:5001"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const message = (body?.message || "").toString().trim()
    const lastAnalysis = body?.lastAnalysis ?? body?.last_analysis ?? null
    const rawHistory = Array.isArray(body?.history) ? body.history : []
    // Keep only role+text, cap at last 10 turns, trim each to 2000 chars
    const history = rawHistory
      .slice(-10)
      .map((m: any) => ({
        role: String(m?.role || "").toLowerCase(),
        text: String(m?.text || m?.content || "").slice(0, 2000),
      }))
      .filter((m: any) => (m.role === "user" || m.role === "assistant") && m.text)
    const stream = body?.stream !== false

    if (!message) {
      return NextResponse.json({ success: false, error: "empty message" }, { status: 400 })
    }

    const upstream = await fetch(`${ML_SERVER_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, last_analysis: lastAnalysis, history, stream }),
    })

    if (!stream) {
      const j = await upstream.json()
      return NextResponse.json(j)
    }

    // Pipe SSE stream straight through to the browser
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || "proxy error" }, { status: 500 })
  }
}
