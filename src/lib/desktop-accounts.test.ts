import { describe, expect, it } from "vitest"
import { accountLabel, desktopAccountId, multipleAccounts } from "@/lib/desktop-accounts"

describe("accountLabel", () => {
  it("keeps the part after the last separator", () => {
    expect(accountLabel("Claude · ThizeMl")).toBe("ThizeMl")
    expect(accountLabel("Claude · Team · Work")).toBe("Work")
  })

  it("keeps a name without the separator whole", () => {
    expect(accountLabel("Claude Work")).toBe("Claude Work")
  })
})

describe("desktopAccountId", () => {
  it("returns the account id of a Claude account instance", () => {
    expect(desktopAccountId("codex@1a2b3c4d")).toBe("1a2b3c4d")
    expect(desktopAccountId("claude@1a2b3c4d")).toBe("1a2b3c4d")
  })

  it("returns null for other plugins and the bare Claude plugin", () => {
    expect(desktopAccountId("copilot@1a2b3c4d")).toBeNull()
    expect(desktopAccountId("claude")).toBeNull()
    expect(desktopAccountId("claude@")).toBeNull()
  })
})

it("labels multiple accounts separately for each app", () => {
  const meta = [{ id: "codex@a" }, { id: "codex@b" }, { id: "claude@c" }]
  expect(multipleAccounts(meta, "codex@b")).toBe(true)
  expect(multipleAccounts(meta, "claude@c")).toBe(false)
})
