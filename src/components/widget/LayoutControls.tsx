import { formatLayoutTimestamp, type ModuleLayoutHistory } from "@/lib/module-layout";
import type { Language } from "@/lib/top-monitor-types";

export function LayoutControls({ history, lang, onSelect }: {
  history: ModuleLayoutHistory; lang: Language; onSelect: (index: number) => void;
}) {
  const items = history.entries.map((entry, index) => ({ entry, index })).slice(-5).reverse();
  return (
    <div className="app-no-drag space-y-1.5">
      <div>
        <span className="text-[11px] font-semibold text-muted-foreground">
          Last layout
        </span>
      </div>
      <div className="space-y-1" role="listbox" aria-label={lang === "it" ? "Ultimi 5 layout" : "Last 5 layouts"}>
        {items.map(({ entry, index }) => {
          const active = index === history.index;
          return (
            <button
              key={`${index}-${entry.savedAt ?? "init"}`}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => onSelect(index)}
              className={`flex w-full min-w-0 items-center rounded-md border px-1.5 py-1.5 text-left transition-colors ${
                active
                  ? "border-primary/70 bg-primary/15 text-foreground"
                  : "border-border/60 bg-secondary/40 text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <span className="whitespace-nowrap font-mono text-[10px] tabular-nums">{formatLayoutTimestamp(entry.savedAt, lang)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}