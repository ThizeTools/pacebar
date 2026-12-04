import { SegmentedControl, SettingsGroup, SettingsPageHeader, SettingsRow } from "@/components/settings/settings-ui"
import { Switch } from "@/components/ui/switch"
import {
  RESET_TIMER_DISPLAY_OPTIONS,
  THEME_OPTIONS,
  type ResetTimerDisplayMode,
  type ThemeMode,
} from "@/lib/settings"
import { getTimeFormatter } from "@/lib/reset-tooltip"

interface GeneralPageProps {
  themeMode: ThemeMode
  onThemeModeChange: (value: ThemeMode) => void
  resetTimerDisplayMode: ResetTimerDisplayMode
  onResetTimerDisplayModeChange: (value: ResetTimerDisplayMode) => void
  startOnLogin: boolean
  onStartOnLoginChange: (value: boolean) => void
}

/** Settings → General: theme, reset timers, start on login, refresh note. */
export function GeneralPage({
  themeMode,
  onThemeModeChange,
  resetTimerDisplayMode,
  onResetTimerDisplayModeChange,
  startOnLogin,
  onStartOnLoginChange,
}: GeneralPageProps) {
  const absoluteTimeExample = getTimeFormatter().format(new Date(2026, 1, 2, 11, 4))
  const resetOptions = RESET_TIMER_DISPLAY_OPTIONS.map((option) => ({
    ...option,
    hint: option.value === "relative" ? "5h 12m" : `today at ${absoluteTimeExample}`,
  }))

  return (
    <section>
      <SettingsPageHeader title="General" />
      <SettingsGroup>
        <SettingsRow label="Theme">
          <SegmentedControl
            ariaLabel="Theme mode"
            value={themeMode}
            options={THEME_OPTIONS}
            onChange={onThemeModeChange}
          />
        </SettingsRow>
        <SettingsRow label="Reset timers" description="Countdown or clock time">
          <SegmentedControl
            ariaLabel="Reset timer display mode"
            value={resetTimerDisplayMode}
            options={resetOptions}
            onChange={onResetTimerDisplayModeChange}
          />
        </SettingsRow>
        <SettingsRow asLabel label="Start on login" description="Pacebar starts when you sign in">
          <Switch
            key={`start-on-login-${startOnLogin}`}
            aria-label="Start on login"
            checked={startOnLogin}
            onCheckedChange={(checked) => onStartOnLoginChange(checked === true)}
          />
        </SettingsRow>
      </SettingsGroup>
      <SettingsGroup
        title="Refresh"
        footer="Providers that rate-limit Pacebar are retried later automatically; use Refresh in the panel to update now."
      >
        <SettingsRow label="Auto refresh">
          <span className="text-[13px] text-muted-foreground">Every 5 minutes</span>
        </SettingsRow>
      </SettingsGroup>
    </section>
  )
}
