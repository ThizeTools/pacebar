import { useEffect } from "react"
import { Button } from "@/components/ui/button"

interface QuitDialogProps {
  onCancel: () => void
  onConfirm: () => void
}

export function QuitDialog({ onCancel, onConfirm }: QuitDialogProps) {
  // Cancel on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault()
        onCancel()
      }
    }
    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [onCancel])

  // Cancel when the panel hides
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) onCancel()
    }
    document.addEventListener("visibilitychange", handleVisibilityChange)
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange)
  }, [onCancel])

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onCancel()
  }

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-xl"
      onClick={handleBackdropClick}
    >
      <div
        role="alertdialog"
        aria-labelledby="quit-dialog-title"
        aria-describedby="quit-dialog-body"
        className="bg-card rounded-lg border shadow-xl p-5 max-w-xs w-full mx-4 animate-in fade-in zoom-in-95 duration-200"
      >
        <h2 id="quit-dialog-title" className="text-base font-semibold mb-1">
          Quit Pacebar?
        </h2>
        <p id="quit-dialog-body" className="text-sm text-muted-foreground mb-4">
          Usage stops updating until you open Pacebar again.
        </p>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" autoFocus onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" size="sm" onClick={onConfirm}>
            Quit
          </Button>
        </div>
      </div>
    </div>
  )
}
