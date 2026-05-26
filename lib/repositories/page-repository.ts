// 페이지/블록 DB 접근 — Supabase Postgres + RLS

import { createClient } from "@/lib/supabase/server"
import type {
  BlockDTO,
  BlockType,
  PageDTO,
  PageSummaryDTO,
  TrashedPageDTO,
} from "@/lib/types/notion"

const TRASH_RETENTION_DAYS = 30

type PageRow = {
  id: string
  title: string
  icon: string
  user_id: string
  parent_id: string | null
  sort_order: number
  deleted_at: string | null
}

type BlockRow = {
  id: string
  page_id: string
  type: string
  content: string
  checked: boolean
  sort_order: number
}

function toBlockDTO(block: BlockRow): BlockDTO {
  return {
    id: block.id,
    type: block.type as BlockType,
    content: block.content,
    checked: block.checked,
    sortOrder: block.sort_order,
  }
}

function toPageSummary(page: PageRow): PageSummaryDTO {
  return {
    id: page.id,
    title: page.title,
    icon: page.icon,
    parentId: page.parent_id,
    sortOrder: page.sort_order,
  }
}

async function getSupabase() {
  return createClient()
}

async function assertActivePageOwnership(userId: string, pageId: string) {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from("pages")
    .select("id")
    .eq("id", pageId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle()

  if (error) throw error
  if (!data) throw new Error("FORBIDDEN")
}

// 메모리 BFS — 활성 페이지 하위 ID 수집
async function collectActiveDescendantIds(
  userId: string,
  pageId: string
): Promise<string[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from("pages")
    .select("id, parent_id")
    .eq("user_id", userId)
    .is("deleted_at", null)

  if (error) throw error

  const childrenByParent = new Map<string | null, string[]>()
  for (const row of data ?? []) {
    const list = childrenByParent.get(row.parent_id) ?? []
    list.push(row.id)
    childrenByParent.set(row.parent_id, list)
  }

  const ids: string[] = [pageId]
  const queue = [pageId]
  while (queue.length > 0) {
    const id = queue.shift()!
    for (const childId of childrenByParent.get(id) ?? []) {
      ids.push(childId)
      queue.push(childId)
    }
  }
  return ids
}

// 메모리 BFS — 휴지통 페이지 하위 ID 수집
async function collectTrashedDescendantIds(
  userId: string,
  pageId: string
): Promise<string[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from("pages")
    .select("id, parent_id")
    .eq("user_id", userId)
    .not("deleted_at", "is", null)

  if (error) throw error

  const childrenByParent = new Map<string | null, string[]>()
  for (const row of data ?? []) {
    const list = childrenByParent.get(row.parent_id) ?? []
    list.push(row.id)
    childrenByParent.set(row.parent_id, list)
  }

  const ids: string[] = [pageId]
  const queue = [pageId]
  while (queue.length > 0) {
    const id = queue.shift()!
    for (const childId of childrenByParent.get(id) ?? []) {
      ids.push(childId)
      queue.push(childId)
    }
  }
  return ids
}

export async function listPages(userId: string): Promise<PageSummaryDTO[]> {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from("pages")
    .select("id, title, icon, user_id, parent_id, sort_order, deleted_at")
    .eq("user_id", userId)
    .is("deleted_at", null)
    .order("sort_order", { ascending: true })

  if (error) throw error
  return (data ?? []).map(toPageSummary)
}

export async function listTrashedPages(userId: string): Promise<TrashedPageDTO[]> {
  await purgeExpiredTrash(userId)

  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from("pages")
    .select("id, title, icon, parent_id, deleted_at")
    .eq("user_id", userId)
    .not("deleted_at", "is", null)
    .order("deleted_at", { ascending: false })

  if (error) throw error

  return (data ?? []).map((page) => ({
    id: page.id,
    title: page.title,
    icon: page.icon,
    parentId: page.parent_id,
    deletedAt: page.deleted_at!,
  }))
}

export async function countActivePages(userId: string): Promise<number> {
  const supabase = await getSupabase()
  const { count, error } = await supabase
    .from("pages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("deleted_at", null)

  if (error) throw error
  return count ?? 0
}

export async function getPage(
  userId: string,
  pageId: string
): Promise<PageDTO | null> {
  const supabase = await getSupabase()
  const { data: page, error: pageError } = await supabase
    .from("pages")
    .select("id, title, icon, user_id, parent_id, sort_order, deleted_at")
    .eq("id", pageId)
    .eq("user_id", userId)
    .is("deleted_at", null)
    .maybeSingle()

  if (pageError) throw pageError
  if (!page) return null

  const { data: blocks, error: blockError } = await supabase
    .from("blocks")
    .select("id, page_id, type, content, checked, sort_order")
    .eq("page_id", pageId)
    .order("sort_order", { ascending: true })

  if (blockError) throw blockError

  return {
    ...toPageSummary(page),
    blocks: (blocks ?? []).map(toBlockDTO),
  }
}

export async function createPage(
  userId: string,
  data?: { title?: string; icon?: string; parentId?: string | null }
): Promise<PageDTO> {
  if (data?.parentId) {
    await assertActivePageOwnership(userId, data.parentId)
  }

  const supabase = await getSupabase()
  const parentId = data?.parentId ?? null

  let countQuery = supabase
    .from("pages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("deleted_at", null)

  countQuery =
    parentId === null
      ? countQuery.is("parent_id", null)
      : countQuery.eq("parent_id", parentId)

  const { count, error: countError } = await countQuery

  if (countError) throw countError

  const { data: page, error: pageError } = await supabase
    .from("pages")
    .insert({
      user_id: userId,
      title: data?.title ?? "",
      icon: data?.icon ?? "📄",
      parent_id: parentId,
      sort_order: count ?? 0,
    })
    .select("id, title, icon, user_id, parent_id, sort_order, deleted_at")
    .single()

  if (pageError) throw pageError

  const { data: block, error: blockError } = await supabase
    .from("blocks")
    .insert({
      page_id: page.id,
      type: "text",
      content: "",
      sort_order: 0,
    })
    .select("id, page_id, type, content, checked, sort_order")
    .single()

  if (blockError) throw blockError

  return {
    ...toPageSummary(page),
    blocks: [toBlockDTO(block)],
  }
}

export async function duplicatePage(
  userId: string,
  pageId: string
): Promise<PageDTO> {
  const source = await getPage(userId, pageId)
  if (!source) throw new Error("FORBIDDEN")

  const supabase = await getSupabase()
  const parentId = source.parentId ?? null

  let countQuery = supabase
    .from("pages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("deleted_at", null)

  countQuery =
    parentId === null
      ? countQuery.is("parent_id", null)
      : countQuery.eq("parent_id", parentId)

  const { count, error: countError } = await countQuery

  if (countError) throw countError

  const { data: page, error: pageError } = await supabase
    .from("pages")
    .insert({
      user_id: userId,
      title: source.title ? `${source.title} (복사본)` : "복사본",
      icon: source.icon ?? "📄",
      parent_id: parentId,
      sort_order: count ?? 0,
    })
    .select("id, title, icon, user_id, parent_id, sort_order, deleted_at")
    .single()

  if (pageError) throw pageError

  if (source.blocks.length > 0) {
    const { error: blocksError } = await supabase.from("blocks").insert(
      source.blocks.map((block, index) => ({
        page_id: page.id,
        type: block.type,
        content: block.content,
        checked: block.checked ?? false,
        sort_order: block.sortOrder ?? index,
      }))
    )
    if (blocksError) throw blocksError
  } else {
    const { error: blockError } = await supabase.from("blocks").insert({
      page_id: page.id,
      type: "text",
      content: "",
      sort_order: 0,
    })
    if (blockError) throw blockError
  }

  const duplicated = await getPage(userId, page.id)
  if (!duplicated) throw new Error("FORBIDDEN")
  return duplicated
}

export async function updatePage(
  userId: string,
  pageId: string,
  data: { title?: string; icon?: string; parentId?: string | null }
): Promise<PageSummaryDTO> {
  await assertActivePageOwnership(userId, pageId)

  const supabase = await getSupabase()
  const updates: Record<string, unknown> = {}
  if (data.title !== undefined) updates.title = data.title
  if (data.icon !== undefined) updates.icon = data.icon
  if (data.parentId !== undefined) updates.parent_id = data.parentId

  const { data: page, error } = await supabase
    .from("pages")
    .update(updates)
    .eq("id", pageId)
    .eq("user_id", userId)
    .select("id, title, icon, user_id, parent_id, sort_order, deleted_at")
    .single()

  if (error) throw error
  return toPageSummary(page)
}

export async function movePageToTrash(
  userId: string,
  pageId: string
): Promise<string[]> {
  await assertActivePageOwnership(userId, pageId)
  const ids = await collectActiveDescendantIds(userId, pageId)
  const now = new Date().toISOString()

  const supabase = await getSupabase()
  const { error } = await supabase
    .from("pages")
    .update({ deleted_at: now })
    .in("id", ids)
    .eq("user_id", userId)

  if (error) throw error
  return ids
}

export async function restorePage(userId: string, pageId: string): Promise<string[]> {
  const supabase = await getSupabase()
  const { data: page, error: fetchError } = await supabase
    .from("pages")
    .select("id, parent_id")
    .eq("id", pageId)
    .eq("user_id", userId)
    .not("deleted_at", "is", null)
    .maybeSingle()

  if (fetchError) throw fetchError
  if (!page) throw new Error("FORBIDDEN")

  const ids = await collectTrashedDescendantIds(userId, pageId)

  let parentId = page.parent_id
  if (parentId) {
    const { data: parent } = await supabase
      .from("pages")
      .select("id")
      .eq("id", parentId)
      .eq("user_id", userId)
      .is("deleted_at", null)
      .maybeSingle()

    if (!parent) parentId = null
  }

  const { error: rootError } = await supabase
    .from("pages")
    .update({ deleted_at: null, parent_id: parentId })
    .eq("id", pageId)
    .eq("user_id", userId)

  if (rootError) throw rootError

  const childIds = ids.filter((id) => id !== pageId)
  if (childIds.length > 0) {
    const { error: childError } = await supabase
      .from("pages")
      .update({ deleted_at: null })
      .in("id", childIds)
      .eq("user_id", userId)

    if (childError) throw childError
  }

  return ids
}

export async function permanentlyDeletePage(
  userId: string,
  pageId: string
): Promise<void> {
  const supabase = await getSupabase()
  const { data: page, error: fetchError } = await supabase
    .from("pages")
    .select("id")
    .eq("id", pageId)
    .eq("user_id", userId)
    .not("deleted_at", "is", null)
    .maybeSingle()

  if (fetchError) throw fetchError
  if (!page) throw new Error("FORBIDDEN")

  const ids = await collectTrashedDescendantIds(userId, pageId)
  for (const id of [...ids].reverse()) {
    const { error } = await supabase
      .from("pages")
      .delete()
      .eq("id", id)
      .eq("user_id", userId)
    if (error) throw error
  }
}

export async function emptyTrash(userId: string): Promise<void> {
  const supabase = await getSupabase()
  const { data: trashed, error: fetchError } = await supabase
    .from("pages")
    .select("id")
    .eq("user_id", userId)
    .not("deleted_at", "is", null)

  if (fetchError) throw fetchError

  for (const { id } of trashed ?? []) {
    await permanentlyDeletePage(userId, id)
  }
}

export async function purgeExpiredTrash(userId: string): Promise<number> {
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - TRASH_RETENTION_DAYS)

  const supabase = await getSupabase()
  const { data: expired, error } = await supabase
    .from("pages")
    .select("id, parent_id")
    .eq("user_id", userId)
    .not("deleted_at", "is", null)
    .lt("deleted_at", cutoff.toISOString())

  if (error) throw error
  if (!expired?.length) return 0

  const expiredIds = new Set(expired.map((p) => p.id))
  let purged = 0

  for (const page of expired) {
    if (page.parent_id && expiredIds.has(page.parent_id)) continue
    await permanentlyDeletePage(userId, page.id)
    purged++
  }

  return purged
}

export async function replaceBlocks(
  userId: string,
  pageId: string,
  blocks: BlockDTO[]
): Promise<void> {
  await assertActivePageOwnership(userId, pageId)

  const supabase = await getSupabase()
  const { error: deleteError } = await supabase
    .from("blocks")
    .delete()
    .eq("page_id", pageId)

  if (deleteError) throw deleteError

  const rows =
    blocks.length === 0
      ? [{ page_id: pageId, type: "text", content: "", sort_order: 0, checked: false }]
      : blocks.map((block, index) => ({
          id: block.id,
          page_id: pageId,
          type: block.type,
          content: block.content,
          checked: block.checked ?? false,
          sort_order: block.sortOrder ?? index,
        }))

  const { error: insertError } = await supabase.from("blocks").insert(rows)
  if (insertError) throw insertError
}

export async function ensureUserHasPages(userId: string): Promise<void> {
  const count = await countActivePages(userId)
  if (count === 0) {
    await createPage(userId, { title: "새 페이지", icon: "📄" })
  }
}
