// The Settings window with fake data: the real SettingsPage, framed like the app's window (fake macOS traffic lights
// drawn here over the page's top-left corner; the Windows controls come from SettingsPage itself).
import { useEffect } from "react"
import { SettingsPage } from "@/pages/settings"
import type { Account, AccountProvider } from "@/lib/accounts"
import {
  DEFAULT_MENU_BAR_WIDGET_BACKDROP,
  DEFAULT_MENU_BAR_WIDGET_COLORS,
  DEFAULT_MENU_BAR_WIDGET_STYLE,
  DEFAULT_MENU_BAR_WIDGET_TEXT_COLORS,
  DEFAULT_MENU_BAR_WIDGET_TONE_MODES,
  DEFAULT_WIDGET_PROVIDER_METRICS,
} from "@/lib/settings"
import { APP_VERSION, PLUGINS_META, WIDGET_PROVIDER_IDS } from "./fixtures"
import claudeSvg from "../../plugins/claude/icon.svg?raw"
import codexSvg from "../../plugins/codex/icon.svg?raw"

/** Same default size as the real window (tauri.conf.json, label "settings"). */
export const SETTINGS_WIDTH = 800
export const SETTINGS_HEIGHT = 600

const icon = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`

const ACCOUNT_PROVIDERS: AccountProvider[] = [
  { id: "claude", name: "Claude", iconUrl: icon(claudeSvg), brandColor: "#DE7356", kind: "oauth", fields: [] },
  { id: "codex", name: "ChatGPT", iconUrl: icon(codexSvg), brandColor: "#74AA9C", kind: "oauth", fields: [] },
]

const ACCOUNTS: Account[] = [
  { id: "claude@3f9a21c7", provider: "claude", label: "Work", customLabel: true, createdAt: "2026-01-10T09:00:00Z" },
  { id: "claude@b84e60d2", provider: "claude", label: "Personal", customLabel: true, createdAt: "2026-02-02T09:00:00Z" },
  { id: "codex@51c0e9aa", provider: "codex", label: "Personal", customLabel: true, createdAt: "2026-02-14T09:00:00Z" },
]

/** Lets the Accounts page load its fake accounts through the core stub. Call before the first render. */
export function installSettingsBackend() {
  const g = globalThis as { __shotsTauri?: boolean; __shotsInvoke?: (cmd: string) => unknown }
  g.__shotsTauri = true
  g.__shotsInvoke = (cmd) => {
    if (cmd === "list_accounts") return ACCOUNTS
    if (cmd === "list_account_providers") return ACCOUNT_PROVIDERS
    return undefined
  }
}

const noop = () => {}

/** The fake providers (Claude accounts are their own instances, like in the app) plus two that are turned off. */
const PLUGINS = [
  ...PLUGINS_META.map(({ id, name }) => ({ id, name, enabled: true })),
  { id: "cursor", name: "Cursor", enabled: false },
  { id: "copilot", name: "Copilot", enabled: false },
]

function MacTrafficLights() {
  return (
    <div className="absolute left-[9px] top-[8px] z-20 flex gap-2">
      {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
        <span key={c} className="size-3 rounded-full" style={{ background: c }} />
      ))}
    </div>
  )
}

export function SettingsWindow({ page, windows, onReady }: { page: string; windows: boolean; onReady: () => void }) {
  useEffect(() => {
    // Accounts load asynchronously; give them two frames before flagging the scene ready.
    const id = window.setTimeout(onReady, 150)
    return () => window.clearTimeout(id)
  }, [onReady])
  return (
    <div
      className="relative flex flex-col overflow-hidden bg-settings-bg text-foreground"
      style={{
        width: SETTINGS_WIDTH,
        height: SETTINGS_HEIGHT,
        borderRadius: windows ? 8 : 12,
        boxShadow: "0 22px 60px rgba(0,0,0,.35), 0 0 0 1px rgba(0,0,0,.18)",
      }}
    >
      {windows ? null : <MacTrafficLights />}
      <div className="flex min-h-0 flex-1">
        <SettingsPage
          plugins={PLUGINS}
          pluginsMeta={PLUGINS_META}
          onReorder={noop}
          onToggle={noop}
          themeMode="system"
          onThemeModeChange={noop}
          resetTimerDisplayMode="relative"
          onResetTimerDisplayModeChange={noop}
          startOnLogin
          onStartOnLoginChange={noop}
          widgetVisible
          onWidgetVisibleChange={noop}
          widgetProviderIds={WIDGET_PROVIDER_IDS}
          onWidgetProviderIdsChange={noop}
          widgetProviderMetrics={DEFAULT_WIDGET_PROVIDER_METRICS}
          onWidgetProviderMetricsChange={noop}
          menuBarWidgetBackdrop={DEFAULT_MENU_BAR_WIDGET_BACKDROP}
          onMenuBarWidgetBackdropChange={noop}
          menuBarWidgetStyle={DEFAULT_MENU_BAR_WIDGET_STYLE}
          onMenuBarWidgetStyleChange={noop}
          menuBarWidgetColors={DEFAULT_MENU_BAR_WIDGET_COLORS}
          onMenuBarWidgetColorsChange={noop}
          menuBarWidgetTextColors={DEFAULT_MENU_BAR_WIDGET_TEXT_COLORS}
          onMenuBarWidgetTextColorsChange={noop}
          menuBarWidgetToneModes={DEFAULT_MENU_BAR_WIDGET_TONE_MODES}
          onMenuBarWidgetToneModesChange={noop}
          activeTab={page}
          version={APP_VERSION}
        />
      </div>
    </div>
  )
}
