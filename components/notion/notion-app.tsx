"use client"

// NotionApp — DB 연동 + debounced 저장

import { useCallback, useEffect, useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { LogoutButton } from "@/components/auth/logout-button"
import { Sidebar } from "@/components/notion/sidebar"
import { PageEditor } from "@/components/notion/page-editor"
import {
  createPageAction,
  duplicatePageAction,
  getPageAction,
  getPagesAction,
  trashPageAction,
  saveBlocksAction,
  updatePageAction,
} from "@/app/actions/pages"
import type { BlockDTO, PageDTO, PageSummaryDTO } from "@/lib/types/notion"
import { pickPageIdAfterRemoval } from "@/lib/utils/page-tree"

interface NotionAppProps {
  initialPages: PageDTO[]
  userEmail: string
}

const SAVE_DEBOUNCE_MS = 400

export function NotionApp({ initialPages, userEmail }: NotionAppProps) {
  const router = useRouter()
  const [pages, setPages] = useState<PageDTO[]>(initialPages)
  const [selectedPageId, setSelectedPageId] = useState<string | null>(
    initialPages[0]?.id ?? null
  )
  const [focusPageId, setFocusPageId] = useState<string | null>(null)
  const [scrollToPageId, setScrollToPageId] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const metaTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const selectedPage = pages.find((p) => p.id === selectedPageId)

  const sidebarPages: PageSummaryDTO[] = pages.map(({ blocks: _blocks, ...rest }) => rest)

  const scheduleBlockSave = useCallback((pageId: string, blocks: BlockDTO[]) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      startTransition(async () => {
        try {
          await saveBlocksAction(pageId, blocks)
        } catch (error) {
          console.error("블록 저장 실패:", error)
        }
      })
    }, SAVE_DEBOUNCE_MS)
  }, [])

  const scheduleMetaSave = useCallback(
    (pageId: string, data: { title?: string; icon?: string }) => {
      if (metaTimerRef.current) clearTimeout(metaTimerRef.current)
      metaTimerRef.current = setTimeout(() => {
        startTransition(async () => {
          try {
            await updatePageAction(pageId, data)
          } catch (error) {
            console.error("페이지 메타 저장 실패:", error)
          }
        })
      }, SAVE_DEBOUNCE_MS)
    },
    []
  )

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
      if (metaTimerRef.current) clearTimeout(metaTimerRef.current)
    }
  }, [])

  // 휴지통 복원 후 홈 진입 시 사이드바 목록 동기화
  useEffect(() => {
    let cancelled = false

    async function syncActivePages() {
      try {
        const summaries = await getPagesAction()
        const serverPages = await Promise.all(
          summaries.map(async (summary) => {
            const page = await getPageAction(summary.id)
            return page ?? { ...summary, blocks: [] }
          })
        )
        if (cancelled) return

        setPages((prev) => {
          const prevById = new Map(prev.map((page) => [page.id, page]))
          return serverPages.map((page) => {
            const existing = prevById.get(page.id)
            return existing ? { ...page, blocks: existing.blocks } : page
          })
        })
        setSelectedPageId((prev) =>
          prev && serverPages.some((page) => page.id === prev)
            ? prev
            : serverPages[0]?.id ?? null
        )
      } catch (error) {
        console.error("페이지 목록 동기화 실패:", error)
      }
    }

    void syncActivePages()
    return () => {
      cancelled = true
    }
  }, [])

  const selectPage = (pageId: string, options?: { focusTitle?: boolean; scrollSidebar?: boolean }) => {
    setSelectedPageId(pageId)
    if (options?.focusTitle) setFocusPageId(pageId)
    if (options?.scrollSidebar) setScrollToPageId(pageId)
  }

  const handleAddPage = async () => {
    try {
      const newPage = await createPageAction()
      setPages((prev) => [...prev, newPage])
      selectPage(newPage.id, { focusTitle: true, scrollSidebar: true })
    } catch (error) {
      console.error("페이지 생성 실패:", error)
    }
  }

  const handleAddSubPage = async (parentId: string) => {
    try {
      const newPage = await createPageAction(parentId)
      setPages((prev) => [...prev, newPage])
      selectPage(newPage.id, { focusTitle: true, scrollSidebar: true })
    } catch (error) {
      console.error("하위 페이지 생성 실패:", error)
    }
  }

  const handleRenamePage = (id: string, title: string) => {
    setPages((prev) =>
      prev.map((p) => (p.id === id ? { ...p, title } : p))
    )
    scheduleMetaSave(id, { title })
    if (selectedPageId === id) {
      // 에디터 제목과 동기화는 selectedPage state로 자동 반영
    }
  }

  const handleDuplicatePage = async (id: string) => {
    try {
      const duplicated = await duplicatePageAction(id)
      setPages((prev) => [...prev, duplicated])
      selectPage(duplicated.id, { focusTitle: true, scrollSidebar: true })
    } catch (error) {
      console.error("페이지 복제 실패:", error)
    }
  }

  const handleTrashPage = async (id: string) => {
    if (pages.length <= 1) return

    try {
      const { removedPageIds } = await trashPageAction(id)
      const nextSelectedId = pickPageIdAfterRemoval(
        sidebarPages,
        removedPageIds,
        selectedPageId
      )

      setPages((prev) => prev.filter((p) => !removedPageIds.includes(p.id)))
      if (selectedPageId && removedPageIds.includes(selectedPageId)) {
        setSelectedPageId(nextSelectedId)
      }
      router.refresh()
    } catch (error) {
      console.error("휴지통 이동 실패:", error)
    }
  }

  const handleTitleChange = (title: string) => {
    if (!selectedPageId) return
    setPages((prev) =>
      prev.map((p) => (p.id === selectedPageId ? { ...p, title } : p))
    )
    scheduleMetaSave(selectedPageId, { title })
  }

  const handleIconChange = (icon: string) => {
    if (!selectedPageId) return
    setPages((prev) =>
      prev.map((p) => (p.id === selectedPageId ? { ...p, icon } : p))
    )
    scheduleMetaSave(selectedPageId, { icon })
  }

  const handleBlocksChange = (blocks: BlockDTO[]) => {
    if (!selectedPageId) return
    setPages((prev) =>
      prev.map((p) => (p.id === selectedPageId ? { ...p, blocks } : p))
    )
    scheduleBlockSave(selectedPageId, blocks)
  }

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-center justify-end border-b border-border px-4 py-2 shrink-0">
        <LogoutButton email={userEmail} />
      </header>
      <div className="flex flex-1 min-h-0">
        <Sidebar
          pages={sidebarPages}
          selectedPageId={selectedPageId}
          totalPageCount={pages.length}
          scrollToPageId={scrollToPageId}
          onSelectPage={setSelectedPageId}
          onAddPage={handleAddPage}
          onAddSubPage={handleAddSubPage}
          onRenamePage={handleRenamePage}
          onDuplicatePage={handleDuplicatePage}
          onDeletePage={handleTrashPage}
          onPageScrolled={() => setScrollToPageId(null)}
          activeView="workspace"
          workspaceName="내 워크스페이스"
        />
        {selectedPage ? (
          <PageEditor
            key={selectedPage.id}
            pageId={selectedPage.id}
            title={selectedPage.title}
            icon={selectedPage.icon}
            blocks={selectedPage.blocks}
            autoFocusTitle={focusPageId === selectedPage.id}
            onTitleFocused={() => {
              if (focusPageId === selectedPage.id) setFocusPageId(null)
            }}
            onTitleChange={handleTitleChange}
            onIconChange={handleIconChange}
            onBlocksChange={handleBlocksChange}
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            페이지를 선택하거나 새 페이지를 만드세요
          </div>
        )}
      </div>
    </div>
  )
}
