import { useState, type ComponentType, type KeyboardEvent } from "react";
import { Dock, Info, ListChecks, Palette, PanelTop, Plug, Search, SlidersHorizontal, Users } from "lucide-react";
import { AccountsTab } from "@/components/accounts/accounts-tab";
import { PacebarIcon } from "@/components/pacebar-icon";
import { AboutPage } from "@/components/settings/about-page";
import { GeneralPage } from "@/components/settings/general-page";
import { ProvidersPage, type PluginConfig } from "@/components/settings/providers-page";
import { WidgetPage, type WidgetPageId } from "@/components/widget-metrics-section";
import { WindowControls } from "@/components/window-titlebar";
import { isMacPlatform, widgetSurfaceName } from "@/lib/platform";
import {
  type ResetTimerDisplayMode,
  type ThemeMode,
  type MenuBarWidgetBackdrop,
  type MenuBarWidgetColors,
  type MenuBarWidgetTextColors,
  type MenuBarWidgetToneModes,
  type MenuBarWidgetStyle,
  type WidgetProviderIds,
  type WidgetProviderMetrics,
} from "@/lib/settings";
import type { PluginMeta } from "@/lib/plugin-types";
import { cn } from "@/lib/utils";

export type SettingsPageId =
  | "general"
  | "accounts"
  | "providers"
  | "metrics"
  | "menubar"
  | "dock"
  | "colors"
  | "about";

const PAGE_IDS: readonly SettingsPageId[] = [
  "general",
  "accounts",
  "providers",
  "metrics",
  "menubar",
  "dock",
  "colors",
  "about",
];

/** Maps a page id (or an old tab id: "plugins", "widget") to a valid page; unknown ids fall back to General. */
export function normalizeSettingsPage(id: string): SettingsPageId {
  if (id === "plugins") return "providers";
  if (id === "widget") return "menubar";
  if (id === "dock" && !isMacPlatform()) return "general";
  return (PAGE_IDS as readonly string[]).includes(id) ? (id as SettingsPageId) : "general";
}

type PageEntry = {
  kind: "page";
  id: SettingsPageId;
  label: string;
  color: string;
  Icon: ComponentType<{ className?: string }>;
  /** Extra words the sidebar search matches besides the label. */
  keywords: string[];
};

type NavEntry = { kind: "caption"; label: string } | PageEntry;

function navEntries(): NavEntry[] {
  return [
    {
      kind: "page",
      id: "general",
      label: "General",
      color: "#6B6B70",
      Icon: SlidersHorizontal,
      keywords: [
        "theme", "appearance", "light", "dark", "system", "reset timers", "countdown", "clock",
        "start on login", "launch at login", "auto refresh", "refresh",
      ],
    },
    {
      kind: "page",
      id: "accounts",
      label: "Accounts",
      color: "#378ADD",
      Icon: Users,
      keywords: ["account", "sign in", "login", "add account", "api key", "claude desktop", "rename", "remove"],
    },
    {
      kind: "page",
      id: "providers",
      label: "Providers",
      color: "#7F77DD",
      Icon: Plug,
      keywords: ["plugins", "enable", "disable", "turn on", "order", "reorder"],
    },
    { kind: "caption", label: "Widget" },
    {
      kind: "page",
      id: "metrics",
      label: "Metrics",
      color: "#D85A30",
      Icon: ListChecks,
      keywords: ["providers shown", "session", "weekly", "widget"],
    },
    {
      kind: "page",
      id: "menubar",
      label: widgetSurfaceName() === "menu bar" ? "Menu Bar" : "Taskbar",
      color: "#BA7517",
      Icon: PanelTop,
      keywords: [
        "menu bar", "taskbar", "widget", "show widget", "layout", "background", "blur", "account name",
        "initial", "tag", "overrides",
      ],
    },
    ...(isMacPlatform()
      ? [
          {
            kind: "page" as const,
            id: "dock" as const,
            label: "Dock",
            color: "#1D9E75",
            Icon: Dock,
            keywords: ["overlay", "icon", "accessibility"],
          },
        ]
      : []),
    {
      kind: "page",
      id: "colors",
      label: "Colors",
      color: "#D4537E",
      Icon: Palette,
      keywords: ["pace", "thresholds", "green", "yellow", "red", "text color", "tone"],
    },
    {
      kind: "page",
      id: "about",
      label: "About",
      color: "#5F5E5A",
      Icon: Info,
      keywords: ["version", "github", "releases", "update", "fork"],
    },
  ];
}

/** True when the (trimmed, lowercase) query is part of the page's label or any of its keywords. */
function pageMatches(entry: PageEntry, query: string): boolean {
  return [entry.label, ...entry.keywords].some((text) => text.toLowerCase().includes(query));
}

interface SettingsPageProps {
  plugins: PluginConfig[];
  onReorder: (orderedIds: string[]) => void;
  onToggle: (id: string) => void;
  themeMode: ThemeMode;
  onThemeModeChange: (value: ThemeMode) => void;
  resetTimerDisplayMode: ResetTimerDisplayMode;
  onResetTimerDisplayModeChange: (value: ResetTimerDisplayMode) => void;
  startOnLogin: boolean;
  onStartOnLoginChange: (value: boolean) => void;
  widgetVisible: boolean;
  onWidgetVisibleChange: (value: boolean) => void;
  pluginsMeta: PluginMeta[];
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
  activeTab?: string;
  onActiveTabChange?: (tab: string) => void;
  version?: string;
}

