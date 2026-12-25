import { invoke } from "@tauri-apps/api/core"
import { isMacPlatform, isWindowsPlatform } from "@/lib/platform"

export function desktopAccountId(pluginId: string): string | null {
  return /^(?:claude|codex)@([^@]+)$/.exec(pluginId)?.[1] ?? null
}

export function desktopApp(pluginId: string) {
  const accountId = desktopAccountId(pluginId)
  if (!accountId || !(isWindowsPlatform() || isMacPlatform())) return null
  const chatgpt = pluginId.startsWith("codex@")
  return {
    name: chatgpt ? "ChatGPT Desktop" : "Claude Desktop",
    open: () => invoke<void>(chatgpt ? "open_chatgpt_desktop" : "open_claude_desktop", { accountId }),
  }
}

export function accountLabel(name: string): string {
  const at = name.lastIndexOf(" · ")
  return at < 0 ? name : name.slice(at + 3)
}

export function multipleAccounts(meta: { id: string }[], id: string): boolean {
  const prefix = id.split("@")[0] + "@"
  return !!desktopAccountId(id) && meta.filter((item) => item.id.startsWith(prefix)).length >= 2
}
