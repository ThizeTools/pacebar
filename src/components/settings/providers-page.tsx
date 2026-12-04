import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { GripVertical } from "lucide-react"
import { SettingsGroup, SettingsPageHeader } from "@/components/settings/settings-ui"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

export interface PluginConfig {
  id: string
  name: string
  enabled: boolean
}

function SortablePluginItem({ plugin, onToggle }: { plugin: PluginConfig; onToggle: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: plugin.id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={() => onToggle(plugin.id)}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-3 bg-settings-group px-3.5 py-2",
        isDragging && "relative z-10 opacity-60 shadow-md"
      )}
    >
      <button
        type="button"
        onClick={(e) => e.stopPropagation()}
        className="touch-none cursor-grab text-muted-foreground transition-colors hover:text-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <span className={cn("flex-1 text-[13px]", !plugin.enabled && "text-muted-foreground")}>{plugin.name}</span>

      {/* Wrap to stop Base UI's internal input.click() from bubbling to the row div */}
      <span onClick={(e) => e.stopPropagation()}>
        <Switch
          key={`${plugin.id}-${plugin.enabled}`}
          aria-label={`Enable ${plugin.name}`}
          checked={plugin.enabled}
          onCheckedChange={() => onToggle(plugin.id)}
        />
      </span>
    </div>
  )
}

/** Settings → Providers: turn providers on and drag to reorder. */
export function ProvidersPage({
  plugins,
  onReorder,
  onToggle,
}: {
  plugins: PluginConfig[]
  onReorder: (orderedIds: string[]) => void
  onToggle: (id: string) => void
}) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over && active.id !== over.id) {
      const oldIndex = plugins.findIndex((item) => item.id === active.id)
      const newIndex = plugins.findIndex((item) => item.id === over.id)
      if (oldIndex === -1 || newIndex === -1) return
      onReorder(arrayMove(plugins, oldIndex, newIndex).map((item) => item.id))
    }
  }

  return (
    <section>
      <SettingsPageHeader title="Providers" description="Turn providers on and drag to reorder" />
      <SettingsGroup>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={plugins.map((p) => p.id)} strategy={verticalListSortingStrategy}>
            {plugins.map((plugin) => (
              <SortablePluginItem key={plugin.id} plugin={plugin} onToggle={onToggle} />
            ))}
          </SortableContext>
        </DndContext>
      </SettingsGroup>
    </section>
  )
}
