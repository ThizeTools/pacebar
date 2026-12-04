import * as React from "react"

import { cn } from "@/lib/utils"

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: number
  indicatorColor?: string
  /** Tailwind class(es) for the fill; replaces `bg-primary`. Ignored when `indicatorColor` is set. */
  indicatorClassName?: string
  markerValue?: number
  refreshing?: boolean
}

const Progress = React.forwardRef<HTMLDivElement, ProgressProps>(
  (
    { className, value = 0, indicatorColor, indicatorClassName, markerValue, refreshing, ...props },
    ref
  ) => {
    const clamped = Math.min(100, Math.max(0, value))
    const clampedMarker =
      typeof markerValue === "number" && Number.isFinite(markerValue)
        ? Math.min(100, Math.max(0, markerValue))
        : null
    const showMarker = clampedMarker !== null && clamped < 100
    const indicatorStyle = indicatorColor
      ? { backgroundColor: indicatorColor }
      : undefined
    const fillColorClass = indicatorColor ? undefined : (indicatorClassName ?? "bg-primary")
    const markerTransform =
      clampedMarker === null
        ? undefined
        : clampedMarker <= 0
          ? "translateX(0)"
          : clampedMarker >= 100
            ? "translateX(-100%)"
            : "translateX(-50%)"
    const markerStyle = showMarker
      ? {
          left: `${clampedMarker}%`,
          transform: markerTransform,
        }
      : undefined

    return (
      <div
        ref={ref}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn("relative h-2 w-full", className)}
        {...props}
      >
        <div className="absolute inset-0 overflow-hidden rounded-full bg-muted dark:bg-white/[0.08]">
          <div
            className={cn("h-full rounded-full transition-all", fillColorClass)}
            style={{ width: `${clamped}%`, ...indicatorStyle }}
          />
          {refreshing && (
            <div
              data-slot="progress-refreshing"
              aria-hidden="true"
              className="absolute inset-0 overflow-hidden rounded-full"
            >
              <div className="h-full w-full animate-shimmer bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            </div>
          )}
        </div>
        {showMarker && (
          <div
            data-slot="progress-marker"
            aria-hidden="true"
            className="absolute -top-[3px] -bottom-[3px] w-0.5 rounded-full bg-page-accent z-10 pointer-events-none"
            style={markerStyle}
          />
        )}
      </div>
    )
  }
)
Progress.displayName = "Progress"

export { Progress }
