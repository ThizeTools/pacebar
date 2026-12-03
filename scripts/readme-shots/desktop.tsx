// Fake desktops for the README screenshots: wallpapers, macOS menu bar + Dock, Windows taskbar. All made up.
import type { CSSProperties, ReactNode, Ref } from "react"

export type Theme = "light" | "dark"

export const SCENE_WIDTH = 1200
export const SCENE_HEIGHT = 750
export const MENU_BAR_HEIGHT = 33
export const TASKBAR_HEIGHT = 48

const SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", system-ui, sans-serif'

type IconProps = { size?: number }

// ---------------------------------------------------------------------------------------------- wallpapers

// Real wallpapers, extracted by extract-wallpapers.swift (macOS Sonoma) or supplied by hand (Windows, optional).
const wallpapers = Object.fromEntries(
  Object.entries(import.meta.glob("./.wallpapers/*.jpg", { eager: true, query: "?url", import: "default" })).map(([file, url]) => [
    file.replace("./.wallpapers/", "").replace(".jpg", ""),
    url as string,
  ])
)

/** Square image on a 16:10 frame: this vertical position keeps the sky band and the hills in view. */
const MAC_WALLPAPER_POSITION = "center 38%"

export function MacWallpaper({ theme }: { theme: Theme }) {
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{ backgroundImage: `url(${wallpapers[`mac-${theme}`]})`, backgroundSize: "cover", backgroundPosition: MAC_WALLPAPER_POSITION }}
    />
  )
}

export function WindowsWallpaper({ theme }: { theme: Theme }) {
  const dark = theme === "dark"
  const image = wallpapers[`windows-${theme}`]
  if (image) {
    return (
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ backgroundImage: `url(${image})`, backgroundSize: "cover", backgroundPosition: "center" }}
      />
    )
  }
  const petal = (style: CSSProperties) => (
    <div className="absolute" style={{ borderRadius: "50%", filter: "blur(38px)", ...style }} />
  )
  return (
    <div
      className="absolute inset-0 overflow-hidden"
      style={{
        background: dark
          ? "linear-gradient(135deg, #0a1030 0%, #1b1a5c 55%, #2c1b66 100%)"
          : "linear-gradient(135deg, #a9c4ff 0%, #c9bcff 55%, #e7efff 100%)",
      }}
    >
      {petal({ left: "8%", top: "42%", width: 560, height: 380, background: dark ? "#2f5fe0" : "#6f9bff", opacity: dark ? 0.75 : 0.7, transform: "rotate(-24deg)" })}
      {petal({ left: "42%", top: "-14%", width: 520, height: 420, background: dark ? "#6b3fd8" : "#a58cff", opacity: dark ? 0.7 : 0.75, transform: "rotate(18deg)" })}
      {petal({ left: "56%", top: "46%", width: 520, height: 330, background: dark ? "#1f86e8" : "#8fd0ff", opacity: dark ? 0.6 : 0.65, transform: "rotate(-8deg)" })}
      {petal({ left: "30%", top: "22%", width: 360, height: 280, background: dark ? "#8a5cf0" : "#f2f6ff", opacity: dark ? 0.5 : 0.85, transform: "rotate(32deg)" })}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------- icons

export function BatteryIcon({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size * 0.5} viewBox="0 0 28 14" fill="none" aria-hidden>
      <rect x=".75" y=".75" width="23.5" height="12.5" rx="3.8" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.3" />
      <rect x="2.5" y="2.5" width="20" height="9" rx="2.3" fill="currentColor" />
      <path d="M25.8 4.7v4.6c1-.3 1.7-1.2 1.7-2.3s-.7-2-1.7-2.3z" fill="currentColor" fillOpacity=".5" />
    </svg>
  )
}

export function WifiIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size * 0.78} viewBox="0 0 20 15.5" fill="none" aria-hidden>
      <path d="M10 14.6 7.2 11.4a4 4 0 0 1 5.6 0z" fill="currentColor" />
      <path d="M5.2 8.5a7.2 7.2 0 0 1 9.6 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
      <path d="M2 5.2a11.7 11.7 0 0 1 16 0" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

export function SearchIcon({ size = 17 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 17 17" fill="none" aria-hidden>
      <circle cx="7.2" cy="7.2" r="5.3" stroke="currentColor" strokeWidth="1.9" />
      <path d="m11.2 11.2 4.4 4.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  )
}

export function ControlCenterIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden>
      <rect x="1" y="1.6" width="16" height="6.2" rx="3.1" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="12.9" cy="4.7" r="1.9" fill="currentColor" />
      <rect x="1" y="10.2" width="16" height="6.2" rx="3.1" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="5.1" cy="13.3" r="1.9" fill="currentColor" />
    </svg>
  )
}

