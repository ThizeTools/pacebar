import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { QuitDialog } from "@/components/quit-dialog"

describe("QuitDialog", () => {
  it("renders title and body", () => {
    render(<QuitDialog onCancel={vi.fn()} onConfirm={vi.fn()} />)
    expect(screen.getByRole("alertdialog", { name: "Quit Pacebar?" })).toBeInTheDocument()
    expect(screen.getByText("Usage stops updating until you open Pacebar again.")).toBeInTheDocument()
  })

  it("Cancel calls onCancel", async () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    render(<QuitDialog onCancel={onCancel} onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("Quit calls onConfirm", async () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    render(<QuitDialog onCancel={onCancel} onConfirm={onConfirm} />)
    await userEvent.click(screen.getByRole("button", { name: "Quit" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onCancel).not.toHaveBeenCalled()
  })

  it("Escape calls onCancel", async () => {
    const onCancel = vi.fn()
    render(<QuitDialog onCancel={onCancel} onConfirm={vi.fn()} />)
    await userEvent.keyboard("{Escape}")
    expect(onCancel).toHaveBeenCalledTimes(1)
  })

  it("backdrop click calls onCancel, card click does not", async () => {
    const onCancel = vi.fn()
    const { container } = render(<QuitDialog onCancel={onCancel} onConfirm={vi.fn()} />)

    await userEvent.click(screen.getByText("Quit Pacebar?"))
    expect(onCancel).not.toHaveBeenCalled()

    await userEvent.click(container.firstElementChild as HTMLElement)
    expect(onCancel).toHaveBeenCalledTimes(1)
  })
})
