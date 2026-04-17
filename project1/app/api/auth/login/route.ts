import { NextRequest, NextResponse } from "next/server"

// Simple hardcoded credentials for demo — in production use a database + hashed passwords
const ADMIN_EMAIL = "admin@skininsight.com"
const ADMIN_PASSWORD = "admin123"

const USER_ACCOUNTS: Record<string, { password: string; name: string; role: string }> = {
  "admin@skininsight.com": { password: "admin123", name: "Admin", role: "admin" },
  "user@skininsight.com": { password: "user123", name: "User", role: "user" },
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      )
    }

    const account = USER_ACCOUNTS[email.toLowerCase()]

    if (!account || account.password !== password) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      )
    }

    const token = Buffer.from(
      JSON.stringify({ email: email.toLowerCase(), role: account.role, name: account.name, exp: Date.now() + 24 * 60 * 60 * 1000 })
    ).toString("base64")

    const response = NextResponse.json({
      success: true,
      user: { email: email.toLowerCase(), name: account.name, role: account.role },
    })

    response.cookies.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 86400,
      path: "/",
    })

    return response
  } catch {
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
