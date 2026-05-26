// 라우트 보호 proxy — Supabase 세션 refresh (Next.js 16)

import type { NextRequest } from "next/server"
import { updateSession } from "@/lib/supabase/proxy"

export async function proxy(request: NextRequest) {
  return updateSession(request)
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon|.*\\.png$|.*\\.svg$).*)"],
}
