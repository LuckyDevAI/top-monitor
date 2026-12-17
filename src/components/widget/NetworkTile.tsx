import { Gauge, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getStrings } from "@/lib/i18n";
import { shortenInterfaceLabel } from "@/lib/network-label";
import { formatNetworkBitRate, getNetworkScale, getNetworkWavePercent } from "@/lib/network-scale";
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

/** One 100 x 100 px square: readings overlay the recent full-duplex history. */
export function NetworkTile({ lang, network, dlHistory, ulHistory, isElectron, onCollapse }: NetworkTileProps) {
  const t = getStrings(lang);
  const scale = getNetworkScale([...dlHistory, network.downloadKbPerSec], [...ulHistory, network.uploadKbPerSec]);
  const download = formatNetworkBitRate(network.downloadKbPerSec, lang);
  const upload = formatNetworkBitRate(network.uploadKbPerSec, lang);
  const interfaceLabel = shortenInterfaceLabel(network.interfaceName);
  const wavePercent = getNetworkWavePercent(network.downloadKbPerSec, network.uploadKbPerSec, scale.maxKbPerSec);
  // The page already includes the current sample; never plot it twice.
  const downloads = dlHistory.slice(-24);
  const uploads = ulHistory.slice(-24);
  const count = Math.max(downloads.length, uploads.length);
  const barHeight = (value: number) => Number.isFinite(value)
    ? Math.min(100, Math.max(0, value) / scale.maxKbPerSec * 100) : 0;

  return (
    <section
      className="widget-tile network-tile flex h-full min-w-0 flex-col gap-0.5 p-1"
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

      <div className="network-history-frame relative min-h-0 w-full flex-1 overflow-hidden rounded-sm" role="meter" aria-label={lang === "it" ? "Traffico di rete" : "Network traffic"} aria-valuenow={Math.round(wavePercent)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`DL ${download}, UL ${upload}, 0–${scale.label}`} title={lang === "it" ? "Storico: download e upload sullo stesso fondoscala" : "History: download and upload on a shared scale"}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
          <path d="M0 25H100 M0 50H100 M0 75H100 M25 0V100 M50 0V100 M75 0V100" fill="none" stroke="var(--network-grid)" strokeWidth="0.5" />
          {Array.from({ length: count }, (_, index) => {
            const dl = barHeight(downloads[index - (count - downloads.length)] ?? 0);
            const ul = barHeight(uploads[index - (count - uploads.length)] ?? 0);
            const x = 100 - (count - index) * (100 / 24);
            return <g key={index}>
              <rect data-network-direction="download" x={x} y={100 - dl} width="1.7" height={dl} fill="var(--network-trace)" />
              <rect data-network-direction="upload" x={x + 1.9} y={100 - ul} width="1.7" height={ul} fill="var(--widget-accent)" opacity="0.7" />
            </g>;
          })}
        </svg>
        <span className="network-scale-label absolute left-0.5 top-0.5 rounded-sm px-0.5 text-[8px] leading-[11px]">0–{lang === "en" ? scale.label.replace(",", ".") : scale.label}</span>
        <div className="network-scale-label absolute bottom-0.5 left-0.5 rounded-sm px-0.5 text-[10px] font-semibold leading-[12px] tabular-nums-mono">
          <span className="block whitespace-nowrap" title={`Download ${download}`}>↓ {download}</span>
          <span className="block whitespace-nowrap" title={`Upload ${upload}`}>↑ {upload}</span>
        </div>
      </div>

      <div className="min-w-0">
        <div className="truncate text-[8px] leading-[10px] text-foreground" title={network.interfaceName}>{interfaceLabel}</div>
        <div className="flex min-w-0 items-center justify-between gap-0.5">
          <span className="text-[7px] leading-none text-muted-foreground">{isElectron ? t.networkNative : t.networkSimulated}</span>
          <Button
            variant="ghost"
            className="network-download h-3.5 shrink-0 gap-0.5 rounded-sm px-0.5 text-[8px] leading-none [&_svg]:size-2"
            title={t.networkSpeedTest}
            aria-label={t.networkSpeedTest}
            onClick={() => void getXcBridge().openExternal("https://www.speedtest.net/").catch(() => toast.error(t.networkSpeedTestError))}
          >
            <Gauge />Speed
          </Button>
        </div>
      </div>
    </section>
  );
}
