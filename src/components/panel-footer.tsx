import { useMemo } from "react";
import { AboutDialog } from "@/components/about-dialog";
import type { UpdateStatus } from "@/hooks/use-app-update";
import { useNowTicker } from "@/hooks/use-now-ticker";

interface PanelFooterProps {
  version: string;
  autoUpdateNextAt: number | null;
  updateStatus: UpdateStatus;
  onUpdateInstall: () => void;
  onRefreshAll?: () => void;
  showAbout: boolean;
  onShowAbout: () => void;
  onCloseAbout: () => void;
}

function VersionDisplay({
  version,
  updateStatus,
  onVersionClick,
}: {
  version: string;
  updateStatus: UpdateStatus;
  onVersionClick: () => void;
}) {
  // After a failed update, hovering the version says what failed and when it retries.
  const title =
    updateStatus.status === "error"
      ? `${updateStatus.message}. Retrying at ${new Date(updateStatus.retryAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}.`
      : undefined;
  switch (updateStatus.status) {
    case "downloading":
      return (
        <span className="text-xs text-muted-foreground">
          {updateStatus.progress >= 0
            ? `Downloading update ${updateStatus.progress}%`
            : "Downloading update..."}
        </span>
      );
    case "installing":
      return (
        <span className="text-xs text-muted-foreground">Installing...</span>
      );
    default:
      return (
        <button
          type="button"
          onClick={onVersionClick}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          title={title}
        >
          Pacebar {version}
        </button>
      );
  }
}

export function PanelFooter({
  version,
  autoUpdateNextAt,
  updateStatus,
  onUpdateInstall,
  onRefreshAll,
  showAbout,
  onShowAbout,
  onCloseAbout,
}: PanelFooterProps) {
  const now = useNowTicker({
    enabled: Boolean(autoUpdateNextAt),
    resetKey: autoUpdateNextAt,
  });

  const countdownLabel = useMemo(() => {
    if (!autoUpdateNextAt) return "Paused";
    const remainingMs = Math.max(0, autoUpdateNextAt - now);
    const totalSeconds = Math.ceil(remainingMs / 1000);
    if (totalSeconds >= 60) {
      const minutes = Math.ceil(totalSeconds / 60);
      return `Next update in ${minutes}m`;
    }
    return `Next update in ${totalSeconds}s`;
  }, [autoUpdateNextAt, now]);

  if (updateStatus.status === "ready") {
    return (
      <>
        <div className="flex items-center h-8 pt-1.5 border-t">
          <div
            role="status"
            className="flex flex-1 items-center justify-between h-[26px] pl-2.5 pr-1 rounded-md bg-[#FFB020] text-[#412402] text-xs font-semibold"
          >
            <span className="truncate">Pacebar {updateStatus.version} is ready</span>
            <button
              type="button"
              onClick={onUpdateInstall}
              title={`Restart Pacebar to install ${updateStatus.version}`}
              className="shrink-0 rounded-[5px] bg-[#412402] px-2.5 py-0.5 text-[11px] font-semibold text-[#FFB020] hover:bg-[#5a3303] transition-colors cursor-pointer"
            >
              Restart
            </button>
          </div>
        </div>
        {showAbout && (
          <AboutDialog version={version} onClose={onCloseAbout} />
        )}
      </>
    );
  }

  return (
    <>
      <div className="flex justify-between items-center h-8 pt-1.5 border-t">
        <VersionDisplay
          version={version}
          updateStatus={updateStatus}
          onVersionClick={onShowAbout}
        />
        {autoUpdateNextAt !== null && onRefreshAll ? (
          <button
            type="button"
            onClick={(event) => {
              event.currentTarget.blur()
              onRefreshAll()
            }}
            className="text-xs text-muted-foreground tabular-nums hover:text-foreground transition-colors cursor-pointer"
            title="Refresh now"
          >
            {countdownLabel}
          </button>
        ) : (
          <span className="text-xs text-muted-foreground tabular-nums">
            {countdownLabel}
          </span>
        )}
      </div>
      {showAbout && (
        <AboutDialog version={version} onClose={onCloseAbout} />
      )}
    </>
  );
}
