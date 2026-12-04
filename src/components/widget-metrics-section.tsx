import { SettingsPageHeader } from "@/components/settings/settings-ui";
import { DockOverlaySection } from "@/components/widget-tab/dock-overlay-section";
import { ColorsPane, MenuBarPane, MetricsPane } from "@/components/widget-tab/layout-hybrid";
import type { WidgetPluginConfig, WidgetTabModel } from "@/components/widget-tab/types";
import type { PluginMeta } from "@/lib/plugin-types";
import { widgetSurfaceName } from "@/lib/platform";
import {
  type MenuBarWidgetBackdrop,
  type MenuBarWidgetColors,
  type MenuBarWidgetStyle,
  type MenuBarWidgetTextColors,
  type MenuBarWidgetToneModes,
  type WidgetProviderIds,
  type WidgetProviderMetrics,
} from "@/lib/settings";

export type { WidgetPluginConfig };

export interface WidgetMetricsSectionProps {
  plugins: WidgetPluginConfig[];
  pluginsMeta: PluginMeta[];
  widgetVisible: boolean;
  onWidgetVisibleChange: (value: boolean) => void;
  widgetProviderIds: WidgetProviderIds;
  onWidgetProviderIdsChange: (value: WidgetProviderIds) => void;
  widgetProviderMetrics: WidgetProviderMetrics;
  onWidgetProviderMetricsChange: (value: WidgetProviderMetrics) => void;
  menuBarWidgetBackdrop: MenuBarWidgetBackdrop;
  onMenuBarWidgetBackdropChange: (value: MenuBarWidgetBackdrop) => void;
  menuBarWidgetStyle: MenuBarWidgetStyle;
  onMenuBarWidgetStyleChange: (value: MenuBarWidgetStyle) => void;
  menuBarWidgetColors: MenuBarWidgetColors;
  onMenuBarWidgetColorsChange: (value: MenuBarWidgetColors) => void;
  menuBarWidgetTextColors: MenuBarWidgetTextColors;
  onMenuBarWidgetTextColorsChange: (value: MenuBarWidgetTextColors) => void;
  menuBarWidgetToneModes: MenuBarWidgetToneModes;
  onMenuBarWidgetToneModesChange: (value: MenuBarWidgetToneModes) => void;
}

/** Bundles the section's props into the model the widget tab works with. */
export function buildWidgetTabModel(props: WidgetMetricsSectionProps): WidgetTabModel {
  return {
    visible: props.widgetVisible,
    onVisibleChange: props.onWidgetVisibleChange,
    style: props.menuBarWidgetStyle,
    onStyleChange: props.onMenuBarWidgetStyleChange,
    backdrop: props.menuBarWidgetBackdrop,
    onBackdropChange: props.onMenuBarWidgetBackdropChange,
    colors: props.menuBarWidgetColors,
    onColorsChange: props.onMenuBarWidgetColorsChange,
    textColors: props.menuBarWidgetTextColors,
    onTextColorsChange: props.onMenuBarWidgetTextColorsChange,
    toneModes: props.menuBarWidgetToneModes,
    onToneModesChange: props.onMenuBarWidgetToneModesChange,
    plugins: props.plugins,
    pluginsMeta: props.pluginsMeta,
    providerIds: props.widgetProviderIds,
    onProviderIdsChange: props.onWidgetProviderIdsChange,
    providerMetrics: props.widgetProviderMetrics,
    onProviderMetricsChange: props.onWidgetProviderMetricsChange,
  };
}

export type WidgetPageId = "metrics" | "menubar" | "dock" | "colors";

/** One page of the Widget group of Settings (same on macOS menu bar and Windows taskbar). */
export function WidgetPage({ page, ...props }: { page: WidgetPageId } & WidgetMetricsSectionProps) {
  const model = buildWidgetTabModel(props);
  const surfaceTitle = widgetSurfaceName() === "menu bar" ? "Menu Bar" : "Taskbar";
  return (
    <section data-testid={`widget-page-${page}`}>
      {page === "metrics" && (
        <>
          <SettingsPageHeader
            title="Metrics"
            description="What the menu bar widget and the Dock show. Menu Bar and Dock can override it."
          />
          <MetricsPane model={model} />
        </>
      )}
      {page === "menubar" && (
        <>
          <SettingsPageHeader title={surfaceTitle} />
          <MenuBarPane model={model} />
        </>
      )}
      {page === "dock" && (
        <>
          <SettingsPageHeader title="Dock" />
          <DockOverlaySection model={model} />
        </>
      )}
      {page === "colors" && (
        <>
          <SettingsPageHeader title="Colors" />
          <ColorsPane model={model} />
        </>
      )}
    </section>
  );
}
