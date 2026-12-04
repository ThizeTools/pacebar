import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { SideNav } from "@/components/side-nav"

const darkModeState = vi.hoisted(() => ({
  useDarkModeMock: vi.fn(() => false),
}))

const tauriState = vi.hoisted(() => ({
  invokeMock: vi.fn(() => Promise.resolve()),
}))

vi.mock("@/hooks/use-dark-mode", () => ({
  useDarkMode: darkModeState.useDarkModeMock,
}))

vi.mock("@tauri-apps/api/core", () => ({
  invoke: tauriState.invokeMock,
}))

describe("SideNav", () => {
  it("opens the settings window and navigates Home", async () => {
    const onViewChange = vi.fn()
    render(<SideNav activeView="home" onViewChange={onViewChange} plugins={[]} />)

    await userEvent.click(screen.getByRole("button", { name: "Settings" }))
    expect(tauriState.invokeMock).toHaveBeenCalledWith("open_settings_window")

    await userEvent.click(screen.getByRole("button", { name: "Home" }))
    expect(onViewChange).toHaveBeenCalledWith("home")
  })

  it("renders plugin icon button and uses brand color when appropriate", () => {
    const onViewChange = vi.fn()
    render(
      <SideNav
        activeView="home"
        onViewChange={onViewChange}
        plugins={[
          { id: "p1", name: "Plugin 1", iconUrl: "icon.svg", brandColor: "#ff0000" },
        ]}
      />
    )

    const btn = screen.getByRole("button", { name: "Plugin 1" })
    expect(btn).toBeInTheDocument()

    const icon = screen.getByRole("img", { name: "Plugin 1" })
    expect(icon).toHaveStyle({ backgroundColor: "#ff0000" })
  })

  it("falls back to currentColor (light) or white (dark) for low-contrast brand colors", () => {
    const onViewChange = vi.fn()

    // Light mode + very light color => currentColor
    darkModeState.useDarkModeMock.mockReturnValueOnce(false)
    const { rerender } = render(
      <SideNav
        activeView="home"
        onViewChange={onViewChange}
        plugins={[{ id: "p", name: "P", iconUrl: "icon.svg", brandColor: "#ffffff" }]}
      />
    )
    const pStyle = screen.getByRole("img", { name: "P" }).getAttribute("style") ?? ""
    expect(pStyle).toMatch(/background-color:\s*currentcolor/i)

    // Dark mode + very dark color => white
    darkModeState.useDarkModeMock.mockReturnValueOnce(true)
    rerender(
      <SideNav
        activeView="home"
        onViewChange={onViewChange}
        plugins={[{ id: "p2", name: "P2", iconUrl: "icon.svg", brandColor: "#000000" }]}
      />
    )
    const p2Style = screen.getByRole("img", { name: "P2" }).getAttribute("style") ?? ""
    expect(p2Style).toContain("rgb(255, 255, 255)")
  })

  it("does not render a Help button", () => {
    const onViewChange = vi.fn()
    render(<SideNav activeView="home" onViewChange={onViewChange} plugins={[]} />)

    expect(screen.queryByRole("button", { name: "Help" })).not.toBeInTheDocument()
  })

  it("keeps provider buttons anchored at the bottom", () => {
    const onViewChange = vi.fn()
    render(
      <SideNav
        activeView="home"
        onViewChange={onViewChange}
        plugins={[{ id: "p", name: "Provider", iconUrl: "icon.svg" }]}
      />
    )

    const nav = screen.getByRole("navigation")
    expect(nav.firstElementChild).toHaveClass("flex-1")

    const buttons = screen.getAllByRole("button").map((button) => button.getAttribute("aria-label"))
    expect(buttons).toEqual(["Settings", "Provider", "Home"])
  })

  it("marks the active item with a rounded amber tint and no left bar", () => {
    render(
      <SideNav
        activeView="p1"
        onViewChange={vi.fn()}
        plugins={[
          { id: "p1", name: "Plugin 1", iconUrl: "a.svg" },
          { id: "p2", name: "Plugin 2", iconUrl: "b.svg" },
        ]}
      />
    )
    const active = screen.getByRole("button", { name: "Plugin 1" })
    expect(active).toHaveClass("bg-page-accent/15", "rounded-lg")
    expect(active.className).not.toContain("before:")
    expect(screen.getByRole("button", { name: "Plugin 2" })).not.toHaveClass("bg-page-accent/15")
    expect(screen.getByRole("button", { name: "Home" })).not.toHaveClass("bg-page-accent/15")
  })

  describe("anchor", () => {
    const plugins = [
      { id: "p1", name: "Plugin 1", iconUrl: "a.svg" },
      { id: "p2", name: "Plugin 2", iconUrl: "b.svg" },
    ]
    const order = () =>
      screen
        .getAllByRole("button")
        .map((button) => button.getAttribute("aria-label"))

    it("bottom (default): Settings, plugins, Home, with the spacer on top", () => {
      const { container } = render(<SideNav activeView="home" onViewChange={vi.fn()} plugins={plugins} />)
      expect(order()).toEqual(["Settings", "Plugin 1", "Plugin 2", "Home"])
      expect(container.querySelector("nav")!.firstElementChild).toHaveClass("flex-1")
    })

    it("top: same order (Settings, plugins, Home), with the spacer at the bottom", () => {
      const { container } = render(<SideNav activeView="home" onViewChange={vi.fn()} plugins={plugins} anchor="top" />)
      expect(order()).toEqual(["Settings", "Plugin 1", "Plugin 2", "Home"])
      expect(container.querySelector("nav")!.lastElementChild).toHaveClass("flex-1")
    })

    it("has no Quit button without onQuit", () => {
      render(<SideNav activeView="home" onViewChange={vi.fn()} plugins={plugins} />)
      expect(screen.queryByRole("button", { name: "Quit" })).not.toBeInTheDocument()
    })

    it("calls onQuit when Quit is clicked", async () => {
      const onQuit = vi.fn()
      render(<SideNav activeView="home" onViewChange={vi.fn()} plugins={plugins} onQuit={onQuit} />)
      await userEvent.click(screen.getByRole("button", { name: "Quit" }))
      expect(onQuit).toHaveBeenCalledTimes(1)
    })

    it("top: Quit is the last button", () => {
      render(<SideNav activeView="home" onViewChange={vi.fn()} plugins={plugins} anchor="top" onQuit={vi.fn()} />)
      expect(order()).toEqual(["Settings", "Plugin 1", "Plugin 2", "Home", "Quit"])
    })

    it("bottom: Quit is the first button", () => {
      render(<SideNav activeView="home" onViewChange={vi.fn()} plugins={plugins} anchor="bottom" onQuit={vi.fn()} />)
      expect(order()).toEqual(["Quit", "Settings", "Plugin 1", "Plugin 2", "Home"])
    })

    it("keeps navigation working when anchored to the top", async () => {
      const onViewChange = vi.fn()
      render(<SideNav activeView="home" onViewChange={onViewChange} plugins={plugins} anchor="top" />)
      await userEvent.click(screen.getByRole("button", { name: "Plugin 2" }))
      expect(onViewChange).toHaveBeenCalledWith("p2")
    })
  })
})
