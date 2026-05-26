"use server"

// 인증 Server Actions

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export async function signOutAction(): Promise<void> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/login")
}
