import { ProviderCard } from "@/components/provider-card"
import { useOpenDesktop } from "@/hooks/use-open-desktop"
import type { PluginDisplayState } from "@/lib/plugin-types"
import type { ResetTimerDisplayMode } from "@/lib/settings"

interface ProviderDetailPageProps {
  plugin: PluginDisplayState | null
  onRetry?: () => void
  resetTimerDisplayMode: ResetTimerDisplayMode
  onResetTimerDisplayModeToggle?: () => void
}

export function ProviderDetailPage({
  plugin,
  onRetry,
  resetTimerDisplayMode,
  onResetTimerDisplayModeToggle,
}: ProviderDetailPageProps) {
  const desktopFor = useOpenDesktop()

  if (!plugin) {
    return (
      <div className="text-center text-muted-foreground py-8">
        Provider not found
      </div>
    )
  }

  const pluginId = plugin.meta.id

  return (
    <ProviderCard
      pluginId={pluginId}
      name={plugin.meta.name}
      plan={plugin.data?.plan}
      links={plugin.meta.links}
      loading={plugin.loading}
      error={plugin.error}
      notice={plugin.notice}
      lines={plugin.data?.lines ?? []}
      skeletonLines={plugin.meta.lines}
      lastUpdatedAt={plugin.lastUpdatedAt}
      onRetry={onRetry}
      scopeFilter="all"
      resetTimerDisplayMode={resetTimerDisplayMode}
      onResetTimerDisplayModeToggle={onResetTimerDisplayModeToggle}
      desktop={desktopFor(pluginId)}
    />
  )
}
