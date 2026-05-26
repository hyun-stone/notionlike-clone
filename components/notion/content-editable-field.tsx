"use client"

// contentEditable — 한글 IME 조합 중 React re-render 방지

import { useEffect, useRef, useCallback } from "react"
import { cn } from "@/lib/utils"

interface ContentEditableFieldProps {
  value: string
  onChange: (value: string) => void
  className?: string
  placeholder?: string
  autoFocus?: boolean
  onKeyDown?: (e: React.KeyboardEvent<HTMLDivElement>) => void
  onFocus?: () => void
  innerRef?: (el: HTMLDivElement | null) => void
}

export function ContentEditableField({
  value,
  onChange,
  className,
  placeholder,
  autoFocus = false,
  onKeyDown,
  onFocus,
  innerRef,
}: ContentEditableFieldProps) {
  const elRef = useRef<HTMLDivElement | null>(null)
  const isComposingRef = useRef(false)
  const innerRefRef = useRef(innerRef)
  innerRefRef.current = innerRef

  const setRef = useCallback((el: HTMLDivElement | null) => {
    elRef.current = el
    innerRefRef.current?.(el)
    if (el && el.textContent !== value) {
      el.textContent = value
    }
  }, [value])

  // 외부 value 변경 시(페이지 전환 등) DOM 동기화 — 조합/포커스 중에는 건너뜀
  useEffect(() => {
    const el = elRef.current
    if (!el || isComposingRef.current) return
    if (document.activeElement === el) return
    if (el.textContent !== value) {
      el.textContent = value
    }
  }, [value])

  // 새 페이지 생성 등 — 제목 필드 자동 포커스
  useEffect(() => {
    if (!autoFocus) return
    const el = elRef.current
    if (!el) return
    el.focus()
    const selection = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    selection?.removeAllRanges()
    selection?.addRange(range)
  }, [autoFocus])

  const commitChange = () => {
    const text = elRef.current?.textContent ?? ""
    onChange(text)
  }

  const handleInput = () => {
    if (isComposingRef.current) return
    commitChange()
  }

  const handleCompositionStart = () => {
    isComposingRef.current = true
  }

  const handleCompositionEnd = () => {
    isComposingRef.current = false
    commitChange()
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.nativeEvent.isComposing || isComposingRef.current) return
    onKeyDown?.(e)
  }

  return (
    <div
      ref={setRef}
      contentEditable
      suppressContentEditableWarning
      onInput={handleInput}
      onCompositionStart={handleCompositionStart}
      onCompositionEnd={handleCompositionEnd}
      onKeyDown={handleKeyDown}
      onFocus={onFocus}
      className={cn(
        className,
        !value &&
          placeholder &&
          "empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground"
      )}
      data-placeholder={placeholder}
    />
  )
}
