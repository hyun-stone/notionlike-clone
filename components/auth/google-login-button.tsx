"use client"

// Google OAuth 로그인 버튼

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"

export function GoogleLoginButton() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGoogleLogin = async () => {
    setPending(true)
    setError(null)

    try {
      const supabase = createClient()
      const redirectTo = `${window.location.origin}/auth/callback`

      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      })

      if (authError) {
        setError(authError.message)
        setPending(false)
      }
    } catch {
      setError("로그인에 실패했습니다.")
      setPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <Button
        type="button"
        className="w-full"
        disabled={pending}
        onClick={handleGoogleLogin}
      >
        {pending ? "Google로 이동 중..." : "Google로 계속하기"}
      </Button>
      {error && <p className="text-sm text-destructive text-center">{error}</p>}
    </div>
  )
}
