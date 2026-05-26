"use client"

// 사이드바 페이지 행 — Notion 스타일 hover 액션 + ⋯ 메뉴

import { useEffect, useRef, useState } from "react"
import {
  ChevronDown,
  ChevronRight,
  Copy,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { PageSummaryDTO } from "@/lib/types/notion"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

interface PageSidebarItemProps {
  page: PageSummaryDTO
  depth?: number
  isSelected: boolean
  isExpanded: boolean
  canDelete: boolean
  scrollIntoView?: boolean
  onSelect: () => void
  onToggleExpand: () => void
  onAddSubPage: () => void
  onRename: (title: string) => void
  onDuplicate: () => void
  onDelete: () => void
  onScrolledIntoView?: () => void
}

export function PageSidebarItem({
  page,
  depth = 0,
  isSelected,
  isExpanded,
  canDelete,
  scrollIntoView = false,
  onSelect,
  onToggleExpand,
  onAddSubPage,
  onRename,
  onDuplicate,
  onDelete,
  onScrolledIntoView,
}: PageSidebarItemProps) {
  const rowRef = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [isRenaming, setIsRenaming] = useState(false)
  const [renameValue, setRenameValue] = useState(page.title)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const renameInputRef = useRef<HTMLInputElement>(null)

  const hasChildren = page.children && page.children.length > 0
  const displayTitle = page.title.trim() || "제목 없음"

  useEffect(() => {
    if (isRenaming) {
      renameInputRef.current?.focus()
      renameInputRef.current?.select()
    }
  }, [isRenaming])

  useEffect(() => {
    if (!isRenaming) {
      setRenameValue(page.title)
    }
  }, [page.title, isRenaming])

  // 새 페이지 생성 후 사이드바에서 해당 항목으로 스크롤
  useEffect(() => {
    if (!scrollIntoView || !rowRef.current) return
    rowRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" })
    onScrolledIntoView?.()
  }, [scrollIntoView, onScrolledIntoView])

  const commitRename = () => {
    const trimmed = renameValue.trim()
    onRename(trimmed)
    setIsRenaming(false)
  }

  const cancelRename = () => {
    setRenameValue(page.title)
    setIsRenaming(false)
  }

  const handleDeleteConfirm = () => {
    setShowDeleteDialog(false)
    setMenuOpen(false)
    onDelete()
  }

  return (
    <>
      <div
        ref={rowRef}
        className={cn(
          "group flex items-center gap-1 px-2 py-1 mx-1 rounded-sm cursor-pointer text-sm",
          "hover:bg-sidebar-accent transition-colors",
          (isSelected || menuOpen) && "bg-sidebar-accent"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => {
          if (!isRenaming) onSelect()
        }}
      >
        {hasChildren ? (
          <button
            type="button"
            className="p-0.5 rounded hover:bg-sidebar-border shrink-0"
            onClick={(e) => {
              e.stopPropagation()
              onToggleExpand()
            }}
            aria-label={isExpanded ? "접기" : "펼치기"}
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
            )}
          </button>
        ) : (
          <div className="w-4 shrink-0" />
        )}

        <span className="text-base shrink-0">{page.icon || "📄"}</span>

        {isRenaming ? (
          <input
            ref={renameInputRef}
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              e.stopPropagation()
              if (e.key === "Enter") {
                e.preventDefault()
                commitRename()
              } else if (e.key === "Escape") {
                e.preventDefault()
                cancelRename()
              }
            }}
            onBlur={commitRename}
            className="flex-1 min-w-0 bg-background border border-border rounded px-1 py-0 text-sm text-sidebar-foreground outline-none focus:ring-1 focus:ring-ring"
          />
        ) : (
          <span className="flex-1 truncate text-sidebar-foreground">{displayTitle}</span>
        )}

        {/* hover 시 + / ⋯ — Notion 순서: + 먼저, ⋯ 나중 */}
        {!isRenaming && (
          <div
            className={cn(
              "flex items-center gap-0.5 shrink-0",
              menuOpen ? "opacity-100" : "opacity-0 group-hover:opacity-100"
            )}
          >
            <button
              type="button"
              className="p-1 rounded hover:bg-sidebar-border"
              title="하위 페이지 추가"
              onClick={(e) => {
                e.stopPropagation()
                onAddSubPage()
              }}
            >
              <Plus className="h-3 w-3 text-muted-foreground" />
            </button>

            <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="p-1 rounded hover:bg-sidebar-border"
                  title="더 보기"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreHorizontal className="h-3 w-3 text-muted-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" side="bottom" className="w-48">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    onSelect()
                    setIsRenaming(true)
                  }}
                >
                  <Pencil className="h-4 w-4" />
                  이름 바꾸기
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    onDuplicate()
                  }}
                >
                  <Copy className="h-4 w-4" />
                  복제
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  disabled={!canDelete}
                  onClick={(e) => {
                    e.stopPropagation()
                    setMenuOpen(false)
                    setShowDeleteDialog(true)
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                  휴지통으로 이동
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>휴지통으로 이동할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{displayTitle}&quot; 페이지가 휴지통으로 이동합니다. 30일 후
              자동으로 영구 삭제되며, 휴지통에서 복원할 수 있습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm}>
              휴지통으로 이동
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
