// The app panel with fake data: same markup as src/components/app/app-shell.tsx, minus the Tauri window plumbing.
import type { Ref } from "react"
import { PanelFooter } from "@/components/panel-footer"
import { SideNav } from "@/components/side-nav"
import { OverviewPage } from "@/pages/overview"
import { cn } from "@/lib/utils"
import { APP_VERSION, NAV_PLUGINS, NOW, PANEL_PLUGINS } from "./fixtures"

/** Same width the real panel window has (PANEL_WIDTH in use-panel.ts). */
export const PANEL_WIDTH = 400
/** Bottom padding of the macOS container (p-6): transparent, below the visible panel. */
export const MAC_BOTTOM_PAD = 24

const noop = () => {}

export function Panel({ windows, forwardedRef }: { windows: boolean; forwardedRef?: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={forwardedRef}
      className={cn("flex flex-col items-center bg-transparent outline-none", windows ? "p-0" : "p-6 pt-1.5")}
      style={{ width: PANEL_WIDTH }}
    >
      {!windows && <div className="tray-arrow" />}
      <div
        className={cn(
          "relative bg-settings-bg rounded-xl overflow-hidden select-none w-full border flex flex-col",
          windows ? "shadow-none" : "shadow-lg"
        )}
        // Windows: the native window carries the flyout shadow in the real app; here it is drawn on the panel.
        style={windows ? { boxShadow: "0 10px 36px rgba(0,0,0,.3), 0 2px 8px rgba(0,0,0,.18)" } : undefined}
      >
        <div className="flex flex-1 min-h-0 flex-row">
          <SideNav
            activeView="home"
            onViewChange={noop}
            plugins={NAV_PLUGINS}
            onPluginContextAction={noop}
            isPluginRefreshAvailable={() => true}
            onReorder={noop}
            anchor={windows ? "bottom" : "top"}
            onQuit={noop}
          />
          <div className="flex-1 flex flex-col px-2.5 pt-2.5 pb-1.5 min-w-0 bg-settings-bg">
            <div className="relative flex-1 min-h-0">
              <div className="h-full overflow-y-auto scrollbar-none">
                <div className="pb-2.5">
                  <OverviewPage
                    plugins={PANEL_PLUGINS}
                    resetTimerDisplayMode="relative"
                    onRetryPlugin={noop}
                    onResetTimerDisplayModeToggle={noop}
                  />
                </div>
              </div>
            </div>
            <PanelFooter
              version={APP_VERSION}
              autoUpdateNextAt={NOW + 5 * 60_000}
              updateStatus={{ status: "idle" }}
              onUpdateInstall={noop}
              onRefreshAll={noop}
              showAbout={false}
              onShowAbout={noop}
              onCloseAbout={noop}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
