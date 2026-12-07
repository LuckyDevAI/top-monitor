import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LayoutOrientation, ModuleId } from "@/lib/top-monitor-types";

export function SortableModule({ id, span, label, orientation = "vertical", tileSize = 100, children }: {
  id: ModuleId; span: number; label: string; orientation?: LayoutOrientation; tileSize?: number; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const isHorizontal = orientation === "horizontal";
  const horizontalWidth = span === 2 ? tileSize * 2 + 6 : tileSize;
  return (
    <div ref={setNodeRef} data-module-id={id} data-module-size={span}
      className={`app-no-drag relative min-w-0 ${isHorizontal ? "shrink-0" : ""} ${(id === "analogClock" || id === "cpu") ? "self-start" : id === "network" ? "self-start [&>section>div:first-child]:pl-3" : "[&>section>div:first-child]:pl-3"} ${isDragging ? "z-30 opacity-70 ring-2 ring-primary" : ""}`}
      style={
        isHorizontal
          ? { width: `${horizontalWidth}px`, minHeight: `${tileSize}px`, ...(id === "network" ? { height: `${tileSize}px` } : {}), transform: CSS.Transform.toString(transform), transition }
          : { gridColumn: `span ${span} / span ${span}`, ...(id === "network" ? { height: `${tileSize}px` } : {}), ...(id === "cpu" ? { height: `${span === 1 ? tileSize * 2 + 6 : tileSize}px`, ...(span === 1 ? { gridRow: "span 2 / span 2" } : {}) } : {}), transform: CSS.Transform.toString(transform), transition }
      }>
      {children}
      <Button ref={setActivatorNodeRef} variant="ghost" size="icon" {...attributes} {...listeners}
        aria-label={label} title={label}
        className="absolute left-0.5 top-1 z-10 h-4 w-3 touch-none cursor-grab text-muted-foreground active:cursor-grabbing [&_svg]:size-3">
        <GripVertical />
      </Button>
    </div>
  );
}