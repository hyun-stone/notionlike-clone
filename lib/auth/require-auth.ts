// 서버 컴포넌트/Action용 인증 헬퍼

import { createClient } from "@/lib/supabase/server"
import type { AuthSession, AuthUser } from "@/lib/auth/types"

function toAuthUser(user: {
  id: string
  email?: string | null
  user_metadata?: Record<string, unknown>
}): AuthUser {
  const metadata = user.user_metadata ?? {}
  const name =
    (typeof metadata.full_name === "string" && metadata.full_name) ||
    (typeof metadata.name === "string" && metadata.name) ||
    null

  return {
    id: user.id,
    email: user.email ?? "",
    name,
  }
}

export async function getSession(): Promise<AuthSession | null> {
  const supabase = await createClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null

  return { user: toAuthUser(user) }
}

export async function requireAuth(): Promise<AuthSession> {
  const session = await getSession()
  if (!session) {
    throw new Error("UNAUTHORIZED")
  }
  return session
}
