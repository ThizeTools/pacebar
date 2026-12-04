import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
  mac: false,
  minimize: vi.fn(),
  toggleMaximize: vi.fn(),
  close: vi.fn(),
}))

vi.mock("@/lib/platform", () => ({ isMacPlatform: () => state.mac }))
vi.mock("@tauri-apps/api/window", () => ({
  getCurrentWindow: () => ({ minimize: state.minimize, toggleMaximize: state.toggleMaximize, close: state.close }),
}))

import { WindowControls } from "@/components/window-titlebar"

afterEach(() => {
  cleanup()
  state.mac = false
  vi.clearAllMocks()
})

describe("WindowControls", () => {
  it("renders nothing on macOS", () => {
    state.mac = true
    const { container } = render(<WindowControls />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders minimize, maximize and close elsewhere, wired to the window", async () => {
    render(<WindowControls />)
    expect(screen.getAllByRole("button")).toHaveLength(3)
    await userEvent.click(screen.getByRole("button", { name: "Minimizar" }))
    await userEvent.click(screen.getByRole("button", { name: "Maximizar" }))
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }))
    expect(state.minimize).toHaveBeenCalledTimes(1)
    expect(state.toggleMaximize).toHaveBeenCalledTimes(1)
    expect(state.close).toHaveBeenCalledTimes(1)
  })
})