/** The Settings window: one sidebar with every page (macOS System Settings style). */
export function SettingsPage({
  plugins,
  onReorder,
  onToggle,
  themeMode,
  onThemeModeChange,
  resetTimerDisplayMode,
  onResetTimerDisplayModeChange,
  startOnLogin,
  onStartOnLoginChange,
  widgetVisible,
  onWidgetVisibleChange,
  pluginsMeta,
  widgetProviderIds,
  onWidgetProviderIdsChange,
  widgetProviderMetrics,
  onWidgetProviderMetricsChange,
  menuBarWidgetBackdrop,
  onMenuBarWidgetBackdropChange,
  menuBarWidgetStyle,
  onMenuBarWidgetStyleChange,
  menuBarWidgetColors,
  onMenuBarWidgetColorsChange,
  menuBarWidgetTextColors,
  onMenuBarWidgetTextColorsChange,
  menuBarWidgetToneModes,
  onMenuBarWidgetToneModesChange,
  activeTab,
  onActiveTabChange,
  version,
}: SettingsPageProps) {
  const [localPage, setLocalPage] = useState<SettingsPageId>("general");
  const page = activeTab !== undefined ? normalizeSettingsPage(activeTab) : localPage;
  const selectPage = (next: SettingsPageId) => {
    setLocalPage(next);
    onActiveTabChange?.(next);
  };

  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const allEntries = navEntries();
  const visibleEntries = needle
    ? allEntries.filter((entry): entry is PageEntry => entry.kind === "page" && pageMatches(entry, needle))
    : allEntries;
  const onSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setQuery("");
    } else if (e.key === "Enter") {
      const first = visibleEntries.find((entry): entry is PageEntry => entry.kind === "page");
      if (first) selectPage(first.id);
    }
  };

  const widgetProps = {
    plugins,
    pluginsMeta,
    widgetVisible,
    onWidgetVisibleChange,
    widgetProviderIds,
    onWidgetProviderIdsChange,
    widgetProviderMetrics,
    onWidgetProviderMetricsChange,
    menuBarWidgetBackdrop,
    onMenuBarWidgetBackdropChange,
    menuBarWidgetStyle,
    onMenuBarWidgetStyleChange,
    menuBarWidgetColors,
    onMenuBarWidgetColorsChange,
    menuBarWidgetTextColors,
    onMenuBarWidgetTextColorsChange,
    menuBarWidgetToneModes,
    onMenuBarWidgetToneModesChange,
  };

  return (
    <>
      <nav
        aria-label="Settings"
        className="flex w-[188px] shrink-0 flex-col overflow-y-auto border-r border-border/60 bg-settings-sidebar"
      >
        {/* The macOS traffic lights float over this strip. */}
        <div data-tauri-drag-region className="h-[38px] shrink-0" />
        <div className="px-2 pb-2">
          <div className="flex items-center gap-2 px-2 pb-3">
            <PacebarIcon className="size-7 text-page-accent" />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold">Pacebar</div>
              {version ? <div className="text-[11px] text-muted-foreground">{version}</div> : null}
            </div>
          </div>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Search settings"
              placeholder="Search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onSearchKeyDown}
              className="h-7 w-full rounded-md bg-foreground/[0.06] pl-7 pr-2 text-[13px] outline-none placeholder:text-muted-foreground focus:bg-foreground/[0.09] [&::-webkit-search-cancel-button]:hidden"
            />
          </div>
          <div role="tablist" aria-orientation="vertical" className="flex flex-col gap-0.5">
            {visibleEntries.length === 0 ? (
              <p className="px-2 py-1 text-[13px] text-muted-foreground">No results</p>
            ) : null}
            {visibleEntries.map((entry) => {
              if (entry.kind === "caption") {
                return (
                  <div
                    key={entry.label}
                    className="px-2 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground"
                  >
                    {entry.label}
                  </div>
                );
              }
              const { id, label, color, Icon } = entry;
              const active = page === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  id={`settings-tab-${id}`}
                  aria-selected={active}
                  aria-controls="settings-panel"
                  onClick={() => selectPage(id)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] outline-none",
                    "focus-visible:ring-3 focus-visible:ring-ring/50",
                    active ? "bg-page-accent/15 font-semibold text-foreground" : "text-foreground hover:bg-foreground/5"
                  )}
                >
                  <span
                    className="flex size-5 shrink-0 items-center justify-center rounded-[5px] text-white"
                    style={{ backgroundColor: color }}
                  >
                    <Icon className="size-3.5" />
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <div className="flex min-w-0 flex-1 flex-col bg-settings-bg">
        <div data-tauri-drag-region className="flex h-[38px] shrink-0 justify-end">
          <WindowControls />
        </div>
        <main
          role="tabpanel"
          id="settings-panel"
          aria-labelledby={`settings-tab-${page}`}
          className="min-h-0 flex-1 overflow-y-auto px-6 pb-5"
        >
          {page === "accounts" && <AccountsTab />}
          {page === "general" && (
            <GeneralPage
              themeMode={themeMode}
              onThemeModeChange={onThemeModeChange}
              resetTimerDisplayMode={resetTimerDisplayMode}
              onResetTimerDisplayModeChange={onResetTimerDisplayModeChange}
              startOnLogin={startOnLogin}
              onStartOnLoginChange={onStartOnLoginChange}
            />
          )}
          {page === "providers" && <ProvidersPage plugins={plugins} onReorder={onReorder} onToggle={onToggle} />}
          {(page === "metrics" || page === "menubar" || page === "dock" || page === "colors") && (
            <WidgetPage page={page as WidgetPageId} {...widgetProps} />
          )}
          {page === "about" && <AboutPage version={version} />}
        </main>
      </div>
    </>
  );
}
