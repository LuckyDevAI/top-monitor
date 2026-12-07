import { ArrowUpRight, Gauge, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getStrings } from "@/lib/i18n";
import { shortenInterfaceLabel } from "@/lib/network-label";
import { formatNetworkBitRate, getNetworkScale } from "@/lib/network-scale";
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

export function NetworkTile({ lang, network, dlHistory, ulHistory, isElectron, onCollapse }: NetworkTileProps) {
  const t = getStrings(lang);
  const scale = getNetworkScale([...dlHistory, network.downloadKbPerSec], [...ulHistory, network.uploadKbPerSec]);
  const download = formatNetworkBitRate(network.downloadKbPerSec, lang);
  const upload = formatNetworkBitRate(network.uploadKbPerSec, lang);
  const interfaceLabel = shortenInterfaceLabel(network.interfaceName);
  // Fixed 60-sample window keeps time spacing stable as history fills up.
  const points = (history: number[], current: number) => {
    const recent = [...history.slice(-59), current];
    const samples: number[] = [...Array<number>(60 - recent.length).fill(0), ...recent];
    return samples.map((value, index) => {
      const x = ((60 - samples.length + index) / 59) * 180;
      const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
      const y = 59 - Math.min(1, safe / scale.maxKbPerSec) * 56;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    }).join(" ");
  };
  const dlPoints = points(dlHistory, network.downloadKbPerSec);
  const ulPoints = points(ulHistory, network.uploadKbPerSec);

  return (
    <section
      className="widget-tile network-tile flex h-full min-w-0 flex-col justify-between gap-0.5 p-1.5"
      aria-label={t.modules.network}
      title={`DL ${download} · UL ${upload} · ${network.interfaceName}`}
    >
      <div className="flex min-w-0 items-center justify-between gap-1">
        <div className="flex shrink-0 items-center gap-1 text-[9px] font-medium uppercase leading-3 text-muted-foreground">
          <Network className="network-download size-2.5 shrink-0" />
          <span className="whitespace-nowrap" title={t.modules.network}>{t.tileTitles.network}</span>
        </div>
        <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.network} onClick={onCollapse} />
      </div>

      <div className="network-history-frame relative min-h-[24px] w-full flex-1 overflow-hidden rounded-sm">
        <svg viewBox="0 0 180 62" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label={`${t.modules.network}: DL ${download}, UL ${upload}, 0–${scale.label}`}>
          {Array.from({ length: 9 }, (_, index) => <line key={`v${index}`} x1={index * 20 + 10} x2={index * 20 + 10} y1="0" y2="62" stroke="var(--network-grid)" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />)}
          {[12, 24, 36, 48, 60].map(y => <line key={y} x1="0" x2="180" y1={y} y2={y} stroke="var(--network-grid)" strokeWidth="0.7" vectorEffect="non-scaling-stroke" />)}
          <polygon points={`0,62 ${dlPoints} 180,62`} fill="var(--network-trace)" fillOpacity="0.12" />
          <polyline points={ulPoints} fill="none" stroke="var(--network-upload)" strokeWidth="1.2" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
          <polyline points={dlPoints} fill="none" stroke="var(--network-trace)" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="network-scale-label absolute right-0.5 top-0.5 rounded-sm px-0.5 text-[7px] leading-[9px]">0–{lang === "en" ? scale.label.replace(",", ".") : scale.label}</span>
      </div>

      <div className="grid grid-cols-2 gap-0.5 text-[7px] leading-[9px] tabular-nums-mono">
        <span className="whitespace-nowrap text-foreground" title={`Download ${download}`}>↓ {download}</span>
        <span className="whitespace-nowrap text-status-warn" title={`Upload ${upload}`}>↑ {upload}</span>
      </div>
      <div className="min-w-0 space-y-0.5">
        <div className="break-words text-[8px] leading-[9px] text-foreground" title={network.interfaceName}>{interfaceLabel}</div>
        <div className="flex min-w-0 items-center justify-between gap-1">
          <span className={`text-[8px] leading-none ${isElectron ? "text-muted-foreground" : "text-status-warn"}`}>{isElectron ? t.networkNative : t.networkSimulated}</span>
          <Button
            variant="ghost"
            className="network-download h-3.5 shrink-0 gap-0.5 rounded-sm px-0.5 text-[8px] leading-none [&_svg]:size-2"
            title={t.networkSpeedTest}
            aria-label={t.networkSpeedTest}
            onClick={() => void getXcBridge().openExternal("https://www.speedtest.net/").catch(() => toast.error(t.networkSpeedTestError))}
          >
            <Gauge />Speed<ArrowUpRight />
          </Button>
        </div>
      </div>
    </section>
  );
}