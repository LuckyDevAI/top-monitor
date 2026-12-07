import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatLayoutTimestamp, type ModuleLayoutHistory } from "@/lib/module-layout";
import type { Language } from "@/lib/top-monitor-types";

export function LayoutControls({ history, lang, onSelect }: {
  history: ModuleLayoutHistory; lang: Language; onSelect: (index: number) => void;
}) {
  const previous = lang === "it" ? "Layout precedente" : "Previous layout";
  const next = lang === "it" ? "Layout successivo" : "Next layout";
  const items = history.entries.map((entry, index) => ({ entry, index })).reverse();
  return (
    <div className="app-no-drag space-y-1.5">
      <div className="flex items-center justify-between gap-1">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {lang === "it" ? "Layout salvati" : "Saved layouts"}
        </span>
        <div className="flex items-center gap-0.5 text-muted-foreground">
          <Button variant="ghost" size="icon" className="size-6 [&_svg]:size-3.5" title={previous} aria-label={previous}
            disabled={history.index === 0} onClick={() => onSelect(history.index - 1)}><ChevronLeft /></Button>
          <span className="min-w-[3.25rem] text-center font-mono text-[10px] text-foreground">
            layout {history.index + 1}/{history.entries.length}
          </span>
          <Button variant="ghost" size="icon" className="size-6 [&_svg]:size-3.5" title={next} aria-label={next}
            disabled={history.index === history.entries.length - 1} onClick={() => onSelect(history.index + 1)}><ChevronRight /></Button>
        </div>
      </div>
      <div className="max-h-40 space-y-1 overflow-y-auto pr-0.5" role="listbox" aria-label={lang === "it" ? "Ultimi 10 layout" : "Last 10 layouts"}>
        {items.map(({ entry, index }) => {
          const active = index === history.index;
          return (
            <button
              key={`${index}-${entry.savedAt ?? "init"}`}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => onSelect(index)}
              className={`flex w-full items-center justify-between gap-2 rounded-md border px-2 py-1 text-left transition-colors ${
                active
                  ? "border-primary/70 bg-primary/15 text-foreground"
                  : "border-border/60 bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <span className="text-[11px] font-medium">Layout {index + 1}</span>
              <span className="font-mono text-[10px] tabular-nums">{formatLayoutTimestamp(entry.savedAt, lang)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}