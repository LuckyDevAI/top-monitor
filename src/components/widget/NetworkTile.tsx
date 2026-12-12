import { ArrowUpRight, Gauge, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getStrings } from "@/lib/i18n";
import { shortenInterfaceLabel } from "@/lib/network-label";
import { formatNetworkBitRate, getNetworkScale, getNetworkWavePercent } from "@/lib/network-scale";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getXcBridge } from "@/lib/xc-bridge";
import { ModuleCollapseButton } from "./ModuleControls";
import { WaveFillBackdrop } from "./DigitalSensors";

interface NetworkTileProps {
  lang: Language;
  network: TelemetrySnapshot["network"];
  dlHistory: number[];
  ulHistory: number[];
  isElectron: boolean;
  onCollapse: () => void;
}

/** One square wide, two tall (100 x 200 px): the wave gets most of the height and the values stay readable. */
export function NetworkTile({ lang, network, dlHistory, ulHistory, isElectron, onCollapse }: NetworkTileProps) {
  const t = getStrings(lang);
  const scale = getNetworkScale([...dlHistory, network.downloadKbPerSec], [...ulHistory, network.uploadKbPerSec]);
  const download = formatNetworkBitRate(network.downloadKbPerSec, lang);
  const upload = formatNetworkBitRate(network.uploadKbPerSec, lang);
  const interfaceLabel = shortenInterfaceLabel(network.interfaceName);
  const wavePercent = getNetworkWavePercent(network.downloadKbPerSec, network.uploadKbPerSec, scale.maxKbPerSec);

  return (
    <section
      className="widget-tile network-tile flex h-full min-w-0 flex-col justify-between gap-1 p-1.5"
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

      <div className="network-history-frame relative min-h-[60px] w-full flex-1 overflow-hidden rounded-sm" role="meter" aria-label={lang === "it" ? "Traffico di rete" : "Network traffic"} aria-valuenow={Math.round(wavePercent)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`DL ${download}, UL ${upload}, 0–${scale.label}`} title={lang === "it" ? "Livello: il maggiore tra download e upload rispetto al fondoscala" : "Level: the higher of download and upload relative to the scale"}>
        <WaveFillBackdrop percent={wavePercent} tone="accent" />
        <span className="network-scale-label absolute left-0.5 top-0.5 rounded-sm px-0.5 text-[8px] leading-[11px]">0–{lang === "en" ? scale.label.replace(",", ".") : scale.label}</span>
        <span className="absolute bottom-1 right-1 text-[13px] font-bold leading-none tabular-nums-mono">{Math.round(wavePercent)}%</span>
      </div>

      <div className="space-y-0.5 text-[11px] leading-[13px] tabular-nums-mono">
        <span className="block whitespace-nowrap text-foreground" title={`Download ${download}`}>↓ {download}</span>
        <span className="block whitespace-nowrap text-foreground" title={`Upload ${upload}`}>↑ {upload}</span>
      </div>

      <div className="min-w-0 space-y-1">
        <div className="break-words text-[9px] leading-[11px] text-foreground" title={network.interfaceName}>{interfaceLabel}</div>
        <div className="flex min-w-0 items-center justify-between gap-1">
          <span className="text-[8px] leading-none text-muted-foreground">{isElectron ? t.networkNative : t.networkSimulated}</span>
          <Button
            variant="ghost"
            className="network-download h-5 shrink-0 gap-0.5 rounded-sm px-1 text-[9px] leading-none [&_svg]:size-2.5"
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
