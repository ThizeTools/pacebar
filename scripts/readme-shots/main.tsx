// README screenshot harness: ?scene=menubar|dock|windows|settings&theme=light|dark renders one fully fictional 1200x750
// scene (settings also takes &page=<settings page>&os=windows).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import "@/index.css"
import { renderDockOverlayPng } from "@/lib/dock-overlay-image"
import { menuBarImageSizePt, renderMenuBarWidgetPng } from "@/lib/menubar-widget-image"
import {
  DEFAULT_MENU_BAR_ACCOUNT_LABEL,
  DEFAULT_MENU_BAR_WIDGET_BACKDROP,
  DEFAULT_MENU_BAR_WIDGET_COLORS,
  DEFAULT_MENU_BAR_WIDGET_STYLE,
  DEFAULT_MENU_BAR_WIDGET_TEXT_COLORS,
  DEFAULT_MENU_BAR_WIDGET_TONE_MODES,
} from "@/lib/settings"
import {
  Dock,
  MacWallpaper,
  MenuBar,
  SCENE_HEIGHT,
  SCENE_WIDTH,
  MENU_BAR_HEIGHT,
  TASKBAR_HEIGHT,
  Taskbar,
  WidgetImage,
  WindowsWallpaper,
  type DockApp,
  type Theme,
} from "./desktop"
import { DOCK_PROVIDER_IDS, OPENCODE_ID, PLUGINS_META, PERSONAL_ID, WIDGET_PROVIDER_IDS, WORK_ID, buildPayload } from "./fixtures"
import { MAC_BOTTOM_PAD, PANEL_WIDTH, Panel } from "./panel"
import { SETTINGS_HEIGHT, SETTINGS_WIDTH, SettingsWindow, installSettingsBackend } from "./settings"

const params = new URLSearchParams(location.search)
const scene = params.get("scene") ?? "menubar"
const theme: Theme = params.get("theme") === "dark" ? "dark" : "light"

// Settings scene: which page (?page=general|accounts|menubar|...) and which OS frame (?os=windows).
const settingsPage = params.get("page") ?? "general"
const windowsOs = scene === "windows" || params.get("os") === "windows"

// The components pick their platform look from navigator.platform (arrow, nav side, Claude Desktop button).
Object.defineProperty(navigator, "platform", { get: () => (windowsOs ? "Win32" : "MacIntel"), configurable: true })
if (scene === "settings") installSettingsBackend()
document.documentElement.classList.toggle("dark", theme === "dark")

const icons = Object.fromEntries(
  Object.entries(import.meta.glob("./.icons/*.png", { eager: true, query: "?url", import: "default" })).map(([file, url]) => [
    file.replace("./.icons/", "").replace(".png", ""),
    url as string,
  ])
)

// No transitions or animations: the screenshot must never catch a half-faded button or progress bar.
const noMotion = document.createElement("style")
noMotion.textContent = "*, *::before, *::after { transition: none !important; animation: none !important; }"
document.head.appendChild(noMotion)

// CSS mask images (the side nav's provider icons) are fetched lazily and can miss the screenshot: load them first.
await Promise.all(
  PLUGINS_META.map(async ({ iconUrl }) => {
    const img = new Image()
    img.src = iconUrl
    await img.decode().catch(() => {})
  })
)

/** Flags the page as fully rendered (fonts loaded, images decoded, two frames painted). */
async function markReady() {
  await document.fonts.ready
  await Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => {})))
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  document.body.dataset.ready = "1"
}

