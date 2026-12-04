import { useEffect } from "react"
import { useShallow } from "zustand/react/shallow"
import { exit } from "@tauri-apps/plugin-process"
import { QuitDialog } from "@/components/quit-dialog"
import { AppContent, type AppContentActionProps } from "@/components/app/app-content"
import { PanelFooter } from "@/components/panel-footer"
import { SideNav, type NavPlugin, type PluginContextAction } from "@/components/side-nav"
import type { DisplayPluginState } from "@/hooks/app/use-app-plugin-views"
import type { SettingsPluginState } from "@/hooks/app/use-settings-plugin-list"
import { useAppVersion } from "@/hooks/app/use-app-version"
import { usePanel } from "@/hooks/app/use-panel"
import { usePanelAnchor } from "@/hooks/app/use-panel-anchor"
import { useAppUpdate } from "@/hooks/use-app-update"
import { isWindowsPlatform } from "@/lib/platform"
import { cn } from "@/lib/utils"
import { useAppUiStore } from "@/stores/app-ui-store"

const ARROW_OVERHEAD_PX = 37

type AppShellProps = {
  onRefreshAll: () => void
  pluginsReady: boolean
  pluginLoadError: string | null
  onRetryPluginLoad: () => void
  navPlugins: NavPlugin[]
  displayPlugins: DisplayPluginState[]
  settingsPlugins: SettingsPluginState[]
  autoUpdateNextAt: number | null
  selectedPlugin: DisplayPluginState | null
  onPluginContextAction: (pluginId: string, action: PluginContextAction) => void
  isPluginRefreshAvailable: (pluginId: string) => boolean
  onNavReorder: (orderedIds: string[]) => void
  appContentProps: AppContentActionProps
}

export function AppShell({
  onRefreshAll,
  pluginsReady,
  pluginLoadError,
  onRetryPluginLoad,
  navPlugins,
  displayPlugins,
  settingsPlugins,
  autoUpdateNextAt,
  selectedPlugin,
  onPluginContextAction,
  isPluginRefreshAvailable,
  onNavReorder,
  appContentProps,
}: AppShellProps) {
  const {
    activeView,
    setActiveView,
    showAbout,
    setShowAbout,
    showQuitConfirm,
    setShowQuitConfirm,
    setUpdateReady,
  } = useAppUiStore(
    useShallow((state) => ({
      activeView: state.activeView,
      setActiveView: state.setActiveView,
      showAbout: state.showAbout,
      setShowAbout: state.setShowAbout,
      showQuitConfirm: state.showQuitConfirm,
      setShowQuitConfirm: state.setShowQuitConfirm,
      setUpdateReady: state.setUpdateReady,
    }))
  )

  const panelAnchor = usePanelAnchor()

  const {
    containerRef,
    scrollRef,
    canScrollDown,
    maxPanelHeightPx,
  } = usePanel({
    activeView,
    setActiveView,
    showAbout,
    setShowAbout,
    displayPlugins,
  })

  const appVersion = useAppVersion()
  const { updateStatus, triggerInstall } = useAppUpdate()
  useEffect(() => {
    setUpdateReady(updateStatus.status === "ready")
  }, [updateStatus.status, setUpdateReady])
  const isWindows = isWindowsPlatform()
  const panelHeightOverheadPx = isWindows ? 0 : ARROW_OVERHEAD_PX

  const handleQuit = () => {
    exit(0).catch((error) => {
      console.error("Failed to quit:", error)
      setShowQuitConfirm(false)
    })
  }

  return (
    <div
      ref={containerRef}
      tabIndex={-1}
      className={cn(
        "flex flex-col items-center bg-transparent outline-none",
        isWindows ? "p-0" : "p-6 pt-1.5"
      )}
    >
      {!isWindows && <div className="tray-arrow" data-tauri-drag-region />}
      <div
        className={cn(
          "relative bg-settings-bg rounded-xl overflow-hidden select-none w-full border flex flex-col",
          isWindows ? "shadow-none" : "shadow-lg"
        )}
        style={maxPanelHeightPx ? { maxHeight: `${maxPanelHeightPx - panelHeightOverheadPx}px` } : undefined}
      >
        <div className="flex flex-1 min-h-0 flex-row">
          <SideNav
            activeView={activeView}
            onViewChange={setActiveView}
            plugins={navPlugins}
            onPluginContextAction={onPluginContextAction}
            isPluginRefreshAvailable={isPluginRefreshAvailable}
            onReorder={onNavReorder}
            anchor={panelAnchor}
            onQuit={() => setShowQuitConfirm(true)}
          />
          <div className="flex-1 flex flex-col px-2.5 pt-2.5 pb-1.5 min-w-0 bg-settings-bg">
            <div className="relative flex-1 min-h-0">
              <div ref={scrollRef} className="h-full overflow-y-auto scrollbar-none">
                {/* Bottom gap so the last card doesn't touch the footer line. */}
                <div className="pb-2.5">
                  <AppContent
                    {...appContentProps}
                    pluginsReady={pluginsReady}
                    pluginLoadError={pluginLoadError}
                    onRetryPluginLoad={onRetryPluginLoad}
                    displayPlugins={displayPlugins}
                    settingsPlugins={settingsPlugins}
                    selectedPlugin={selectedPlugin}
                  />
                </div>
              </div>
              <div
                className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-settings-bg to-transparent transition-opacity duration-200 ${canScrollDown ? "opacity-100" : "opacity-0"}`}
              />
            </div>
            <PanelFooter
              version={appVersion}
              autoUpdateNextAt={autoUpdateNextAt}
              updateStatus={updateStatus}
              onUpdateInstall={triggerInstall}
              onRefreshAll={onRefreshAll}
              showAbout={showAbout}
              onShowAbout={() => setShowAbout(true)}
              onCloseAbout={() => setShowAbout(false)}
            />
          </div>
        </div>
        {showQuitConfirm && (
          <QuitDialog onCancel={() => setShowQuitConfirm(false)} onConfirm={handleQuit} />
        )}
      </div>
    </div>
  )
}
