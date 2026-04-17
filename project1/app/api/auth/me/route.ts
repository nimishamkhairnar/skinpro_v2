import { NextRequest, NextResponse } from "next/server"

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

    return NextResponse.json({
      authenticated: true,
      user: { email: decoded.email, name: decoded.name, role: decoded.role },
    })
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
}