/** The menu bar / taskbar widget image, from the app's own renderer with the default settings. */
function useWidgetPng(): { png: string; width: number } | null {
  const [widget, setWidget] = useState<{ png: string; width: number } | null>(null)
  useEffect(() => {
    void (async () => {
      const payload = await buildPayload(WIDGET_PROVIDER_IDS)
      const png = await renderMenuBarWidgetPng(payload, {
          dark: theme === "dark",
          backdrop: DEFAULT_MENU_BAR_WIDGET_BACKDROP,
          style: DEFAULT_MENU_BAR_WIDGET_STYLE,
          accountLabel: DEFAULT_MENU_BAR_ACCOUNT_LABEL,
          colors: DEFAULT_MENU_BAR_WIDGET_COLORS,
          textColors: DEFAULT_MENU_BAR_WIDGET_TEXT_COLORS,
          toneModes: DEFAULT_MENU_BAR_WIDGET_TONE_MODES,
      })
      const size = png ? menuBarImageSizePt(png) : null
      if (png && size) setWidget({ png, width: size.width })
    })()
  }, [])
  return widget
}

/** Dock overlays for Claude Work, Claude Personal and OpenCode (account name tags on the Claude ones). */
function useDockOverlays(): Record<string, string | null> | null {
  const [overlays, setOverlays] = useState<Record<string, string | null> | null>(null)
  useEffect(() => {
    void (async () => {
      const payload = await buildPayload(DOCK_PROVIDER_IDS)
      const names: Record<string, string> = { [WORK_ID]: "Work", [PERSONAL_ID]: "Personal" }
      const result: Record<string, string | null> = {}
      for (const { id, items } of payload.providers) {
        result[id] = await renderDockOverlayPng(
          { id, items },
          {
            colors: DEFAULT_MENU_BAR_WIDGET_COLORS,
            toneModes: DEFAULT_MENU_BAR_WIDGET_TONE_MODES,
            textColors: DEFAULT_MENU_BAR_WIDGET_TEXT_COLORS,
            ...(names[id] ? { account: { mode: "tag" as const, name: names[id] } } : {}),
          }
        )
      }
      setOverlays(result)
    })()
  }, [])
  return overlays
}

/**
 * Panel scaled down (never up) so it fits its space, anchored at the given corner. `place` gets the measured box
 * and returns the absolute position of the scaled panel.
 */
