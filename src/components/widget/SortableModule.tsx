import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ModuleId } from "@/lib/top-monitor-types";

export function SortableModule({ id, span, label, children }: {
  id: ModuleId; span: number; label: string; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  return (
    <div ref={setNodeRef} data-module-id={id} data-module-size={span}
      className={`app-no-drag relative min-w-0 ${id === "analogClock" ? "self-start" : "[&>section>div:first-child]:pl-3"} ${isDragging ? "z-30 opacity-70 ring-2 ring-primary" : ""}`}
      style={{ gridColumn: `span ${span} / span ${span}`, transform: CSS.Transform.toString(transform), transition }}>
      {children}
      <Button ref={setActivatorNodeRef} variant="ghost" size="icon" {...attributes} {...listeners}
        aria-label={label} title={label}
        className="absolute left-0.5 top-1 z-10 h-4 w-3 touch-none cursor-grab text-muted-foreground active:cursor-grabbing [&_svg]:size-3">
        <GripVertical />
      </Button>
    </div>
  );
}