import { ExternalLink } from "lucide-react"
import { openUrl } from "@tauri-apps/plugin-opener"
import { SettingsGroup, SettingsPageHeader, SettingsRow } from "@/components/settings/settings-ui"
import { Button } from "@/components/ui/button"

const REPO_URL = "https://github.com/ThizeTools/pacebar"

function LinkButton({ label, url }: { label: string; url: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={`Open ${label}`}
      onClick={() => {
        void Promise.resolve(openUrl(url)).catch((error) => console.error(`Failed to open ${url}:`, error))
      }}
    >
      <ExternalLink />
    </Button>
  )
}

/** Settings → About: app icon, version and links. */
export function AboutPage({ version }: { version?: string }) {
  return (
    <section>
      <SettingsPageHeader title="About" />
      <div className="mb-5 flex flex-col items-center gap-1 text-center">
        <img src="/icon.png" alt="Pacebar" className="size-16" />
        <div className="text-lg font-semibold">Pacebar</div>
        {version ? <div className="text-[13px] text-muted-foreground">Version {version}</div> : null}
        <p className="text-[13px] text-muted-foreground">Are you on pace with your AI coding limits?</p>
      </div>
      <SettingsGroup footer="Pacebar is a fork of OpenUsage by Robin Ebers.">
        <SettingsRow label="GitHub">
          <LinkButton label="GitHub" url={REPO_URL} />
        </SettingsRow>
        <SettingsRow label="Releases">
          <LinkButton label="Releases" url={`${REPO_URL}/releases`} />
        </SettingsRow>
      </SettingsGroup>
    </section>
  )
}
