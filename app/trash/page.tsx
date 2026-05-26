import { redirect } from "next/navigation"
import { TrashApp } from "@/components/notion/trash-app"
import { getSession } from "@/lib/auth/require-auth"
import { getPage, listPages, listTrashedPages } from "@/lib/repositories/page-repository"
import type { PageDTO } from "@/lib/types/notion"

export default async function TrashPage() {
  const session = await getSession()
  if (!session) {
    redirect("/login")
  }

  const [summaries, trashItems] = await Promise.all([
    listPages(session.user.id),
    listTrashedPages(session.user.id),
  ])

  const pages: PageDTO[] = await Promise.all(
    summaries.map(async (summary) => {
      const page = await getPage(session.user.id, summary.id)
      return page ?? { ...summary, blocks: [] }
    })
  )

  return (
    <TrashApp
      initialPages={pages}
      initialTrashItems={trashItems}
      userEmail={session.user.email}
    />
  )
}
