import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { SegmentedControl, SettingsGroup, SettingsPageHeader, SettingsRow } from "@/components/settings/settings-ui"

afterEach(() => cleanup())

describe("SegmentedControl", () => {
  const options = [
    { value: "a", label: "Alpha", hint: "first" },
    { value: "b", label: "Beta" },
  ]

  it("is a radiogroup with the current option checked", () => {
    render(<SegmentedControl ariaLabel="Pick" value="a" options={options} onChange={vi.fn()} />)
    expect(screen.getByRole("radiogroup", { name: "Pick" })).toBeInTheDocument()
    expect(screen.getByRole("radio", { name: /Alpha/ })).toHaveAttribute("aria-checked", "true")
    expect(screen.getByRole("radio", { name: "Beta" })).toHaveAttribute("aria-checked", "false")
    expect(screen.getByText("first")).toBeInTheDocument()
  })

  it("reports the clicked option", async () => {
    const onChange = vi.fn()
    render(<SegmentedControl ariaLabel="Pick" value="a" options={options} onChange={onChange} />)
    await userEvent.click(screen.getByRole("radio", { name: "Beta" }))
    expect(onChange).toHaveBeenCalledWith("b")
  })
})

describe("settings layout primitives", () => {
  it("renders header, group caption, rows and footer", () => {
    render(
      <>
        <SettingsPageHeader title="Title" description="Desc" action={<button>Act</button>} />
        <SettingsGroup title="Cap" footer="Foot">
          <SettingsRow label="Row" description="Row desc">
            <span>right</span>
          </SettingsRow>
        </SettingsGroup>
      </>
    )
    expect(screen.getByRole("heading", { name: "Title" })).toBeInTheDocument()
    for (const text of ["Desc", "Act", "Cap", "Foot", "Row", "Row desc", "right"]) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
  })
})
