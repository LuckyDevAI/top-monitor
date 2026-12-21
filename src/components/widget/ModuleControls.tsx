import { useEffect, useRef, useState } from "react";
import { ArrowDown, ChevronDown, ChevronUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Language, ModuleId } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";

interface ModuleCollapseButtonProps {
  label: string;
  moduleName: string;
  onClick: () => void;
}

export function ModuleCollapseButton({
  label,
  moduleName,
  onClick,
}: ModuleCollapseButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`${label}: ${moduleName}`}
      aria-label={`${label} ${moduleName}`}
      className="flex size-4 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/80 text-muted-foreground transition-colors hover:border-[var(--widget-accent)] hover:bg-[var(--widget-accent)] hover:text-primary-foreground"
    >
      <ArrowDown className="size-2.5" strokeWidth={2.5} />
    </button>
  );
}

interface CollapsedModulesDockProps {
  lang: Language;
  closedIds: ModuleId[];
  onExpand: (id: ModuleId) => void;
  onOpenChange?: (open: boolean) => void;
}

export function CollapsedModulesDock({
  lang,
  closedIds,
  onExpand,
  onOpenChange,
}: CollapsedModulesDockProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [placement, setPlacement] = useState({ offset: 0, height: 400 });
  const updatePlacement = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(190, window.innerWidth - 10);
    const left = rect.left;
    const clampedLeft = Math.max(5, Math.min(left, window.innerWidth - width - 5));
    setPlacement({ offset: clampedLeft - left, height: Math.max(0, rect.top - 12) });
  };
  useEffect(() => {
    if (!open) return;
    updatePlacement();
    const observer = new ResizeObserver(updatePlacement);
    if (triggerRef.current) observer.observe(triggerRef.current);
    window.addEventListener("resize", updatePlacement);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updatePlacement);
    };
  }, [open]);
  useEffect(() => {
    if (closedIds.length === 0) setOpen(false);
  }, [closedIds.length]);
  useEffect(() => { onOpenChange?.(open); }, [open, onOpenChange]);
  if (closedIds.length === 0) return null;
  const t = getStrings(lang);

  return (
    <div
      className="shrink-0 border-t border-border/70 bg-card/60 px-2 py-1.5"
      aria-label={t.closedModulesLabel}
    >
      <Popover open={open} onOpenChange={(next) => {
        if (next) updatePlacement();
        setOpen(next);
      }}>
        <PopoverTrigger asChild>
          <button
            ref={triggerRef}
            type="button"
            className="flex w-full min-w-0 items-center justify-center gap-1 rounded-sm py-1 text-[10px] font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span>{t.otherSensors}</span>
            {open ? <ChevronDown aria-hidden="true" className="size-3.5 shrink-0" /> : <ChevronUp aria-hidden="true" className="size-3.5 shrink-0" />}
          </button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="start"
          avoidCollisions={false}
          alignOffset={placement.offset}
          aria-label={t.otherSensors}
          style={{ animation: "none", maxHeight: Math.min(placement.height, 600) }}
          className="w-[min(190px,calc(100vw-10px))] max-h-[min(60dvh,var(--radix-popover-content-available-height))] overflow-y-auto border-border p-2 motion-reduce:animate-none"
        >
          <div className="flex flex-col gap-1">
        {closedIds.map((id) => {
          const name = t.modules[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                if (closedIds.length === 1) setOpen(false);
                onExpand(id);
              }}
              title={`${t.expandModule}: ${name}`}
              aria-label={`${t.expandModule} ${name}`}
              className="flex min-h-8 items-center justify-between gap-2 rounded-sm border border-border/80 bg-secondary/60 px-2 py-1 text-left text-xs font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span>{name}</span>
              <ChevronUp aria-hidden="true" className="size-3.5 shrink-0" />
            </button>
          );
        })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}