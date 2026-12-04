import { useState, useEffect } from "react"
import { listen } from "@tauri-apps/api/event"
import { isTauri } from "@tauri-apps/api/core"
import { SettingsPage, normalizeSettingsPage, type SettingsPageId } from "@/pages/settings"
import { useAppVersion } from "@/hooks/app/use-app-version"
import { useSettingsTheme } from "@/hooks/app/use-settings-theme"
import { useSettingsWindow } from "@/settings-window/use-settings-window"

export function SettingsWindowApp() {
  const s = useSettingsWindow()
  useSettingsTheme(s.themeMode)

  const version = useAppVersion()
  const [activeTab, setActiveTab] = useState<SettingsPageId>("general")

  useEffect(() => {
    if (!isTauri()) return
    let unlisten: (() => void) | undefined
    listen<{ tab: string }>("settings:open-tab", (event) => {
      setActiveTab(normalizeSettingsPage(event.payload.tab))
    }).then((fn) => { unlisten = fn }).catch(console.error)
    return () => unlisten?.()
  }, [])

  return (
    <div className="flex h-screen overflow-hidden bg-settings-bg text-foreground">
      <SettingsPage
        plugins={s.plugins}
        pluginsMeta={s.pluginsMeta}
        onReorder={s.handleReorder}
        onToggle={s.handleToggle}
        themeMode={s.themeMode}
        onThemeModeChange={s.handleThemeModeChange}
        resetTimerDisplayMode={s.resetTimerDisplayMode}
        onResetTimerDisplayModeChange={s.handleResetTimerDisplayModeChange}
        startOnLogin={s.startOnLogin}
        onStartOnLoginChange={s.handleStartOnLoginChange}
        widgetVisible={s.widgetVisible}
        onWidgetVisibleChange={s.handleWidgetVisibleChange}
        widgetProviderIds={s.widgetProviderIds}
        onWidgetProviderIdsChange={s.handleWidgetProviderIdsChange}
        widgetProviderMetrics={s.widgetProviderMetrics}
        onWidgetProviderMetricsChange={s.handleWidgetProviderMetricsChange}
        menuBarWidgetBackdrop={s.menuBarWidgetBackdrop}
        onMenuBarWidgetBackdropChange={s.handleMenuBarWidgetBackdropChange}
        menuBarWidgetStyle={s.menuBarWidgetStyle}
        onMenuBarWidgetStyleChange={s.handleMenuBarWidgetStyleChange}
        menuBarWidgetColors={s.menuBarWidgetColors}
        onMenuBarWidgetColorsChange={s.handleMenuBarWidgetColorsChange}
        menuBarWidgetTextColors={s.menuBarWidgetTextColors}
        onMenuBarWidgetTextColorsChange={s.handleMenuBarWidgetTextColorsChange}
        menuBarWidgetToneModes={s.menuBarWidgetToneModes}
        onMenuBarWidgetToneModesChange={s.handleMenuBarWidgetToneModesChange}
        activeTab={activeTab}
        onActiveTabChange={(tab) => setActiveTab(normalizeSettingsPage(tab))}
        version={version === "..." ? undefined : version}
      />
    </div>
  )
}
