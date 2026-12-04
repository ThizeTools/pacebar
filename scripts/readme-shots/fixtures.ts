// Fully fictional data for the README screenshots, in the same shapes the real app uses.
import type { DisplayPluginState } from "@/hooks/app/use-app-plugin-views"
import type { PluginState } from "@/hooks/app/types"
import type { NavPlugin } from "@/components/side-nav"
import type { PluginMeta, PluginOutput } from "@/lib/plugin-types"
import { accountLabel } from "@/lib/claude-desktop"
import { getIconMask } from "@/lib/icon-mask"
import { DEFAULT_PACE_THRESHOLDS, type PluginSettings } from "@/lib/settings"
import { buildTaskbarPayload, type TaskbarPayload, type TaskbarProvider } from "@/lib/taskbar-payload"
import { buildWidgetRows } from "@/lib/widget-rows"
import claudeSvg from "../../plugins/claude/icon.svg?raw"
import codexSvg from "../../plugins/codex/icon.svg?raw"
import opencodeSvg from "../../plugins/opencode-go/icon.svg?raw"

/** Plugin icons as base64 data URLs, like the real list_plugins hands them to the UI. */
const svgDataUrl = (svg: string) => `data:image/svg+xml;base64,${btoa(svg)}`
const claudeIcon = svgDataUrl(claudeSvg)
const codexIcon = svgDataUrl(codexSvg)
const opencodeIcon = svgDataUrl(opencodeSvg)

export const WORK_ID = "claude@3f9a21c7"
export const PERSONAL_ID = "claude@b84e60d2"
export const CODEX_ID = "codex"
export const OPENCODE_ID = "opencode-go"

const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR
const WEEK = 7 * DAY

/** Wall-clock of the scene; every reset time and pace is derived from it. */
export const NOW = Date.now()

/** A used/expected pair for one limit window, plus when it resets (ms from now). */
type Limit = { used: number; expected: number; resetsInMs: number }

const CLAUDE_LINES: PluginMeta["lines"] = [
  { type: "progress", label: "Session", scope: "overview" },
  { type: "progress", label: "Weekly", scope: "overview" },
  { type: "progress", label: "Sonnet", scope: "detail" },
  { type: "progress", label: "Fable", scope: "detail" },
  { type: "progress", label: "Extra Usage", scope: "overview" },
]

const CODEX_LINES: PluginMeta["lines"] = [
  { type: "progress", label: "Session", scope: "overview" },
  { type: "progress", label: "Weekly", scope: "overview" },
  { type: "progress", label: "Spark", scope: "detail" },
  { type: "progress", label: "Spark Weekly", scope: "detail" },
  { type: "text", label: "Extra Usage", scope: "detail" },
  { type: "progress", label: "Credit Limit", scope: "detail" },
]

const OPENCODE_LINES: PluginMeta["lines"] = [
  { type: "progress", label: "Session", scope: "overview" },
  { type: "progress", label: "Weekly", scope: "overview" },
  { type: "progress", label: "Monthly", scope: "detail" },
]

/** Account instances are named "<Provider> · <account>", like the real app does. */
export const PLUGINS_META: PluginMeta[] = [
  {
    id: WORK_ID,
    name: "Claude · Work",
    iconUrl: claudeIcon,
    brandColor: "#DE7356",
    lines: CLAUDE_LINES,
    primaryCandidates: ["Session", "Weekly", "Extra Usage"],
  },
  {
    id: PERSONAL_ID,
    name: "Claude · Personal",
    iconUrl: claudeIcon,
    brandColor: "#DE7356",
    lines: CLAUDE_LINES,
    primaryCandidates: ["Session", "Weekly", "Extra Usage"],
  },
  {
    id: CODEX_ID,
    name: "ChatGPT",
    iconUrl: codexIcon,
    brandColor: "#74AA9C",
    lines: CODEX_LINES,
    primaryCandidates: ["Session", "Weekly"],
  },
  {
    id: OPENCODE_ID,
    name: "OpenCode",
    iconUrl: opencodeIcon,
    brandColor: "#000000",
    lines: OPENCODE_LINES,
    primaryCandidates: ["Session", "Weekly"],
  },
]

/**
 * Progress line whose pace marker lands on `expected`: the period length is derived from the time left, so the
 * app's own math (elapsed share of the period) gives exactly the expected percentage.
 */
function progressLine(label: string, limit: Limit): PluginOutput["lines"][number] {
  const periodDurationMs = Math.round(limit.resetsInMs / (1 - limit.expected / 100))
  return {
    type: "progress",
    label,
    used: limit.used,
    limit: 100,
    format: { kind: "percent" },
    resetsAt: new Date(NOW + limit.resetsInMs).toISOString(),
    periodDurationMs,
  }
}

