"use server"

// 페이지/블록 CRUD + 휴지통 Server Actions

import { revalidatePath } from "next/cache"
import { requireAuth } from "@/lib/auth/require-auth"
import {
  createPage,
  duplicatePage,
  emptyTrash,
  getPage,
  listPages,
  listTrashedPages,
  movePageToTrash,
  permanentlyDeletePage,
  replaceBlocks,
  restorePage,
  updatePage,
} from "@/lib/repositories/page-repository"
import type { BlockDTO, PageDTO, PageSummaryDTO, TrashedPageDTO } from "@/lib/types/notion"

function handleAuthError(error: unknown): never {
  if (error instanceof Error && error.message === "UNAUTHORIZED") {
    throw new Error("UNAUTHORIZED")
  }
  if (error instanceof Error && error.message === "FORBIDDEN") {
    throw new Error("FORBIDDEN")
  }
  throw error
}

function revalidateWorkspace() {
  revalidatePath("/")
  revalidatePath("/trash")
}

async function loadPagesByIds(userId: string, pageIds: string[]): Promise<PageDTO[]> {
  const pages = await Promise.all(pageIds.map((id) => getPage(userId, id)))
  return pages.filter((page): page is PageDTO => page !== null)
}

export type TrashMutationResult = {
  removedPageIds: string[]
  trashedItems: TrashedPageDTO[]
}

export type RestoreMutationResult = {
  restoredPages: PageDTO[]
  trashedItems: TrashedPageDTO[]
}

export async function getPagesAction(): Promise<PageSummaryDTO[]> {
  try {
    const session = await requireAuth()
    return listPages(session.user.id)
  } catch (error) {
    handleAuthError(error)
  }
}

export async function getTrashedPagesAction(): Promise<TrashedPageDTO[]> {
  try {
    const session = await requireAuth()
    return listTrashedPages(session.user.id)
  } catch (error) {
    handleAuthError(error)
  }
}

export async function getPageAction(pageId: string): Promise<PageDTO | null> {
  try {
    const session = await requireAuth()
    return getPage(session.user.id, pageId)
  } catch (error) {
    handleAuthError(error)
  }
}

export async function createPageAction(
  parentId?: string | null
): Promise<PageDTO> {
  try {
    const session = await requireAuth()
    const page = await createPage(session.user.id, { parentId: parentId ?? null })
    // 클라이언트가 pages/selectedPageId를 직접 갱신 — revalidate 시 선택 상태가 초기화됨
    return page
  } catch (error) {
    handleAuthError(error)
  }
}

export async function duplicatePageAction(pageId: string): Promise<PageDTO> {
  try {
    const session = await requireAuth()
    const page = await duplicatePage(session.user.id, pageId)
    // 복제 후에도 클라이언트가 선택 상태를 유지
    return page
  } catch (error) {
    handleAuthError(error)
  }
}

export async function updatePageAction(
  pageId: string,
  data: { title?: string; icon?: string }
): Promise<void> {
  try {
    const session = await requireAuth()
    await updatePage(session.user.id, pageId, data)
    revalidateWorkspace()
  } catch (error) {
    handleAuthError(error)
  }
}

export async function trashPageAction(pageId: string): Promise<TrashMutationResult> {
  try {
    const session = await requireAuth()
    const removedPageIds = await movePageToTrash(session.user.id, pageId)
    revalidateWorkspace()
    return {
      removedPageIds,
      trashedItems: await listTrashedPages(session.user.id),
    }
  } catch (error) {
    handleAuthError(error)
  }
}

export async function restorePageAction(
  pageId: string
): Promise<RestoreMutationResult> {
  try {
    const session = await requireAuth()
    const restoredPageIds = await restorePage(session.user.id, pageId)
    revalidateWorkspace()
    return {
      restoredPages: await loadPagesByIds(session.user.id, restoredPageIds),
      trashedItems: await listTrashedPages(session.user.id),
    }
  } catch (error) {
    handleAuthError(error)
  }
}

export async function permanentlyDeletePageAction(
  pageId: string
): Promise<TrashedPageDTO[]> {
  try {
    const session = await requireAuth()
    await permanentlyDeletePage(session.user.id, pageId)
    revalidateWorkspace()
    return listTrashedPages(session.user.id)
  } catch (error) {
    handleAuthError(error)
  }
}

export async function emptyTrashAction(): Promise<TrashedPageDTO[]> {
  try {
    const session = await requireAuth()
    await emptyTrash(session.user.id)
    revalidateWorkspace()
    return listTrashedPages(session.user.id)
  } catch (error) {
    handleAuthError(error)
  }
}

export async function saveBlocksAction(
  pageId: string,
  blocks: BlockDTO[]
): Promise<void> {
  try {
    const session = await requireAuth()
    await replaceBlocks(session.user.id, pageId, blocks)
    revalidateWorkspace()
  } catch (error) {
    handleAuthError(error)
  }
}
