import { cleanup, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

const platform = vi.hoisted(() => ({ mac: false, windows: false }))

vi.mock("@/lib/platform", () => ({
  isMacPlatform: () => platform.mac,
  isWindowsPlatform: () => platform.windows,
  usesRenderedWidget: () => platform.mac || platform.windows,
  widgetSurfaceName: () => (platform.windows ? "taskbar" : "menu bar"),
}))
vi.mock("@/lib/menubar-widget-image", async () => ({
  ...(await vi.importActual<typeof import("@/lib/menubar-widget-image")>("@/lib/menubar-widget-image")),
  renderMenuBarWidgetPng: vi.fn(async () => "AAAA"),
}))
vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({ minimize: vi.fn(), toggleMaximize: vi.fn(), close: vi.fn() }),
}))
vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(async () => null), isTauri: () => false }))
vi.mock("@/lib/icon-mask", () => ({ getIconMask: vi.fn(async () => null) }))
vi.mock("@/components/accounts/accounts-tab", () => ({ AccountsTab: () => <h2>Accounts</h2> }))

import { SettingsPage, normalizeSettingsPage } from "@/pages/settings"

const props = {
  plugins: [{ id: "a", name: "Alpha", enabled: true }],
  pluginsMeta: [{ id: "a", name: "Alpha", iconUrl: "a.svg", lines: [], primaryCandidates: [] }],
  onReorder: vi.fn(),
  onToggle: vi.fn(),
  themeMode: "system" as const,
  onThemeModeChange: vi.fn(),
  resetTimerDisplayMode: "relative" as const,
  onResetTimerDisplayModeChange: vi.fn(),
  startOnLogin: false,
  onStartOnLoginChange: vi.fn(),
  widgetVisible: false,
  onWidgetVisibleChange: vi.fn(),
  widgetProviderIds: null,
  onWidgetProviderIdsChange: vi.fn(),
  widgetProviderMetrics: {},
  onWidgetProviderMetricsChange: vi.fn(),
  menuBarWidgetBackdrop: { enabled: true, color: "auto" as const, opacity: 60, glass: 40, blur: 50 },
  onMenuBarWidgetBackdropChange: vi.fn(),
  menuBarWidgetStyle: "stacked" as const,
  onMenuBarWidgetStyleChange: vi.fn(),
  menuBarWidgetColors: {},
  onMenuBarWidgetColorsChange: vi.fn(),
  menuBarWidgetTextColors: { label: "mono" as const, used: "color" as const, expected: "color" as const },
  onMenuBarWidgetTextColorsChange: vi.fn(),
  menuBarWidgetToneModes: { ahead: "color" as const, onTrack: "color" as const, behind: "color" as const },
  onMenuBarWidgetToneModesChange: vi.fn(),
}

afterEach(() => {
  cleanup()
  platform.mac = false
  platform.windows = false
})

const tabNames = () => screen.getAllByRole("tab").map((tab) => tab.textContent)

describe("normalizeSettingsPage", () => {
  it("maps the old tab ids and falls back to general", () => {
    expect(normalizeSettingsPage("plugins")).toBe("providers")
    expect(normalizeSettingsPage("widget")).toBe("menubar")
    expect(normalizeSettingsPage("accounts")).toBe("accounts")
    expect(normalizeSettingsPage("colors")).toBe("colors")
    expect(normalizeSettingsPage("nope")).toBe("general")
  })

  it("keeps dock only on macOS", () => {
    expect(normalizeSettingsPage("dock")).toBe("general")
    platform.mac = true
    expect(normalizeSettingsPage("dock")).toBe("dock")
  })
})

