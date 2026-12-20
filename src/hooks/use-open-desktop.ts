import { useState } from "react"
import { errorMessage } from "@/lib/accounts"
import { desktopApp } from "@/lib/desktop-accounts"

export function useOpenDesktop() {
  const [failure, setFailure] = useState<{ pluginId: string; message: string } | null>(null)
  return (pluginId: string) => {
    const app = desktopApp(pluginId)
    if (!app) return undefined
    return {
      name: app.name,
      error: failure?.pluginId === pluginId ? failure.message : null,
      open: () => {
        setFailure(null)
        app.open().catch((err) => {
          console.error(`Failed to open ${app.name}:`, err)
          setFailure({ pluginId, message: errorMessage(err) })
        })
      },
    }
  }
}
