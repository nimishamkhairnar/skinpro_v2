import { NextRequest, NextResponse } from "next/server"
import { getUser, publicUser } from "@/lib/user-store"

export async function GET(request: NextRequest) {
  const token = request.cookies.get("auth-token")?.value

  if (!token) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  try {
    const decoded = JSON.parse(Buffer.from(token, "base64").toString())

    if (decoded.exp < Date.now()) {
      const response = NextResponse.json({ authenticated: false, error: "Token expired" }, { status: 401 })
      response.cookies.set("auth-token", "", { maxAge: 0, path: "/" })
      return response
    }

    // Always look up live record so plan/role/disabled stay fresh.
    const live = getUser(decoded.email)
    if (!live || live.disabled) {
      const response = NextResponse.json({ authenticated: false }, { status: 401 })
      response.cookies.set("auth-token", "", { maxAge: 0, path: "/" })
      return response
    }

    return NextResponse.json({ authenticated: true, user: publicUser(live) })
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
}
