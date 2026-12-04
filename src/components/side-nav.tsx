import { useCallback } from "react"
import { Power, Settings } from "lucide-react"
import { invoke } from "@tauri-apps/api/core"
import { Menu, MenuItem, PredefinedMenuItem } from "@tauri-apps/api/menu"
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

import { PacebarIcon } from "@/components/pacebar-icon"
import { cn } from "@/lib/utils"
import { getIconColor } from "@/lib/color"
import { useDarkMode } from "@/hooks/use-dark-mode"
import type { PanelAnchor } from "@/hooks/app/use-panel-anchor"

type ActiveView = "home" | "settings" | string

type PluginContextAction = "reload" | "remove"

interface NavPlugin {
  id: string
  name: string
  iconUrl: string
  brandColor?: string
}

interface SideNavProps {
  activeView: ActiveView
  onViewChange: (view: ActiveView) => void
  plugins: NavPlugin[]
  onPluginContextAction?: (pluginId: string, action: PluginContextAction) => void
  isPluginRefreshAvailable?: (pluginId: string) => boolean
  onReorder?: (orderedIds: string[]) => void
  /** Side of the screen the panel hangs from; the nav puts Home on the side nearest the bar. Defaults to "bottom". */
  anchor?: PanelAnchor
  /** Shows a Quit button at the end opposite the icon group. */
  onQuit?: () => void
}

interface NavButtonProps {
  isActive: boolean
  onClick: () => void
  onContextMenu?: (e: React.MouseEvent) => void
  children: React.ReactNode
  "aria-label"?: string
  className?: string
}

function NavButton({ isActive, onClick, onContextMenu, children, "aria-label": ariaLabel, className }: NavButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      onContextMenu={onContextMenu}
      aria-label={ariaLabel}
      className={cn(
        "relative mx-1.5 flex items-center justify-center rounded-lg p-2 transition-colors",
        isActive ? "bg-page-accent/15 text-foreground" : "text-muted-foreground hover:bg-foreground/5",
        className
      )}
    >
      {children}
    </button>
  )
}

interface SortableNavPluginProps {
  plugin: NavPlugin
  isActive: boolean
  isDark: boolean
  onClick: () => void
  onContextMenu: (e: React.MouseEvent) => void
}

function SortableNavPlugin({ plugin, isActive, isDark, onClick, onContextMenu }: SortableNavPluginProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: plugin.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : undefined,
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners} role="presentation">
      <NavButton
        isActive={isActive}
        onClick={onClick}
        onContextMenu={onContextMenu}
        aria-label={plugin.name}
      >
        <span
          role="img"
          aria-label={plugin.name}
          className="size-5 inline-block"
          style={{
            backgroundColor: getIconColor(plugin.brandColor, isDark),
            WebkitMaskImage: `url(${plugin.iconUrl})`,
            WebkitMaskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskImage: `url(${plugin.iconUrl})`,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            maskPosition: "center",
          }}
        />
      </NavButton>
    </div>
  )
}

export function SideNav({
  activeView,
  onViewChange,
  plugins,
  onPluginContextAction,
  isPluginRefreshAvailable,
  onReorder,
  anchor = "bottom",
  onQuit,
}: SideNavProps) {
  const isDark = useDarkMode()

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { delay: 300, tolerance: 5 },
    })
  )

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (!onReorder) return
      const { active, over } = event
      if (over && active.id !== over.id) {
        const oldIndex = plugins.findIndex((p) => p.id === active.id)
        const newIndex = plugins.findIndex((p) => p.id === over.id)
        if (oldIndex === -1 || newIndex === -1) return
        const next = arrayMove(plugins, oldIndex, newIndex)
        onReorder(next.map((p) => p.id))
      }
    },
    [onReorder, plugins]
  )

  const handlePluginContextMenu = useCallback(
    (e: React.MouseEvent, pluginId: string) => {
      e.preventDefault()
      if (!onPluginContextAction) return

      ;(async () => {
        const reloadItem = await MenuItem.new({
          id: `ctx-reload-${pluginId}`,
          text: "Refresh usage",
          enabled: isPluginRefreshAvailable ? isPluginRefreshAvailable(pluginId) : true,
          action: () => onPluginContextAction(pluginId, "reload"),
        })
        const removeItem = await MenuItem.new({
          id: `ctx-remove-${pluginId}`,
          text: "Disable plugin",
          action: () => onPluginContextAction(pluginId, "remove"),
        })
        const bottomSeparator = await PredefinedMenuItem.new({ item: "Separator" })
        const inspectItem = await MenuItem.new({
          id: `ctx-inspect-${pluginId}`,
          text: "Inspect Element",
          action: () => {
            invoke("open_devtools").catch(console.error)
          },
        })
        const menu = await Menu.new({
          items: [reloadItem, removeItem, bottomSeparator, inspectItem],
        })
        try {
          await menu.popup()
        } finally {
          await Promise.allSettled([
            menu.close(),
            reloadItem.close(),
            removeItem.close(),
            bottomSeparator.close(),
            inspectItem.close(),
          ])
        }
      })().catch(console.error)
    },
    [isPluginRefreshAvailable, onPluginContextAction]
  )

  const settingsButton = (
    <NavButton
      isActive={false}
      onClick={() => {
        invoke("open_settings_window").catch(console.error)
      }}
      aria-label="Settings"
    >
      <Settings className="size-5" />
    </NavButton>
  )

  const pluginIcons = (
    <div className="flex min-h-0 flex-col gap-0.5 overflow-y-auto scrollbar-none">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={plugins.map((p) => p.id)} strategy={verticalListSortingStrategy}>
          {plugins.map((plugin) => (
            <SortableNavPlugin
              key={plugin.id}
              plugin={plugin}
              isActive={activeView === plugin.id}
              isDark={isDark}
              onClick={() => onViewChange(plugin.id)}
              onContextMenu={(e) => handlePluginContextMenu(e, plugin.id)}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  )

  const homeButton = (
    <NavButton isActive={activeView === "home"} onClick={() => onViewChange("home")} aria-label="Home">
      <PacebarIcon className="size-5 text-page-accent" />
    </NavButton>
  )

  // Same icon order on both sides (Settings, plugins, Home); the group hugs the bar the panel hangs from.
  const icons = (
    <div className="flex min-h-0 flex-col gap-0.5">
      {settingsButton}
      {pluginIcons}
      {homeButton}
    </div>
  )

  const quitButton = onQuit && (
    <NavButton isActive={false} onClick={onQuit} aria-label="Quit" className="hover:text-destructive">
      <Power className="size-5" />
    </NavButton>
  )

  // Icons hug the bar; Quit sits at the opposite end.
  return (
    <nav className="flex flex-col w-12 gap-0.5 border-r border-border/60 bg-settings-sidebar py-2">
      {anchor === "bottom" ? quitButton : icons}
      <div className="flex-1" />
      {anchor === "bottom" ? icons : quitButton}
    </nav>
  )
}

export type { ActiveView, NavPlugin, PluginContextAction }
