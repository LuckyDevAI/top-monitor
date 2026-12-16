import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getModuleDimensions,
  getModuleRowSpan,
  getModuleScale,
  SQUARE_BASE_SIZE,
} from "@/lib/window-geometry";
import type { LayoutOrientation, ModuleId } from "@/lib/top-monitor-types";

export function SortableModule({ id, span, label, orientation = "vertical", tileSize = SQUARE_BASE_SIZE, gridRow, gridRowSpan, gridCol, children }: {
  id: ModuleId; span: number; label: string; orientation?: LayoutOrientation; tileSize?: number; gridRow?: number | undefined; gridRowSpan?: number | undefined; gridCol?: number | undefined; children: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const isHorizontal = orientation === "horizontal";
  const { width, height } = getModuleDimensions(id, tileSize);
  const base = getModuleDimensions(id, SQUARE_BASE_SIZE);
  const scale = getModuleScale(tileSize);
  const rowSpan = gridRowSpan ?? getModuleRowSpan(id);
  return (
    <div ref={setNodeRef} data-module-id={id} data-module-size={span}
      className={`app-no-drag relative min-h-0 min-w-0 overflow-hidden ${isHorizontal ? "shrink-0" : ""} ${id === "analogClock" ? "self-start" : "self-start [&>div>section>div:first-child]:pl-3"} ${isDragging ? "z-30 opacity-70 ring-2 ring-primary" : ""}`}
      style={{
        width, height,
        gridColumn: gridCol ? `${gridCol} / span ${span}` : `span ${span}`,
        gridRow: gridRow ? `${gridRow} / span ${rowSpan}` : `span ${rowSpan}`,
        transform: CSS.Transform.toString(transform), transition,
      }}>
      <div
        data-module-scale={scale}
        className="origin-top-left overflow-hidden"
        style={{ width: base.width, height: base.height, transform: `scale(${scale})` }}
      >
        {children}
      </div>
      <Button ref={setActivatorNodeRef} variant="ghost" size="icon" {...attributes} {...listeners}
        aria-label={label} title={label}
        className="absolute left-0.5 top-1 z-10 h-4 w-3 touch-none cursor-grab text-muted-foreground active:cursor-grabbing [&_svg]:size-3">
        <GripVertical />
      </Button>
    </div>
  );
}
