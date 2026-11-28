import { ArrowDown, ArrowUp } from "lucide-react";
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
      className="flex size-5 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/80 text-muted-foreground transition-colors hover:border-[var(--widget-accent)] hover:bg-[var(--widget-accent)] hover:text-primary-foreground"
    >
      <ArrowDown className="size-3" strokeWidth={2.5} />
    </button>
  );
}

interface CollapsedModulesDockProps {
  lang: Language;
  closedIds: ModuleId[];
  onExpand: (id: ModuleId) => void;
}

export function CollapsedModulesDock({
  lang,
  closedIds,
  onExpand,
}: CollapsedModulesDockProps) {
  if (closedIds.length === 0) return null;
  const t = getStrings(lang);

  return (
    <div
      className="border-t border-border/70 bg-card/60 px-2.5 py-2"
      aria-label={t.closedModulesLabel}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {closedIds.map((id) => {
          const name = t.modules[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onExpand(id)}
              title={`${t.expandModule}: ${name}`}
              aria-label={`${t.expandModule} ${name}`}
              className="group inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-secondary/60 py-1 pl-2.5 pr-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-[var(--widget-accent)] hover:bg-secondary hover:text-foreground"
            >
              <span>{name}</span>
              <span className="flex size-4 items-center justify-center rounded-full border border-border bg-background/80 text-muted-foreground transition-colors group-hover:border-[var(--widget-accent)] group-hover:bg-[var(--widget-accent)] group-hover:text-primary-foreground">
                <ArrowUp className="size-2.5" strokeWidth={2.5} />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}