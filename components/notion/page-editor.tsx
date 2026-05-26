"use client"

import { useState, useRef } from "react"
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Code,
  Link,
  MessageSquare,
  MoreHorizontal,
  Star,
  Clock,
  Share2,
  ChevronDown,
  Image,
  List,
  ListOrdered,
  Quote,
  Minus,
  Hash,
  CheckSquare,
  Type,
  Heading1,
  Heading2,
  Heading3,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { BlockDTO, BlockType } from "@/lib/types/notion"
import { ContentEditableField } from "@/components/notion/content-editable-field"

interface PageEditorProps {
  pageId: string
  title: string
  icon?: string
  blocks: BlockDTO[]
  autoFocusTitle?: boolean
  onTitleChange: (title: string) => void
  onIconChange: (icon: string) => void
  onBlocksChange: (blocks: BlockDTO[]) => void
  onTitleFocused?: () => void
}

export function PageEditor({
  pageId,
  title,
  icon = "📄",
  blocks,
  autoFocusTitle = false,
  onTitleChange,
  onIconChange,
  onBlocksChange,
  onTitleFocused,
}: PageEditorProps) {
  const [showIconPicker, setShowIconPicker] = useState(false)
  const [focusedBlockId, setFocusedBlockId] = useState<string | null>(null)
  const [showBlockMenu, setShowBlockMenu] = useState(false)
  const [blockMenuPosition, setBlockMenuPosition] = useState({ x: 0, y: 0 })
  const blockRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const icons = ["📄", "📝", "📚", "💡", "🎯", "🚀", "⭐", "📌", "🔖", "📁", "💻", "🎨", "📊", "📈", "🗂️", "📋"]

  const handleBlockChange = (id: string, content: string) => {
    const newBlocks = blocks.map((block) =>
      block.id === id ? { ...block, content } : block
    )
    onBlocksChange(newBlocks)
  }

  const handleBlockToggle = (id: string) => {
    const newBlocks = blocks.map((block) =>
      block.id === id ? { ...block, checked: !block.checked } : block
    )
    onBlocksChange(newBlocks)
  }

  const addBlock = (afterId?: string, type: BlockType = "text") => {
    const newBlock: BlockDTO = {
      id: crypto.randomUUID(),
      type,
      content: "",
    }

    if (afterId) {
      const index = blocks.findIndex((b) => b.id === afterId)
      const newBlocks = [...blocks]
      newBlocks.splice(index + 1, 0, newBlock)
      onBlocksChange(newBlocks)
    } else {
      onBlocksChange([...blocks, newBlock])
    }

    setTimeout(() => {
      const ref = blockRefs.current.get(newBlock.id)
      ref?.focus()
    }, 10)
  }

  const deleteBlock = (id: string) => {
    if (blocks.length <= 1) return
    const index = blocks.findIndex((b) => b.id === id)
    const newBlocks = blocks.filter((b) => b.id !== id)
    onBlocksChange(newBlocks)

    // Focus previous block
    if (index > 0) {
      setTimeout(() => {
        const prevBlock = blocks[index - 1]
        const ref = blockRefs.current.get(prevBlock.id)
        ref?.focus()
      }, 10)
    }
  }

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    block: BlockDTO
  ) => {
    const content = e.currentTarget.textContent ?? ""

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      addBlock(block.id)
    } else if (e.key === "Backspace" && content === "") {
      e.preventDefault()
      deleteBlock(block.id)
    } else if (e.key === "/" && content === "") {
      e.preventDefault()
      const target = e.currentTarget
      const rect = target.getBoundingClientRect()
      setBlockMenuPosition({ x: rect.left, y: rect.bottom + 4 })
      setShowBlockMenu(true)
      setFocusedBlockId(block.id)
    }
  }

  const changeBlockType = (type: BlockType) => {
    if (!focusedBlockId) return
    const newBlocks = blocks.map((block) =>
      block.id === focusedBlockId ? { ...block, type } : block
    )
    onBlocksChange(newBlocks)
    setShowBlockMenu(false)
  }

  const renderBlock = (block: BlockDTO) => {
    const fieldProps = {
      value: block.content,
      onChange: (content: string) => handleBlockChange(block.id, content),
      onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => handleKeyDown(e, block),
      onFocus: () => setFocusedBlockId(block.id),
      innerRef: (el: HTMLDivElement | null) => {
        if (el) blockRefs.current.set(block.id, el)
        else blockRefs.current.delete(block.id)
      },
    }

    switch (block.type) {
      case "heading1":
        return (
          <ContentEditableField
            {...fieldProps}
            className="outline-none text-4xl font-bold text-foreground py-1"
            placeholder="제목 1"
          />
        )
      case "heading2":
        return (
          <ContentEditableField
            {...fieldProps}
            className="outline-none text-2xl font-semibold text-foreground py-1"
            placeholder="제목 2"
          />
        )
      case "heading3":
        return (
          <ContentEditableField
            {...fieldProps}
            className="outline-none text-xl font-medium text-foreground py-1"
            placeholder="제목 3"
          />
        )
      case "bullet":
        return (
          <div className="flex items-start gap-2 py-0.5">
            <span className="text-foreground mt-1">•</span>
            <ContentEditableField
              {...fieldProps}
              className="outline-none flex-1 text-foreground"
              placeholder="목록"
            />
          </div>
        )
      case "numbered":
        const index = blocks.filter((b) => b.type === "numbered").findIndex((b) => b.id === block.id) + 1
        return (
          <div className="flex items-start gap-2 py-0.5">
            <span className="text-foreground tabular-nums mt-0">{index}.</span>
            <ContentEditableField
              {...fieldProps}
              className="outline-none flex-1 text-foreground"
              placeholder="목록"
            />
          </div>
        )
      case "todo":
        return (
          <div className="flex items-start gap-2 py-0.5">
            <button
              className={cn(
                "w-4 h-4 mt-1 border rounded flex items-center justify-center",
                block.checked ? "bg-blue-500 border-blue-500" : "border-gray-300"
              )}
              onClick={() => handleBlockToggle(block.id)}
            >
              {block.checked && (
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
            <ContentEditableField
              {...fieldProps}
              className={cn(
                "outline-none flex-1",
                block.checked ? "text-muted-foreground line-through" : "text-foreground"
              )}
              placeholder="할 일"
            />
          </div>
        )
      case "quote":
        return (
          <div className="border-l-2 border-foreground pl-4 py-0.5">
            <ContentEditableField
              {...fieldProps}
              className="outline-none text-foreground"
              placeholder="인용"
            />
          </div>
        )
      case "divider":
        return <hr className="my-4 border-border" />
      case "code":
        return (
          <div className="bg-muted rounded p-3 font-mono text-sm">
            <ContentEditableField
              {...fieldProps}
              className="outline-none text-foreground whitespace-pre-wrap"
              placeholder="코드"
            />
          </div>
        )
      default:
        return (
          <ContentEditableField
            {...fieldProps}
            className="outline-none text-foreground py-0.5"
            placeholder="'/'를 입력하여 명령어 사용"
          />
        )
    }
  }

  return (
    <div className="flex-1 h-screen overflow-y-auto bg-background">
      {/* Header */}
      <div className="sticky top-0 bg-background/80 backdrop-blur border-b border-border z-10">
        <div className="flex items-center justify-between px-4 py-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>{icon}</span>
            <span>{title || "제목 없음"}</span>
          </div>
          <div className="flex items-center gap-1">
            <button className="p-2 hover:bg-accent rounded text-muted-foreground">
              <Clock className="h-4 w-4" />
            </button>
            <button className="p-2 hover:bg-accent rounded text-muted-foreground">
              <Star className="h-4 w-4" />
            </button>
            <button className="p-2 hover:bg-accent rounded text-muted-foreground">
              <MessageSquare className="h-4 w-4" />
            </button>
            <button className="flex items-center gap-1 px-3 py-1.5 hover:bg-accent rounded text-sm text-muted-foreground">
              <Share2 className="h-4 w-4" />
              <span>공유</span>
            </button>
            <button className="p-2 hover:bg-accent rounded text-muted-foreground">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-24 py-16">
        {/* Icon & Title */}
        <div className="mb-4">
          <div className="relative inline-block mb-4">
            <button
              className="text-7xl hover:bg-accent rounded p-1 transition-colors"
              onClick={() => setShowIconPicker(!showIconPicker)}
            >
              {icon}
            </button>
            {showIconPicker && (
              <div className="absolute top-full left-0 mt-2 bg-popover border border-border rounded-lg shadow-lg p-3 z-20">
                <div className="grid grid-cols-8 gap-1">
                  {icons.map((emoji) => (
                    <button
                      key={emoji}
                      className="text-2xl p-2 hover:bg-accent rounded"
                      onClick={() => {
                        onIconChange(emoji)
                        setShowIconPicker(false)
                      }}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <ContentEditableField
            value={title}
            onChange={onTitleChange}
            autoFocus={autoFocusTitle}
            onFocus={onTitleFocused}
            className="text-5xl font-bold text-foreground outline-none empty:before:content-['제목_없음'] empty:before:text-muted-foreground"
          />
        </div>

        {/* Blocks */}
        <div className="space-y-1 mt-8">
          {blocks.map((block) => (
            <div key={block.id} className="group relative">
              <div className="absolute -left-8 top-1 opacity-0 group-hover:opacity-100 flex items-center gap-0.5">
                <button
                  className="p-1 hover:bg-accent rounded text-muted-foreground"
                  onClick={() => addBlock(block.id)}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </button>
                <button className="p-1 hover:bg-accent rounded text-muted-foreground cursor-grab">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M7 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 2zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 7 14zm6-8a2 2 0 1 0-.001-4.001A2 2 0 0 0 13 6zm0 2a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 8zm0 6a2 2 0 1 0 .001 4.001A2 2 0 0 0 13 14z"/>
                  </svg>
                </button>
              </div>
              {renderBlock(block)}
            </div>
          ))}
        </div>

        {/* Empty state for adding blocks */}
        {blocks.length === 0 && (
          <div
            className="text-muted-foreground cursor-text py-1"
            onClick={() => addBlock()}
          >
            {"'/'를 입력하여 명령어를 사용하거나, 내용을 입력하세요..."}
          </div>
        )}
      </div>

      {/* Block Menu */}
      {showBlockMenu && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setShowBlockMenu(false)}
          />
          <div
            className="fixed bg-popover border border-border rounded-lg shadow-xl z-40 w-72 max-h-80 overflow-y-auto"
            style={{ left: blockMenuPosition.x, top: blockMenuPosition.y }}
          >
            <div className="p-2">
              <div className="text-xs text-muted-foreground font-medium px-2 py-1 uppercase">기본 블록</div>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("text")}
              >
                <Type className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">텍스트</div>
                  <div className="text-xs text-muted-foreground">일반 텍스트를 입력합니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("heading1")}
              >
                <Heading1 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">제목 1</div>
                  <div className="text-xs text-muted-foreground">큰 제목입니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("heading2")}
              >
                <Heading2 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">제목 2</div>
                  <div className="text-xs text-muted-foreground">중간 제목입니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("heading3")}
              >
                <Heading3 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">제목 3</div>
                  <div className="text-xs text-muted-foreground">작은 제목입니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("bullet")}
              >
                <List className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">글머리 기호 목록</div>
                  <div className="text-xs text-muted-foreground">간단한 목록을 만듭니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("numbered")}
              >
                <ListOrdered className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">번호 매기기 목록</div>
                  <div className="text-xs text-muted-foreground">번호가 있는 목록을 만듭니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("todo")}
              >
                <CheckSquare className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">할 일 목록</div>
                  <div className="text-xs text-muted-foreground">체크박스가 있는 목록입니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("quote")}
              >
                <Quote className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">인용</div>
                  <div className="text-xs text-muted-foreground">인용문을 작성합니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("divider")}
              >
                <Minus className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">구분선</div>
                  <div className="text-xs text-muted-foreground">콘텐츠를 시각적으로 구분합니다.</div>
                </div>
              </button>
              <button
                className="w-full flex items-center gap-3 px-2 py-2 hover:bg-accent rounded text-left"
                onClick={() => changeBlockType("code")}
              >
                <Code className="h-5 w-5 text-muted-foreground" />
                <div>
                  <div className="text-sm text-foreground">코드</div>
                  <div className="text-xs text-muted-foreground">코드 블록을 추가합니다.</div>
                </div>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