describe("SettingsPage sidebar", () => {
  it("lists every page in order, with the Widget caption, and no Dock off macOS", () => {
    render(<SettingsPage {...props} version="1.2.3" />)
    expect(screen.getByRole("navigation", { name: "Settings" })).toBeInTheDocument()
    expect(screen.getByRole("tablist")).toHaveAttribute("aria-orientation", "vertical")
    expect(tabNames()).toEqual(["General", "Accounts", "Providers", "Metrics", "Menu Bar", "Colors", "About"])
    expect(screen.getByText("Widget")).toBeInTheDocument()
    expect(screen.getByText("1.2.3")).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: "General" })).toHaveAttribute("aria-selected", "true")
  })

  it("shows the Dock item on macOS", () => {
    platform.mac = true
    render(<SettingsPage {...props} />)
    expect(tabNames()).toEqual(["General", "Accounts", "Providers", "Metrics", "Menu Bar", "Dock", "Colors", "About"])
  })

  it("names the item Taskbar on Windows", () => {
    platform.windows = true
    render(<SettingsPage {...props} />)
    expect(tabNames()).toContain("Taskbar")
    expect(tabNames()).not.toContain("Menu Bar")
  })

  it("clicking an item shows its page", async () => {
    platform.mac = true
    render(<SettingsPage {...props} version="1.2.3" />)
    const panel = () => screen.getByRole("tabpanel")
    expect(within(panel()).getByRole("heading", { level: 2, name: "General" })).toBeInTheDocument()
    for (const [item, heading] of [
      ["Accounts", "Accounts"],
      ["Providers", "Providers"],
      ["Metrics", "Metrics"],
      ["Menu Bar", "Menu Bar"],
      ["Dock", "Dock"],
      ["Colors", "Colors"],
      ["About", "About"],
    ]) {
      await userEvent.click(screen.getByRole("tab", { name: item }))
      expect(screen.getByRole("tab", { name: item })).toHaveAttribute("aria-selected", "true")
      expect(within(panel()).getByRole("heading", { level: 2, name: heading })).toBeInTheDocument()
    }
    expect(within(panel()).getByText("Version 1.2.3")).toBeInTheDocument()
  })

  it("follows activeTab (old ids included) and reports clicks", async () => {
    const onActiveTabChange = vi.fn()
    const { rerender } = render(<SettingsPage {...props} activeTab="plugins" onActiveTabChange={onActiveTabChange} />)
    expect(screen.getByRole("tab", { name: "Providers" })).toHaveAttribute("aria-selected", "true")
    rerender(<SettingsPage {...props} activeTab="widget" onActiveTabChange={onActiveTabChange} />)
    expect(screen.getByRole("tab", { name: "Menu Bar" })).toHaveAttribute("aria-selected", "true")
    await userEvent.click(screen.getByRole("tab", { name: "Colors" }))
    expect(onActiveTabChange).toHaveBeenCalledWith("colors")
  })
})

describe("SettingsPage search", () => {
  const search = () => screen.getByRole("searchbox", { name: "Search settings" })

  it("filters the items by label or keyword and hides the captions", async () => {
    platform.mac = true
    render(<SettingsPage {...props} />)
    await userEvent.type(search(), "overlay")
    expect(tabNames()).toEqual(["Dock"])
    expect(screen.queryByText("Widget")).not.toBeInTheDocument()
    await userEvent.clear(search())
    await userEvent.type(search(), "  THEME ")
    expect(tabNames()).toEqual(["General"])
    await userEvent.clear(search())
    await userEvent.type(search(), "widget")
    expect(tabNames()).toEqual(["Metrics", "Menu Bar"])
  })

  it("shows No results when nothing matches", async () => {
    render(<SettingsPage {...props} />)
    await userEvent.type(search(), "zzzz")
    expect(screen.queryAllByRole("tab")).toHaveLength(0)
    expect(screen.getByText("No results")).toBeInTheDocument()
  })

  it("Enter selects the first match", async () => {
    const onActiveTabChange = vi.fn()
    render(<SettingsPage {...props} onActiveTabChange={onActiveTabChange} />)
    await userEvent.type(search(), "weekly{Enter}")
    expect(onActiveTabChange).toHaveBeenCalledWith("metrics")
    expect(within(screen.getByRole("tabpanel")).getByRole("heading", { level: 2, name: "Metrics" })).toBeInTheDocument()
  })

  it("Enter with no match does nothing", async () => {
    const onActiveTabChange = vi.fn()
    render(<SettingsPage {...props} onActiveTabChange={onActiveTabChange} />)
    await userEvent.type(search(), "zzzz{Enter}")
    expect(onActiveTabChange).not.toHaveBeenCalled()
  })

  it("Escape clears the query and brings the full list back", async () => {
    render(<SettingsPage {...props} />)
    await userEvent.type(search(), "colors{Escape}")
    expect(search()).toHaveValue("")
    expect(tabNames()).toHaveLength(7)
    expect(screen.getByText("Widget")).toBeInTheDocument()
  })

  it("keeps the selected page in the content even when the filter hides its item", async () => {
    render(<SettingsPage {...props} />)
    await userEvent.type(search(), "about")
    expect(tabNames()).toEqual(["About"])
    expect(within(screen.getByRole("tabpanel")).getByRole("heading", { level: 2, name: "General" })).toBeInTheDocument()
    expect(screen.queryByRole("tab", { name: "General" })).not.toBeInTheDocument()
  })
})

describe("SettingsPage window chrome", () => {
  it("has a drag strip over the sidebar and the content, and controls only off macOS", () => {
    const { container, unmount } = render(<SettingsPage {...props} />)
    expect(container.querySelectorAll("[data-tauri-drag-region]")).toHaveLength(2)
    expect(screen.getByRole("button", { name: "Fechar" })).toBeInTheDocument()
    unmount()
    platform.mac = true
    render(<SettingsPage {...props} />)
    expect(screen.queryByRole("button", { name: "Fechar" })).not.toBeInTheDocument()
  })
})