function ChevronUpIcon({ size = 14 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="m2.5 9.2 4.5-4.4 4.5 4.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function SpeakerIcon({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" aria-hidden>
      <path d="M2.4 7.2h2.6L8.6 4v10L5 10.8H2.4z" fill="currentColor" />
      <path d="M11 6.3a3.7 3.7 0 0 1 0 5.4M13 4.4a6.4 6.4 0 0 1 0 9.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function WinBatteryIcon({ size = 20 }: IconProps) {
  return (
    <svg width={size} height={size * 0.55} viewBox="0 0 20 11" fill="none" aria-hidden>
      <rect x=".7" y=".7" width="15.6" height="9.6" rx="2.2" stroke="currentColor" strokeWidth="1.2" />
      <rect x="2.3" y="2.3" width="12.4" height="6.4" rx="1" fill="currentColor" />
      <path d="M17.6 3.6v3.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function StartIcon({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" aria-hidden>
      <defs>
        <linearGradient id="start-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4cc2ff" />
          <stop offset="1" stopColor="#0a6cd6" />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="9" height="9" rx="1.8" fill="url(#start-grad)" />
      <rect x="11.5" y="1.5" width="9" height="9" rx="1.8" fill="url(#start-grad)" />
      <rect x="1.5" y="11.5" width="9" height="9" rx="1.8" fill="url(#start-grad)" />
      <rect x="11.5" y="11.5" width="9" height="9" rx="1.8" fill="url(#start-grad)" />
    </svg>
  )
}

// ---------------------------------------------------------------------------------------------- widget

/** The widget image sits on the same translucent blur card the app asks the OS for (default backdrop settings). */
export function WidgetImage({
  png,
  theme,
  height,
  width,
  forwardedRef,
}: {
  png: string | null
  theme: Theme
  height: number
  /** Logical width of the image: known up front, so the widget has its final size before the PNG decodes. */
  width: number
  forwardedRef?: Ref<HTMLDivElement>
}) {
  const dark = theme === "dark"
  return (
    <div ref={forwardedRef} className="relative shrink-0" style={{ height, width }}>
      <div
        className="absolute inset-0"
        style={{
          borderRadius: 7,
          background: dark ? "rgba(255,255,255,.17)" : "rgba(0,0,0,.09)",
          backdropFilter: "blur(20px) saturate(1.4)",
        }}
      />
      {png && <img src={`data:image/png;base64,${png}`} alt="" className="relative block" style={{ height, width }} />}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------- macOS

/** `compact` (600px-wide scene): tighter gaps and no magnifier, so the bar fits on one line. */
export function MenuBar({ theme, widget, compact }: { theme: Theme; widget: ReactNode; compact?: boolean }) {
  const dark = theme === "dark"
  return (
    <div
      className="absolute inset-x-0 top-0 flex items-center justify-end"
      style={{
        height: MENU_BAR_HEIGHT,
        paddingRight: compact ? 10 : 16,
        gap: compact ? 11 : 17,
        color: dark ? "#fff" : "#111",
        fontFamily: SYSTEM_FONT,
        background: dark ? "rgba(26,22,20,.42)" : "rgba(255,255,255,.42)",
        backdropFilter: "blur(30px) saturate(1.8)",
        boxShadow: dark ? "0 1px 0 rgba(255,255,255,.06)" : "0 1px 0 rgba(0,0,0,.06)",
      }}
    >
      {widget}
      <BatteryIcon />
      <WifiIcon />
      {!compact && <SearchIcon />}
      <ControlCenterIcon />
      <span className="whitespace-pre" style={{ fontSize: 15, fontWeight: 500, letterSpacing: "-.01em" }}>
        {"Tue Nov 3  9:41 AM"}
      </span>
    </div>
  )
}

export type DockApp = {
  name: string
  icon: string
  running?: boolean
  /** Base64 PNG of a Dock overlay (140-unit canvas around the 100-unit icon tile). */
  overlay?: string | null
}

const OVERLAY_SPAN = 1.4
const OVERLAY_OFFSET = 0.2

export function Dock({ theme, apps, trashIcon, iconSize }: { theme: Theme; apps: DockApp[]; trashIcon?: string; iconSize: number }) {
  const dark = theme === "dark"
  const S = iconSize
  return (
    <div
      className="absolute left-1/2 flex items-end"
      style={{
        bottom: S * 0.12,
        transform: "translateX(-50%)",
        padding: `${S * 0.1}px ${S * 0.12}px ${S * 0.1}px`,
        gap: S * 0.03,
        borderRadius: S * 0.34,
        background: dark ? "rgba(46,40,37,.38)" : "rgba(255,255,255,.3)",
        border: `1px solid ${dark ? "rgba(255,255,255,.14)" : "rgba(255,255,255,.6)"}`,
        backdropFilter: "blur(28px) saturate(1.6)",
        boxShadow: dark ? "0 10px 34px rgba(0,0,0,.35)" : "0 10px 34px rgba(60,40,28,.22)",
      }}
    >
      {apps.map((app, i) => (
        <div key={`${app.name}-${i}`} className="relative" style={{ width: S, height: S }}>
          <img src={app.icon} alt={app.name} width={S} height={S} className="block" />
          {app.overlay && (
            <img
              src={`data:image/png;base64,${app.overlay}`}
              alt=""
              className="absolute block"
              style={{ left: -S * OVERLAY_OFFSET, top: -S * OVERLAY_OFFSET, width: S * OVERLAY_SPAN, height: S * OVERLAY_SPAN, maxWidth: "none" }}
            />
          )}
          {app.running && (
            <span
              className="absolute rounded-full"
              style={{ left: "50%", bottom: -7, width: 4, height: 4, transform: "translateX(-50%)", background: dark ? "rgba(255,255,255,.85)" : "rgba(30,20,14,.7)" }}
            />
          )}
        </div>
      ))}
      {trashIcon && (
        <>
          <div style={{ width: 1, height: S * 0.72, alignSelf: "center", margin: "0 6px", background: dark ? "rgba(255,255,255,.28)" : "rgba(40,28,20,.25)" }} />
          <div className="relative flex items-center justify-center" style={{ width: S, height: S }}>
            <img src={trashIcon} alt="Trash" className="block" style={{ width: S * 0.74, height: S * 0.74, marginTop: S * 0.04 }} />
          </div>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------------------------- Windows

export function Taskbar({ theme, icons, widget }: { theme: Theme; icons: { name: string; src: string }[]; widget: ReactNode }) {
  const dark = theme === "dark"
  const color = dark ? "#fff" : "#1b1b1b"
  return (
    <div
      className="absolute inset-x-0 bottom-0"
      style={{
        height: TASKBAR_HEIGHT,
        color,
        fontFamily: SYSTEM_FONT,
        background: dark ? "rgba(32,32,34,.82)" : "rgba(243,243,245,.82)",
        backdropFilter: "blur(40px) saturate(1.6)",
        borderTop: `1px solid ${dark ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.08)"}`,
      }}
    >
      <div className="absolute inset-y-0 left-1/2 flex items-center" style={{ transform: "translateX(-50%)", gap: 6 }}>
        <TaskbarButton dark={dark}>
          <StartIcon />
        </TaskbarButton>
        <div
          className="flex items-center"
          style={{
            width: 168,
            height: 32,
            borderRadius: 16,
            gap: 8,
            padding: "0 12px",
            fontSize: 13,
            background: dark ? "rgba(255,255,255,.09)" : "rgba(255,255,255,.75)",
            border: `1px solid ${dark ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.08)"}`,
            opacity: 0.95,
          }}
        >
          <SearchIcon size={14} />
          <span style={{ opacity: 0.72 }}>Search</span>
        </div>
        {icons.map((icon, i) => (
          <TaskbarButton key={icon.name} dark={dark} running active={i === 0}>
            <img src={icon.src} alt={icon.name} width={30} height={30} />
          </TaskbarButton>
        ))}
      </div>
      <div className="absolute inset-y-0 right-0 flex items-center" style={{ paddingRight: 10, gap: 10 }}>
        {widget}
        <div className="flex items-center" style={{ gap: 12, padding: "0 6px" }}>
          <ChevronUpIcon />
          <WifiIcon size={18} />
          <SpeakerIcon />
          <WinBatteryIcon />
        </div>
        <div className="text-right" style={{ fontSize: 12, lineHeight: "16px", padding: "0 6px" }}>
          <div>9:41 AM</div>
          <div>11/3/2026</div>
        </div>
      </div>
    </div>
  )
}

function TaskbarButton({ children, dark, running, active }: { children: ReactNode; dark: boolean; running?: boolean; active?: boolean }) {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: 40, height: 40, borderRadius: 6, background: active ? (dark ? "rgba(255,255,255,.09)" : "rgba(255,255,255,.7)") : undefined }}
    >
      {children}
      {running && (
        <span
          className="absolute"
          style={{ bottom: 1, left: "50%", width: active ? 14 : 6, height: 3, borderRadius: 2, transform: "translateX(-50%)", background: active ? "#0a78d7" : dark ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.4)" }}
        />
      )}
    </div>
  )
}
