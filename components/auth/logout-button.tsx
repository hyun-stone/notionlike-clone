"use client"

// 로그아웃 버튼

import { signOutAction } from "@/app/actions/auth"
import { Button } from "@/components/ui/button"

interface LogoutButtonProps {
  email: string
}

export function LogoutButton({ email }: LogoutButtonProps) {
  return (
    <form action={signOutAction} className="flex items-center gap-3">
      <span className="text-sm text-muted-foreground truncate max-w-[200px]">
        {email}
      </span>
      <Button type="submit" variant="outline" size="sm">
        로그아웃
      </Button>
    </form>
  )
}
