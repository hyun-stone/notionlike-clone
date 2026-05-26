import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { ensureUserHasPages } from "@/lib/repositories/page-repository"

// OAuth 콜백 — code → session 교환 + 첫 로그인 시 기본 페이지 생성
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/"

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        await ensureUserHasPages(user.id)
      }

      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`)
}
