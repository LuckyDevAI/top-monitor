import { ArrowDown, ArrowUp, ArrowUpRight, Gauge, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatNetworkSpeed } from "@/lib/formatters";
import { getStrings } from "@/lib/i18n";
import { getNetworkScale } from "@/lib/network-scale";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getXcBridge } from "@/lib/xc-bridge";
import { ModuleCollapseButton } from "./ModuleControls";

interface NetworkTileProps {
  lang: Language;
  network: TelemetrySnapshot["network"];
  dlHistory: number[];
  ulHistory: number[];
  isElectron: boolean;
  onCollapse: () => void;
}

function chartPoints(data: number[], max: number) {
  return data.slice(-24).map((value, index, series) => {
    const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
    const x = ((24 - series.length + index) / 23) * 180;
    const y = 58 - Math.min(1, safe / max) * 44;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  }).join(" ");
}

export function NetworkTile({ lang, network, dlHistory, ulHistory, isElectron, onCollapse }: NetworkTileProps) {
  const t = getStrings(lang);
  const scale = getNetworkScale([...dlHistory, network.downloadKbPerSec], [...ulHistory, network.uploadKbPerSec]);
  const download = chartPoints(dlHistory, scale.maxKbPerSec);
  const upload = chartPoints(ulHistory, scale.maxKbPerSec);
  const start = download.split(" ")[0]?.split(",")[0] ?? "180";

  return (
    <section className="widget-tile network-tile grid h-full min-w-0 grid-rows-[auto_auto_minmax(36px,1fr)_auto] gap-0.5 p-1.5">
      <div className="flex min-w-0 items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[10px] font-medium uppercase leading-3 text-muted-foreground">
          <Network className="network-download size-3 shrink-0" />
          <span>{t.modules.network}</span>
        </div>
        <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.network} onClick={onCollapse} />
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1 text-[10px] leading-3">
        <span className="network-download flex items-center gap-0.5"><ArrowDown className="size-2.5" />DL</span>
        <span className="tabular-nums-mono min-w-0 text-right font-semibold text-foreground">{formatNetworkSpeed(network.downloadKbPerSec)}</span>
        <span className="flex items-center gap-0.5 text-status-ok"><ArrowUp className="size-2.5" />UL</span>
        <span className="tabular-nums-mono min-w-0 text-right font-semibold text-status-ok">{formatNetworkSpeed(network.uploadKbPerSec)}</span>
      </div>

      <div className="relative min-h-9 min-w-0 overflow-hidden border border-border/70" role="img" aria-label={`${t.modules.network}: DL / UL, 0–${scale.label}`}>
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 180 60" preserveAspectRatio="none" aria-hidden="true">
          <g className="text-border" stroke="currentColor" strokeWidth="0.6">
            {[14, 25, 36, 47, 58].map((y) => <line key={`h${y}`} x1="0" x2="180" y1={y} y2={y} />)}
            {[30, 60, 90, 120, 150].map((x) => <line key={`v${x}`} x1={x} x2={x} y1="0" y2="60" />)}
          </g>
          {download && <polygon className="network-download" points={`${start},58 ${download} 180,58`} fill="currentColor" fillOpacity="0.12" />}
          {download && <polyline className="network-download" points={download} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
          {upload && <polyline className="text-status-ok" points={upload} fill="none" stroke="currentColor" strokeWidth="1.25" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}
        </svg>
        <span className="tabular-nums-mono absolute right-0.5 top-0.5 bg-card/90 px-0.5 text-[8px] leading-none text-muted-foreground">{scale.label}</span>
        <span className="tabular-nums-mono absolute bottom-0.5 left-0.5 bg-card/90 px-0.5 text-[8px] leading-none text-muted-foreground">0</span>
      </div>

      <div className="min-w-0">
        <div className="break-words text-[9px] leading-[10px] text-foreground" title={network.interfaceName}>{network.interfaceName}</div>
        <div className="mt-0.5 flex min-w-0 items-center justify-between gap-1">
          <span className={`text-[8px] leading-none ${isElectron ? "text-muted-foreground" : "text-status-warn"}`}>{isElectron ? t.networkNative : t.networkSimulated}</span>
          <Button
            variant="ghost"
            className="network-download h-4 shrink-0 gap-0.5 rounded-sm px-0.5 text-[9px] leading-none [&_svg]:size-2.5"
            title={t.networkSpeedTest}
            aria-label={t.networkSpeedTest}
            onClick={() => void getXcBridge().openExternal("https://www.speedtest.net/").catch(() => toast.error(t.networkSpeedTestError))}
          >
            <Gauge />Speed Test<ArrowUpRight />
          </Button>
        </div>
      </div>
    </section>
  );
}