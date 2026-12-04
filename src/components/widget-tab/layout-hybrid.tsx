import { useEffect, useState } from "react"
import { AccountLabelPicker, MENU_BAR_ACCOUNT_LABEL_NAMES } from "@/components/widget-tab/account-label-picker"
import { BackdropControls } from "@/components/widget-tab/backdrop-controls"
import { ResetColorsButton, TextColorRows, ToneRows } from "@/components/widget-tab/color-rows"
import { MenuBarPreviewStrip } from "@/components/widget-tab/menu-bar-preview-strip"
import { PaceThresholds } from "@/components/widget-tab/pace-thresholds"
import { ProvidersList } from "@/components/widget-tab/providers-list"
import { Section } from "@/components/widget-tab/section"
import { StylePicker } from "@/components/widget-tab/style-picker"
import { summarizeBackdrop, summarizeStyle } from "@/components/widget-tab/summaries"
import { OverrideNote, SurfaceOverrides, withOverrides } from "@/components/widget-tab/surface-overrides"
import type { WidgetTabModel } from "@/components/widget-tab/types"
import { useSurfaceOverrides } from "@/components/widget-tab/use-surface-overrides"
import { Switch } from "@/components/ui/switch"
import { SettingsGroup, SettingsRow } from "@/components/settings/settings-ui"
import { widgetSurfaceName } from "@/lib/platform"
import {
  DEFAULT_MENU_BAR_ACCOUNT_LABEL,
  loadMenuBarAccountLabel,
  saveMenuBarAccountLabel,
  type MenuBarAccountLabel,
} from "@/lib/settings"

type SectionId = "layout" | "background" | "account"

const PANE_HEADING = "pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"

/** The Menu Bar / Taskbar pane: preview, visibility switch, the Layout / Background accordion, then the overrides. */
export function MenuBarPane({ model: globalModel }: { model: WidgetTabModel }) {
  const surface = widgetSurfaceName()
  const [overrides, setOverrides] = useSurfaceOverrides("menuBar")
  // The preview follows this surface's own providers / colors.
  const model = withOverrides(globalModel, overrides)
  const [accountLabel, setAccountLabel] = useState<MenuBarAccountLabel>(DEFAULT_MENU_BAR_ACCOUNT_LABEL)
  const [openSections, setOpenSections] = useState<ReadonlySet<SectionId>>(new Set())
  const sectionProps = (id: SectionId) => ({
    open: openSections.has(id),
    onOpenChange: (open: boolean) =>
      setOpenSections((current) => {
        const next = new Set(current)
        if (open) next.add(id)
        else next.delete(id)
        return next
      }),
  })

  useEffect(() => {
    let cancelled = false
    loadMenuBarAccountLabel()
      .then((stored) => {
        if (!cancelled) setAccountLabel(stored)
      })
      .catch((error) => console.error("Failed to load menu bar account label:", error))
    return () => {
      cancelled = true
    }
  }, [])

  const saveAccountLabel = (next: MenuBarAccountLabel) => {
    setAccountLabel(next)
    saveMenuBarAccountLabel(next).catch((error) => console.error("Failed to save menu bar account label:", error))
  }

  return (
    <div className="space-y-3">
      <MenuBarPreviewStrip model={model} label="Live preview" accountLabel={accountLabel} />

      <SettingsGroup className="mb-0">
        <SettingsRow asLabel label={`Show widget in ${surface}`}>
          <Switch
            key={`widget-visible-${model.visible}`}
            aria-label={`Show widget in ${surface}`}
            checked={model.visible}
            onCheckedChange={(checked) => model.onVisibleChange(checked === true)}
          />
        </SettingsRow>
      </SettingsGroup>

      <div className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60">
        <Section title="Layout" summary={summarizeStyle(model.style)} {...sectionProps("layout")}>
          <StylePicker model={model} variant="thumbs" />
        </Section>
        <Section title="Background" summary={summarizeBackdrop(model.backdrop)} {...sectionProps("background")}>
          <BackdropControls model={model} />
        </Section>
        <Section title="Account name" summary={MENU_BAR_ACCOUNT_LABEL_NAMES[accountLabel]} {...sectionProps("account")}>
          <AccountLabelPicker value={accountLabel} onChange={saveAccountLabel} />
        </Section>
      </div>

      <SurfaceOverrides model={globalModel} surface="menuBar" overrides={overrides} onChange={setOverrides} />
    </div>
  )
}

/** The Colors pane: pace thresholds, tone colors and text colors. Global unless a surface overrides the colors. */
export function ColorsPane({ model }: { model: WidgetTabModel }) {
  return (
    <>
      <div className="space-y-3 rounded-xl border border-border/60 bg-settings-group px-3 py-3" data-testid="widget-colors">
        <div>
          <h3 className={PANE_HEADING}>Pace thresholds</h3>
          <PaceThresholds />
        </div>
        <div>
          <ToneRows model={model} />
          <TextColorRows model={model} />
          <div className="flex justify-end pt-1">
            <ResetColorsButton model={model} />
          </div>
        </div>
      </div>
      <OverrideNote part="colors" />
    </>
  )
}

/** The Metrics pane: which providers and metrics the widget and the Dock show. Menu Bar and Dock can override it. */
export function MetricsPane({ model }: { model: WidgetTabModel }) {
  return (
    <>
      <div
        className="overflow-hidden rounded-xl border border-border/60 bg-settings-group px-3 py-2"
        data-testid="widget-providers"
      >
        <ProvidersList model={model} variant="compact" />
      </div>
      <OverrideNote part="providers" />
    </>
  )
}
