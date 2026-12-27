import { useState } from "react";
import { AppWindow, ArrowLeft, ArrowRight, Columns2, LayoutGrid, PanelsTopLeft, Plus, Settings2 } from "lucide-react";
import { toast } from "sonner";
import type { Language } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import { getXcBridge } from "@/lib/xc-bridge";
import { DESKTOP_ACTIONS, desktopActionLabel } from "@/lib/virtual-desktops";
import { ModuleCollapseButton } from "./ModuleControls";

const compactLabels = { "task-view": "Vista", new: "Nuovo", settings: "Opzioni", previous: "← Desk", "switch-window": "Finestre", next: "Desk →", "snap-left": "Snap ←", "snap-layouts": "Layout", "snap-right": "Snap →" };
const icons = { view: PanelsTopLeft, new: Plus, settings: Settings2, left: ArrowLeft, windows: AppWindow, right: ArrowRight, "snap-left": Columns2, layout: LayoutGrid, "snap-right": Columns2 };

export function VirtualDesktopsTile({ lang, isElectron, onCollapse }: { lang: Language; isElectron: boolean; onCollapse: () => void }) {
  const t = getStrings(lang);
  const [busy, setBusy] = useState(false);
  const launch = async (action: typeof DESKTOP_ACTIONS[number]) => {
    if (busy) return;
    if (!isElectron) {
      toast(`${desktopActionLabel(action, lang)} · ${action.keys} · ${lang === "it" ? "Simulazione: comando disponibile nell’app Windows" : "Preview: command available in the Windows app"}`);
      return;
    }
    setBusy(true);
    try {
      const result = await getXcBridge().launchTarget("app", `desktop:${action.id}`);
      if (!result.ok) toast.error(lang === "it" ? "Comando non disponibile: richiede Windows e una finestra non elevata." : "Command unavailable: requires Windows and a non-elevated window.");
    } catch {
      toast.error(lang === "it" ? "Impossibile eseguire il comando Windows." : "Unable to execute Windows command.");
    } finally { setBusy(false); }
  };
  return (
    <section aria-label={t.modules.virtualDesktops} className="widget-tile flex h-full min-h-0 min-w-0 flex-col gap-1 overflow-hidden p-1.5">
      <div className="flex min-w-0 shrink-0 items-center justify-between gap-1">
        <span className="sensor-title whitespace-pre-line text-[7px] font-medium uppercase leading-[8px] tracking-wide text-muted-foreground" title={t.modules.virtualDesktops}>{t.tileTitles.virtualDesktops}</span>
        <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.virtualDesktops} onClick={onCollapse} />
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-1 overflow-hidden">
        {DESKTOP_ACTIONS.map((action) => {
          const Icon = icons[action.icon];
          const label = desktopActionLabel(action, lang);
          return <button key={action.id} type="button" aria-label={`${label} (${action.keys})`} title={`${label} · ${action.keys}${action.id === "snap-layouts" ? " · Windows 11" : ""}`} disabled={busy}
            onClick={() => void launch(action)} className="flex min-h-0 min-w-0 flex-col items-center justify-center gap-px overflow-hidden rounded border border-border bg-secondary/60 px-0.5 text-foreground transition-colors hover:border-primary hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50">
            <Icon className="size-2.5 shrink-0 text-primary" />
            <span className="w-full whitespace-nowrap text-center text-[6.5px] leading-none tracking-tight">{lang === "it" ? compactLabels[action.id] : action.id === "settings" ? "Settings" : action.id === "task-view" ? "View" : action.id === "new" ? "New" : action.id === "switch-window" ? "Windows" : compactLabels[action.id]}</span>
          </button>;
        })}
      </div>
    </section>
  );
}
