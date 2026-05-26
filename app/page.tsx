import { redirect } from "next/navigation"
import { NotionApp } from "@/components/notion/notion-app"
import { getSession } from "@/lib/auth/require-auth"
import { getPage, listPages } from "@/lib/repositories/page-repository"
import type { PageDTO } from "@/lib/types/notion"

export default async function Home() {
  const session = await getSession()
  if (!session) {
    redirect("/login")
  }

  const summaries = await listPages(session.user.id)

  const pages: PageDTO[] = await Promise.all(
    summaries.map(async (summary) => {
      const page = await getPage(session.user.id, summary.id)
      return page ?? { ...summary, blocks: [] }
    })
  )

  return <NotionApp initialPages={pages} userEmail={session.user.email} />
}