function FittedPanel({
  windows,
  maxVisibleHeight,
  place,
  origin,
  bottomPad,
  ready,
}: {
  windows: boolean
  maxVisibleHeight: number
  place: (scale: number) => { left?: number; right?: number; top?: number; bottom?: number }
  origin: string
  bottomPad: number
  ready: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState<number | null>(null)
  useLayoutEffect(() => {
    if (!ready || !ref.current) return
    const visibleHeight = ref.current.offsetHeight - bottomPad
    setScale(Math.min(1, maxVisibleHeight / visibleHeight))
  }, [ready, maxVisibleHeight, bottomPad])
  const s = scale ?? 1
  return (
    <div
      className="absolute"
      style={{ ...place(s), width: PANEL_WIDTH, transform: `scale(${s})`, transformOrigin: origin, visibility: scale === null ? "hidden" : "visible" }}
    >
      <Panel windows={windows} forwardedRef={ref} />
    </div>
  )
}

// The Dock scene is rendered in a 600x375 viewport (see capture.sh) so its overlays stay legible in a 400px thumbnail.
const DOCK_SCENE = scene === "dock"

function Stage({ children, wallpaper }: { children: ReactNode; wallpaper: ReactNode }) {
  return (
    <div className="relative overflow-hidden" style={{ width: DOCK_SCENE ? 600 : SCENE_WIDTH, height: DOCK_SCENE ? 375 : SCENE_HEIGHT }}>
      {wallpaper}
      {children}
    </div>
  )
}

function MenuBarScene({ withPanel }: { withPanel: boolean }) {
  const widget = useWidgetPng()
  const overlays = useDockOverlays()
  const widgetRef = useRef<HTMLDivElement>(null)
  const [widgetCenter, setWidgetCenter] = useState<number | null>(null)
  useLayoutEffect(() => {
    const rect = widgetRef.current?.getBoundingClientRect()
    if (widget && rect) setWidgetCenter(rect.left + rect.width / 2)
  }, [widget])
  const widgetReady = widget !== null && widgetCenter !== null
  const ready = widgetReady && (withPanel || overlays !== null)
  useEffect(() => {
    if (ready) void markReady()
  }, [ready])

  const dockApps: DockApp[] = [
    { name: "Finder", icon: icons.finder, running: true },
    { name: "Safari", icon: icons.safari, running: true },
    { name: "Messages", icon: icons.messages },
    { name: "Claude (Work)", icon: icons.claude, running: true, overlay: overlays?.[WORK_ID] },
    { name: "Claude (Personal)", icon: icons.claude, running: true, overlay: overlays?.[PERSONAL_ID] },
    { name: "OpenCode", icon: icons.opencode, running: true, overlay: overlays?.[OPENCODE_ID] },
    { name: "System Settings", icon: icons.settings },
  ]

  return (
    <Stage wallpaper={<MacWallpaper theme={theme} />}>
      <MenuBar theme={theme} compact={DOCK_SCENE} widget={<WidgetImage png={widget?.png ?? null} width={widget?.width ?? 0} theme={theme} height={22} forwardedRef={widgetRef} />} />
      {withPanel && widgetCenter !== null && (
        <FittedPanel
          windows={false}
          ready
          bottomPad={MAC_BOTTOM_PAD}
          // Panel bottom keeps ~20px of wallpaper, like the reference screenshots.
          maxVisibleHeight={SCENE_HEIGHT - 20 - MENU_BAR_HEIGHT}
          origin="top left"
          place={(s) => ({
            top: MENU_BAR_HEIGHT,
            // Centered under the widget (the arrow points at it), kept inside the screen like macOS does.
            left: Math.min(widgetCenter - (PANEL_WIDTH * s) / 2, SCENE_WIDTH + 6 - PANEL_WIDTH * s),
          })}
        />
      )}
      {!withPanel && <Dock theme={theme} apps={dockApps} iconSize={80} />}
    </Stage>
  )
}

function WindowsScene() {
  const widget = useWidgetPng()
  const [panelShown, setPanelShown] = useState(false)
  useEffect(() => {
    if (widget) setPanelShown(true)
  }, [widget])
  useEffect(() => {
    if (panelShown) {
      // One extra tick so the fitted panel has its scale applied before the ready flag is set.
      const id = window.setTimeout(() => void markReady(), 50)
      return () => window.clearTimeout(id)
    }
  }, [panelShown])
  return (
    <Stage wallpaper={<WindowsWallpaper theme={theme} />}>
      <Taskbar
        theme={theme}
        icons={[
          { name: "Claude", src: icons.claude },
          { name: "OpenCode", src: icons.opencode },
        ]}
        widget={<WidgetImage png={widget?.png ?? null} width={widget?.width ?? 0} theme={theme} height={22} />}
      />
      {panelShown && (
        <FittedPanel
          windows
          ready
          bottomPad={0}
          maxVisibleHeight={SCENE_HEIGHT - TASKBAR_HEIGHT - 12 - 12}
          origin="bottom right"
          place={() => ({ right: 12, bottom: TASKBAR_HEIGHT + 12 })}
        />
      )}
    </Stage>
  )
}

/** The Settings window over the desktop wallpaper, centered like the app opens it. */
function SettingsScene() {
  return (
    <Stage wallpaper={windowsOs ? <WindowsWallpaper theme={theme} /> : <MacWallpaper theme={theme} />}>
      <div className="absolute" style={{ left: (SCENE_WIDTH - SETTINGS_WIDTH) / 2, top: (SCENE_HEIGHT - SETTINGS_HEIGHT) / 2 + 8 }}>
        <SettingsWindow page={settingsPage} windows={windowsOs} onReady={() => void markReady()} />
      </div>
    </Stage>
  )
}

function Scene() {
  if (scene === "settings") return <SettingsScene />
  if (scene === "windows") return <WindowsScene />
  return <MenuBarScene withPanel={scene !== "dock"} />
}

createRoot(document.getElementById("root") as HTMLElement).render(<Scene />)
