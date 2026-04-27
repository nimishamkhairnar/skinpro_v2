import { NextRequest, NextResponse } from "next/server"
import { updateUser, getUser, publicUser, Plan } from "@/lib/user-store"

const VALID: Plan[] = ["free", "pro", "premium"]

export async function POST(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value
  if (!token) return NextResponse.json({ error: "Not signed in" }, { status: 401 })
  let decoded: any
  try {
    decoded = JSON.parse(Buffer.from(token, "base64").toString())
  } catch {
    return NextResponse.json({ error: "Bad token" }, { status: 401 })
  }
  if (decoded.exp < Date.now()) return NextResponse.json({ error: "Token expired" }, { status: 401 })

  const { plan } = await request.json()
  if (!VALID.includes(plan)) return NextResponse.json({ error: "Invalid plan" }, { status: 400 })

  const u = updateUser(decoded.email, { plan })
  if (!u) return NextResponse.json({ error: "Account not found" }, { status: 404 })

  // Refresh the auth cookie so the new plan is reflected on next /me check.
  const newToken = Buffer.from(
    JSON.stringify({
      email: u.email,
      role: u.role,
      name: u.name,
      plan: u.plan,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    })
  ).toString("base64")
  const res = NextResponse.json({ success: true, user: publicUser(u) })
  res.cookies.set("auth-token", newToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 7 * 86400,
    path: "/",
  })
  return res
}
