// flat 페이지 목록 → 트리 구조 변환

import type { PageSummaryDTO } from "@/lib/types/notion"

export function buildPageTree(pages: PageSummaryDTO[]): PageSummaryDTO[] {
  const map = new Map<string, PageSummaryDTO>()

  for (const page of pages) {
    map.set(page.id, { ...page, children: [] })
  }

  const roots: PageSummaryDTO[] = []

  for (const page of pages) {
    const node = map.get(page.id)!
    if (page.parentId && map.has(page.parentId)) {
      map.get(page.parentId)!.children!.push(node)
    } else {
      roots.push(node)
    }
  }

  const sortNodes = (nodes: PageSummaryDTO[]) => {
    nodes.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    for (const node of nodes) {
      if (node.children?.length) sortNodes(node.children)
    }
  }

  sortNodes(roots)
  return roots
}

// 사이드바 표시 순서(깊이 우선)로 flat 목록 생성
export function flattenPageTree(pages: PageSummaryDTO[]): PageSummaryDTO[] {
  const result: PageSummaryDTO[] = []

  const walk = (nodes: PageSummaryDTO[]) => {
    for (const node of nodes) {
      result.push(node)
      if (node.children?.length) walk(node.children)
    }
  }

  walk(buildPageTree(pages))
  return result
}

// 휴지통 이동 후 선택할 페이지 — 사이드바에서 직전 항목 우선
export function pickPageIdAfterRemoval(
  pages: PageSummaryDTO[],
  removedPageIds: string[],
  currentSelectedId: string | null
): string | null {
  if (!currentSelectedId || !removedPageIds.includes(currentSelectedId)) {
    return currentSelectedId
  }

  const removed = new Set(removedPageIds)
  const ordered = flattenPageTree(pages)
  const trashedIndex = ordered.findIndex((page) => page.id === currentSelectedId)
  if (trashedIndex === -1) {
    const remaining = ordered.filter((page) => !removed.has(page.id))
    return remaining[0]?.id ?? null
  }

  // 직전 페이지 → 없으면 다음 페이지 → 없으면 null
  for (let i = trashedIndex - 1; i >= 0; i--) {
    if (!removed.has(ordered[i].id)) return ordered[i].id
  }
  for (let i = trashedIndex + 1; i < ordered.length; i++) {
    if (!removed.has(ordered[i].id)) return ordered[i].id
  }
  return null
}
