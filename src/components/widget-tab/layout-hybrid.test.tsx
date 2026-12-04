import { cleanup, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { useState } from "react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { ColorsPane, MenuBarPane, MetricsPane } from "@/components/widget-tab/layout-hybrid"
import type { WidgetTabModel } from "@/components/widget-tab/types"
import { makeWidgetTabModel } from "@/test/widget-tab-model"

const state = vi.hoisted(() => ({ loadLabelMock: vi.fn(), saveLabelMock: vi.fn() }))

vi.mock("@/lib/settings", async () => ({
  ...(await vi.importActual<typeof import("@/lib/settings")>("@/lib/settings")),
  loadMenuBarAccountLabel: state.loadLabelMock,
  saveMenuBarAccountLabel: state.saveLabelMock,
}))
vi.mock("@/lib/menubar-widget-image", async () => ({
  ...(await vi.importActual<typeof import("@/lib/menubar-widget-image")>("@/lib/menubar-widget-image")),
  renderMenuBarWidgetPng: vi.fn(async () => "AAAA"),
}))

vi.mock("@/lib/icon-mask", () => ({
  getIconMask: vi.fn(async () => null),
}))

beforeEach(() => {
  state.loadLabelMock.mockReset().mockResolvedValue("initial")
  state.saveLabelMock.mockReset().mockResolvedValue(undefined)
})
afterEach(() => cleanup())

type PageId = "metrics" | "menubar" | "colors"

function Pane({ page, model }: { page: PageId; model: WidgetTabModel }) {
  if (page === "metrics") return <MetricsPane model={model} />
  if (page === "menubar") return <MenuBarPane model={model} />
  return <ColorsPane model={model} />
}

/** Keeps the model's values in state so edits are reflected back, like the Settings page does. */
function Stateful({ page = "menubar", initial }: { page?: PageId; initial?: Partial<WidgetTabModel> }) {
  const base = makeWidgetTabModel(initial)
  const [style, setStyle] = useState(base.style)
  const [backdrop, setBackdrop] = useState(base.backdrop)
  const [textColors, setTextColors] = useState(base.textColors)
  const [toneModes, setToneModes] = useState(base.toneModes)
  return (
    <Pane
      page={page}
      model={{
        ...base,
        style,
        onStyleChange: setStyle,
        backdrop,
        onBackdropChange: setBackdrop,
        textColors,
        onTextColorsChange: setTextColors,
        toneModes,
        onToneModesChange: setToneModes,
      }}
    />
  )
}

const header = (title: string) => screen.getByRole("button", { name: new RegExp(`^${title}`) })
const summaryOf = (title: string) => within(header(title)).getByTestId("section-summary")

describe("widget panes", () => {
  it("Menu Bar pane has the visibility switch", async () => {
    const model = makeWidgetTabModel({ visible: false })
    render(<MenuBarPane model={model} />)
    expect(screen.getByTestId("menu-bar-preview-strip")).toBeInTheDocument()
    await userEvent.click(screen.getByRole("switch", { name: "Show widget in menu bar" }))
    expect(model.onVisibleChange).toHaveBeenCalledWith(true)
  })

  it("Metrics pane lists providers and metrics compactly", () => {
    render(<MetricsPane model={makeWidgetTabModel()} />)
    expect(within(screen.getByTestId("widget-providers")).getByTestId("widget-providers-list")).toBeInTheDocument()
    expect(screen.queryByTestId("menu-bar-preview-strip")).toBeNull()
  })

  it("Colors pane shows thresholds, tone colors and text colors", () => {
    render(<ColorsPane model={makeWidgetTabModel()} />)
    expect(screen.queryByTestId("menu-bar-preview-strip")).toBeNull()
    expect(screen.getByTestId("pace-thresholds")).toBeInTheDocument()
    expect(screen.getByTestId("menu-bar-widget-tone-colors")).toBeInTheDocument()
    expect(screen.getByTestId("menu-bar-widget-text-colors")).toBeInTheDocument()
  })

  it("Menu Bar pane shows no presets, only the collapsed Layout / Background accordion with summaries", () => {
    render(<MenuBarPane model={makeWidgetTabModel()} />)
    expect(screen.queryByRole("radiogroup", { name: "Widget preset" })).toBeNull()
    expect(screen.queryByTestId("preset-summary")).toBeNull()
    for (const title of ["Layout", "Background", "Account name"]) {
      expect(header(title)).toHaveAttribute("aria-expanded", "false")
    }
    expect(summaryOf("Account name")).toHaveTextContent("Initial")
    expect(summaryOf("Layout")).toHaveTextContent("Compact")
    expect(summaryOf("Background")).toHaveTextContent("Auto · blur 50%")
    expect(screen.queryByRole("button", { name: /^Colors/ })).toBeNull()
  })

  it("accordion sections expand and collapse independently", async () => {
    render(<MenuBarPane model={makeWidgetTabModel()} />)
    await userEvent.click(header("Layout"))
    expect(screen.getByRole("radiogroup", { name: "Menu bar style" })).toBeInTheDocument()
    await userEvent.click(header("Background"))
    expect(screen.getByTestId("menu-bar-widget-backdrop")).toBeInTheDocument()
    expect(screen.getByRole("radiogroup", { name: "Menu bar style" })).toBeInTheDocument()
    await userEvent.click(header("Layout"))
    expect(screen.queryByRole("radiogroup", { name: "Menu bar style" })).toBeNull()
  })

  it("section controls call the model", async () => {
    const model = makeWidgetTabModel()
    const { unmount } = render(<MenuBarPane model={model} />)
    await userEvent.click(header("Background"))
    await userEvent.click(screen.getByRole("switch", { name: "Show background" }))
    expect(model.onBackdropChange).toHaveBeenLastCalledWith({ ...model.backdrop, enabled: false })
    unmount()
    render(<MetricsPane model={model} />)
    await userEvent.click(screen.getByLabelText("ChatGPT"))
    expect(model.onProviderIdsChange).toHaveBeenLastCalledWith(["claude"])
  })

  it("account name section shows the stored choice and saves a new one", async () => {
    state.loadLabelMock.mockResolvedValue("top")
    render(<MenuBarPane model={makeWidgetTabModel()} />)
    await waitFor(() => expect(summaryOf("Account name")).toHaveTextContent("On top"))
    await userEvent.click(header("Account name"))
    expect(screen.getByRole("radio", { name: "On top" })).toHaveAttribute("aria-checked", "true")
    await userEvent.click(screen.getByRole("radio", { name: "Beside" }))
    expect(state.saveLabelMock).toHaveBeenCalledWith("beside")
    expect(summaryOf("Account name")).toHaveTextContent("Beside")
  })
})