function output(
  meta: PluginMeta,
  plan: string | undefined,
  limits: { label: string; limit: Limit }[]
): PluginState {
  const data: PluginOutput = {
    providerId: meta.id,
    displayName: meta.name,
    plan,
    iconUrl: meta.iconUrl,
    lines: limits.map(({ label, limit }) => progressLine(label, limit)),
  }
  return { data, loading: false, error: null, lastManualRefreshAt: null, lastUpdatedAt: NOW - 2 * MIN }
}

// A few seconds of slack on the countdowns, so "2h 10m" does not tick over to "2h 9m" between render and capture.
const SLACK = 20_000

const metaById = (id: string) => PLUGINS_META.find((meta) => meta.id === id)!

export const PLUGIN_STATES: Record<string, PluginState> = {
  [WORK_ID]: output(metaById(WORK_ID), "Max", [
    { label: "Session", limit: { used: 58, expected: 45, resetsInMs: 2 * HOUR + 10 * MIN + SLACK } },
    { label: "Weekly", limit: { used: 61, expected: 70, resetsInMs: 2 * DAY + 5 * HOUR + SLACK } },
  ]),
  [PERSONAL_ID]: output(metaById(PERSONAL_ID), "Pro", [
    { label: "Session", limit: { used: 9, expected: 30, resetsInMs: 3 * HOUR + 30 * MIN + SLACK } },
    { label: "Weekly", limit: { used: 18, expected: 40, resetsInMs: 4 * DAY + 4 * HOUR + 48 * MIN + SLACK } },
  ]),
  [CODEX_ID]: output(metaById(CODEX_ID), "Plus", [
    { label: "Session", limit: { used: 12, expected: 50, resetsInMs: 2 * HOUR + 30 * MIN + SLACK } },
    { label: "Weekly", limit: { used: 44, expected: 60, resetsInMs: 2 * DAY + 16 * HOUR + 48 * MIN + SLACK } },
  ]),
  [OPENCODE_ID]: output(metaById(OPENCODE_ID), undefined, [
    { label: "Weekly", limit: { used: 30, expected: 52, resetsInMs: Math.round(0.48 * WEEK) + SLACK } },
  ]),
}

/** What the panel's Home page shows: Claude Work, Claude Personal, ChatGPT. */
export const PANEL_PLUGIN_IDS = [WORK_ID, PERSONAL_ID, CODEX_ID]

export const PANEL_PLUGINS: DisplayPluginState[] = PANEL_PLUGIN_IDS.map((id) => ({
  meta: metaById(id),
  ...PLUGIN_STATES[id],
}))

export const NAV_PLUGINS: NavPlugin[] = PANEL_PLUGINS.map(({ meta }) => ({
  id: meta.id,
  name: meta.name,
  iconUrl: meta.iconUrl,
  brandColor: meta.brandColor,
}))

/**
 * Taskbar payload for the given providers, built like use-taskbar-widget-sync does: widget rows (pace tones) →
 * payload → icon masks, and the account name on the Claude accounts (2+ registered).
 */
export async function buildPayload(providerIds: string[]): Promise<TaskbarPayload> {
  const pluginSettings: PluginSettings = { order: PLUGINS_META.map((meta) => meta.id), disabled: [] }
  const rows = buildWidgetRows({
    pluginsMeta: PLUGINS_META,
    pluginSettings,
    pluginStates: PLUGIN_STATES,
    widgetProviderIds: providerIds,
    paceThresholds: DEFAULT_PACE_THRESHOLDS,
    nowMs: NOW,
  })
  const draft = buildTaskbarPayload(rows)
  const names = new Map(rows.map((row) => [row.id, row.name]))
  const providers: TaskbarProvider[] = await Promise.all(
    draft.providers.map(async ({ iconUrl, ...provider }) => ({
      ...provider,
      ...(provider.id.startsWith("claude@")
        ? { accountName: accountLabel(names.get(provider.id) ?? provider.id) }
        : {}),
      iconMask: await getIconMask(iconUrl),
    }))
  )
  return { providers, tooltip: draft.tooltip }
}

/** Menu bar / taskbar widget: Work, Personal, ChatGPT. */
export const WIDGET_PROVIDER_IDS = [WORK_ID, PERSONAL_ID, CODEX_ID]
/** Dock overlays: the two Claude accounts and OpenCode. */
export const DOCK_PROVIDER_IDS = [WORK_ID, PERSONAL_ID, OPENCODE_ID]

export const APP_VERSION = "2.0.0"
