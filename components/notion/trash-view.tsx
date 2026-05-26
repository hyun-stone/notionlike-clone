"use client"

// 휴지통 목록 — 복원 / 영구 삭제 / 비우기

import { useState } from "react"
import { formatDistanceToNow } from "date-fns"
import { ko } from "date-fns/locale"
import { RotateCcw, Trash2 } from "lucide-react"
import type { TrashedPageDTO } from "@/lib/types/notion"
import { Button } from "@/components/ui/button"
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

interface TrashViewProps {
  items: TrashedPageDTO[]
  isPending?: boolean
  onRestore: (id: string) => Promise<void>
  onPermanentDelete: (id: string) => Promise<void>
  onEmptyTrash: () => Promise<void>
}

export function TrashView({
  items,
  isPending = false,
  onRestore,
  onPermanentDelete,
  onEmptyTrash,
}: TrashViewProps) {
  const [deleteTarget, setDeleteTarget] = useState<TrashedPageDTO | null>(null)
  const [showEmptyDialog, setShowEmptyDialog] = useState(false)
  const [isMutating, setIsMutating] = useState(false)

  const busy = isPending || isMutating

  const runMutation = async (mutation: () => Promise<void>) => {
    setIsMutating(true)
    try {
      await mutation()
    } finally {
      setIsMutating(false)
    }
  }

  const handleRestore = (id: string) => {
    void runMutation(() => onRestore(id))
  }

  const handlePermanentDelete = () => {
    if (!deleteTarget) return
    const targetId = deleteTarget.id
    setDeleteTarget(null)
    void runMutation(() => onPermanentDelete(targetId))
  }

  const handleEmptyTrash = () => {
    setShowEmptyDialog(false)
    void runMutation(() => onEmptyTrash())
  }

  return (
    <div className="flex-1 h-full overflow-y-auto bg-background">
      <div className="max-w-3xl mx-auto px-8 py-12">
        <div className="flex items-start justify-between gap-4 mb-2">
          <div>
            <h1 className="text-3xl font-bold text-foreground">휴지통</h1>
            <p className="text-sm text-muted-foreground mt-2">
              삭제된 페이지는 30일 후 자동으로 영구 삭제됩니다.
            </p>
          </div>
          {items.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => setShowEmptyDialog(true)}
            >
              휴지통 비우기
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-16 text-center text-muted-foreground">
            휴지통이 비어 있습니다.
          </div>
        ) : (
          <ul className="mt-8 divide-y divide-border border border-border rounded-lg">
            {items.map((item) => {
              const title = item.title.trim() || "제목 없음"
              const deletedLabel = formatDistanceToNow(new Date(item.deletedAt), {
                addSuffix: true,
                locale: ko,
              })

              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors"
                >
                  <span className="text-xl shrink-0">{item.icon || "📄"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{title}</p>
                    <p className="text-xs text-muted-foreground">{deletedLabel} 삭제됨</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleRestore(item.id)}
                    >
                      <RotateCcw className="h-4 w-4 mr-1" />
                      복원
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={busy}
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      영구 삭제
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>

      {/* 단일 페이지 영구 삭제 확인 */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>페이지를 영구 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteTarget?.title.trim() || "제목 없음"}&quot; 페이지가 완전히
              삭제됩니다. 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={handlePermanentDelete}
            >
              영구 삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 휴지통 비우기 확인 */}
      <AlertDialog open={showEmptyDialog} onOpenChange={setShowEmptyDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>휴지통을 비울까요?</AlertDialogTitle>
            <AlertDialogDescription>
              휴지통의 모든 페이지({items.length}개)가 영구적으로 삭제됩니다. 이
              작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={handleEmptyTrash}
            >
              휴지통 비우기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
