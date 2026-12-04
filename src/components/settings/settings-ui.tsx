import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** Page title (+ optional description and a right-aligned action). */
export function SettingsPageHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold">{title}</h2>
        {description ? <p className="text-[13px] text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

/** Rounded box of rows (divided), with an optional caption above and footnote below. */
export function SettingsGroup({
  title,
  footer,
  children,
  className,
}: {
  title?: ReactNode
  footer?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div className="mb-5">
      {title ? (
        <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {title}
        </div>
      ) : null}
      <div
        className={cn(
          "divide-y divide-border/60 overflow-hidden rounded-xl border border-border/60 bg-settings-group",
          className
        )}
      >
        {children}
      </div>
      {footer ? <p className="mt-1.5 px-1 text-xs text-muted-foreground">{footer}</p> : null}
    </div>
  )
}

/**
 * One row: label (+ description) on the left, control on the right. `asLabel` makes the whole row a `<label>`, so
 * clicking anywhere on it toggles the switch or checkbox it holds.
 */
export function SettingsRow({
  label,
  description,
  children,
  htmlFor,
  asLabel = false,
}: {
  label: ReactNode
  description?: ReactNode
  children?: ReactNode
  htmlFor?: string
  asLabel?: boolean
}) {
  const Root = asLabel ? "label" : "div"
  return (
    <Root className={cn("flex min-h-11 items-center justify-between gap-4 px-3.5 py-2", asLabel && "cursor-pointer select-none")}>
      <div className="min-w-0">
        {asLabel ? (
          <span className="text-[13px] text-foreground">{label}</span>
        ) : (
          <label htmlFor={htmlFor} className="text-[13px] text-foreground">
            {label}
          </label>
        )}
        {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
      </div>
      {children !== undefined ? <div className="shrink-0">{children}</div> : null}
    </Root>
  )
}

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  hint?: string
}

/** Pill-style single choice (role="radiogroup"). */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T
  options: SegmentedOption<T>[]
  onChange: (value: T) => void
  ariaLabel: string
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex rounded-lg bg-muted p-0.5 dark:bg-white/[0.07]">
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-md px-2.5 py-1 text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "bg-background font-medium shadow-sm dark:bg-white/15"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="block">{option.label}</span>
            {option.hint ? <span className="block text-[10px] text-muted-foreground">{option.hint}</span> : null}
          </button>
        )
      })}
    </div>
  )
}
