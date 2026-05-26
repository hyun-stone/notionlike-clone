"use client"

// 휴지통 화면 — 사이드바 + 휴지통 목록

import { useEffect, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { LogoutButton } from "@/components/auth/logout-button"
import { Sidebar } from "@/components/notion/sidebar"
import { TrashView } from "@/components/notion/trash-view"
import {
  createPageAction,
  duplicatePageAction,
  emptyTrashAction,
  getTrashedPagesAction,
  permanentlyDeletePageAction,
  restorePageAction,
  trashPageAction,
  updatePageAction,
} from "@/app/actions/pages"
import type { PageDTO, PageSummaryDTO, TrashedPageDTO } from "@/lib/types/notion"

interface TrashAppProps {
  initialPages: PageDTO[]
  initialTrashItems: TrashedPageDTO[]
  userEmail: string
}

export function TrashApp({
  initialPages,
  initialTrashItems,
  userEmail,
}: TrashAppProps) {
  const router = useRouter()
  const [pages, setPages] = useState<PageDTO[]>(initialPages)
  const [trashItems, setTrashItems] = useState<TrashedPageDTO[]>(initialTrashItems)
  const [isPending, startTransition] = useTransition()

  const sidebarPages: PageSummaryDTO[] = pages.map(({ blocks: _blocks, ...rest }) => rest)

  // 다른 화면에서 휴지통 이동 후 진입 시 최신 목록 동기화
  useEffect(() => {
    let cancelled = false
    getTrashedPagesAction()
      .then((items) => {
        if (!cancelled) setTrashItems(items)
      })
      .catch((error) => {
        console.error("휴지통 목록 불러오기 실패:", error)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleAddPage = async () => {
    try {
      await createPageAction()
      router.push("/")
      router.refresh()
    } catch (error) {
      console.error("페이지 생성 실패:", error)
    }
  }

  const handleAddSubPage = async (parentId: string) => {
    try {
      await createPageAction(parentId)
      router.push("/")
      router.refresh()
    } catch (error) {
      console.error("하위 페이지 생성 실패:", error)
    }
  }

  const handleRenamePage = (id: string, title: string) => {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, title } : p)))
    startTransition(async () => {
      try {
        await updatePageAction(id, { title })
        router.refresh()
      } catch (error) {
        console.error("이름 변경 실패:", error)
      }
    })
  }

  const handleDuplicatePage = async (id: string) => {
    try {
      await duplicatePageAction(id)
      router.push("/")
      router.refresh()
    } catch (error) {
      console.error("페이지 복제 실패:", error)
    }
  }

  const handleTrashPage = async (id: string) => {
    try {
      const { removedPageIds, trashedItems } = await trashPageAction(id)
      setPages((prev) => prev.filter((p) => !removedPageIds.includes(p.id)))
      setTrashItems(trashedItems)
      router.refresh()
    } catch (error) {
      console.error("휴지통 이동 실패:", error)
    }
  }

  const handleRestore = async (id: string) => {
    try {
      const { restoredPages, trashedItems } = await restorePageAction(id)
      setTrashItems(trashedItems)
      setPages((prev) => {
        const existingIds = new Set(prev.map((page) => page.id))
        const next = [...prev]
        for (const page of restoredPages) {
          if (!existingIds.has(page.id)) next.push(page)
        }
        return next
      })
      router.refresh()
    } catch (error) {
      console.error("복원 실패:", error)
    }
  }

  const handlePermanentDelete = async (id: string) => {
    try {
      const trashedItems = await permanentlyDeletePageAction(id)
      setTrashItems(trashedItems)
      router.refresh()
    } catch (error) {
      console.error("영구 삭제 실패:", error)
    }
  }

  const handleEmptyTrash = async () => {
    try {
      const trashedItems = await emptyTrashAction()
      setTrashItems(trashedItems)
      router.refresh()
    } catch (error) {
      console.error("휴지통 비우기 실패:", error)
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-end border-b border-border px-4 py-2 shrink-0">
        <LogoutButton email={userEmail} />
      </header>
      <div className="flex flex-1 min-h-0">
        <Sidebar
          pages={sidebarPages}
          selectedPageId={null}
          totalPageCount={pages.length}
          activeView="trash"
          onSelectPage={() => {
            router.push("/")
            router.refresh()
          }}
          onAddPage={handleAddPage}
          onAddSubPage={handleAddSubPage}
          onRenamePage={handleRenamePage}
          onDuplicatePage={handleDuplicatePage}
          onDeletePage={handleTrashPage}
          workspaceName="내 워크스페이스"
        />
        <TrashView
          items={trashItems}
          isPending={isPending}
          onRestore={handleRestore}
          onPermanentDelete={handlePermanentDelete}
          onEmptyTrash={handleEmptyTrash}
        />
      </div>
    </div>
  )
}
