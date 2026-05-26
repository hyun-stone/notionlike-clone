// 노션 페이지/블록 공유 타입

export const BLOCK_TYPES = [
  "text",
  "heading1",
  "heading2",
  "heading3",
  "bullet",
  "numbered",
  "todo",
  "quote",
  "divider",
  "code",
] as const

export type BlockType = (typeof BLOCK_TYPES)[number]

export interface BlockDTO {
  id: string
  type: BlockType
  content: string
  checked?: boolean
  sortOrder?: number
}

export interface PageSummaryDTO {
  id: string
  title: string
  icon?: string
  parentId?: string | null
  sortOrder?: number
  children?: PageSummaryDTO[]
}

// 휴지통 페이지
export interface TrashedPageDTO {
  id: string
  title: string
  icon?: string
  parentId?: string | null
  deletedAt: string
}

export interface PageDTO extends PageSummaryDTO {
  blocks: BlockDTO[]
}
