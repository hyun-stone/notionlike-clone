"use client"

// 사이드바 — 개인 페이지 트리 + Notion 스타일 페이지 액션

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Search,
  Settings,
  Plus,
  ChevronDown,
  Home,
  Inbox,
  Calendar,
  Trash2,
} from "lucide-react"
import type { PageSummaryDTO } from "@/lib/types/notion"
import { buildPageTree } from "@/lib/utils/page-tree"
import { PageSidebarItem } from "@/components/notion/page-sidebar-item"

interface SidebarProps {
  pages: PageSummaryDTO[]
  selectedPageId: string | null
  totalPageCount: number
  activeView?: "workspace" | "trash"
  scrollToPageId?: string | null
  onSelectPage: (id: string) => void
  onAddPage: () => void
  onAddSubPage: (parentId: string) => void
  onRenamePage: (id: string, title: string) => void
  onDuplicatePage: (id: string) => void
  onDeletePage: (id: string) => void
  onPageScrolled?: () => void
  workspaceName?: string
}

export function Sidebar({
  pages,
  selectedPageId,
  totalPageCount,
  activeView,
  scrollToPageId,
  onSelectPage,
  onAddPage,
  onAddSubPage,
  onRenamePage,
  onDuplicatePage,
  onDeletePage,
  onPageScrolled,
  workspaceName = "My Workspace",
}: SidebarProps) {
  const pathname = usePathname()
  const isTrashView = activeView === "trash" || pathname === "/trash"
  const [expandedPages, setExpandedPages] = useState<Set<string>>(new Set())

  const pageTree = buildPageTree(pages)
  const canDelete = totalPageCount > 1

  const toggleExpand = (id: string) => {
    setExpandedPages((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleAddSubPage = (parentId: string) => {
    setExpandedPages((prev) => new Set([...prev, parentId]))
    onAddSubPage(parentId)
  }

  const hasSelectedDescendant = (
    node: PageSummaryDTO,
    selectedId: string | null
  ): boolean => {
    if (!selectedId || !node.children?.length) return false
    return node.children.some(
      (child) => child.id === selectedId || hasSelectedDescendant(child, selectedId)
    )
  }

  const renderPage = (page: PageSummaryDTO, depth = 0) => {
    const hasChildren = page.children && page.children.length > 0
    const isExpanded =
      expandedPages.has(page.id) ||
      (hasChildren && hasSelectedDescendant(page, selectedPageId))

    return (
      <div key={page.id}>
        <PageSidebarItem
          page={page}
          depth={depth}
          isSelected={selectedPageId === page.id}
          isExpanded={isExpanded}
          canDelete={canDelete}
          scrollIntoView={scrollToPageId === page.id}
          onSelect={() => onSelectPage(page.id)}
          onToggleExpand={() => toggleExpand(page.id)}
          onAddSubPage={() => handleAddSubPage(page.id)}
          onRename={(title) => onRenamePage(page.id, title)}
          onDuplicate={() => onDuplicatePage(page.id)}
          onDelete={() => onDeletePage(page.id)}
          onScrolledIntoView={onPageScrolled}
        />
        {hasChildren && isExpanded && (
          <div>
            {page.children!.map((child) => renderPage(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="w-60 h-full bg-sidebar border-r border-sidebar-border flex flex-col">
      {/* Workspace Header */}
      <div className="p-3 flex items-center justify-between hover:bg-sidebar-accent cursor-pointer">
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 rounded bg-gradient-to-br from-orange-400 to-pink-500 flex items-center justify-center text-white text-xs font-semibold">
            {workspaceName.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-sm text-sidebar-foreground">{workspaceName}</span>
          <ChevronDown className="h-3 w-3 text-muted-foreground" />
        </div>
      </div>

      {/* Search */}
      <div className="px-3 py-1">
        <button type="button" className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-muted-foreground hover:bg-sidebar-accent rounded-sm">
          <Search className="h-4 w-4" />
          <span>검색</span>
          <span className="ml-auto text-xs opacity-50">⌘K</span>
        </button>
      </div>

      {/* Quick Links */}
      <div className="px-1 py-1">
        <button type="button" className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent rounded-sm">
          <Home className="h-4 w-4 text-muted-foreground" />
          <span>홈</span>
        </button>
        <button type="button" className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent rounded-sm">
          <Inbox className="h-4 w-4 text-muted-foreground" />
          <span>받은 편지함</span>
        </button>
        <button type="button" className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent rounded-sm">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span>캘린더</span>
        </button>
      </div>

      {/* Favorites Section */}
      <div className="mt-4">
        <div className="px-3 py-1 text-xs font-medium text-muted-foreground uppercase tracking-wide">
          즐겨찾기
        </div>
      </div>

      {/* Private Section */}
      <div className="mt-4 flex-1 overflow-y-auto">
        <div className="px-3 py-1 flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">개인 페이지</span>
          <button
            type="button"
            className="p-1 rounded hover:bg-sidebar-accent"
            title="새 페이지"
            onClick={onAddPage}
          >
            <Plus className="h-3 w-3 text-muted-foreground" />
          </button>
        </div>
        <div className="mt-1">
          {pageTree.map((page) => renderPage(page))}
        </div>
      </div>

      {/* Bottom Actions */}
      <div className="p-2 border-t border-sidebar-border">
        <button type="button" className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent rounded-sm" onClick={onAddPage}>
          <Plus className="h-4 w-4 text-muted-foreground" />
          <span>새 페이지</span>
        </button>
        <Link
          href="/trash"
          className={`w-full flex items-center gap-2 px-2 py-1.5 text-sm rounded-sm hover:bg-sidebar-accent ${
            isTrashView ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-foreground"
          }`}
        >
          <Trash2 className="h-4 w-4 text-muted-foreground" />
          <span>휴지통</span>
        </Link>
        <button type="button" className="w-full flex items-center gap-2 px-2 py-1.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent rounded-sm">
          <Settings className="h-4 w-4 text-muted-foreground" />
          <span>설정</span>
        </button>
      </div>
    </div>
  )
}
