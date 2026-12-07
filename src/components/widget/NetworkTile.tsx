import { ArrowUpRight, Gauge, Network } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatNetworkSpeed } from "@/lib/formatters";
import { getStrings } from "@/lib/i18n";
import { getNetworkScale } from "@/lib/network-scale";
import type { Language, TelemetrySnapshot } from "@/lib/top-monitor-types";
import { getXcBridge } from "@/lib/xc-bridge";
import { ArcGauge } from "./DigitalSensors";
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
  const activeKb = Math.max(network.downloadKbPerSec, network.uploadKbPerSec);
  const gaugePct = scale.maxKbPerSec > 0 ? Math.min(100, (activeKb / scale.maxKbPerSec) * 100) : 0;
  const tone = gaugePct >= 90 ? "crit" : gaugePct >= 75 ? "warn" : "ok";

  return (
    <section
      className="widget-tile network-tile flex h-full min-w-0 flex-col justify-between gap-0.5 p-1.5"
      title={`DL ${formatNetworkSpeed(network.downloadKbPerSec)} · UL ${formatNetworkSpeed(network.uploadKbPerSec)} · ${network.interfaceName}`}
    >
      <div className="flex min-w-0 items-center justify-between gap-1">
        <div className="flex min-w-0 items-center gap-1 text-[9px] font-medium uppercase leading-3 text-muted-foreground">
          <Network className="network-download size-2.5 shrink-0" />
          <span className="truncate">{t.modules.network}</span>
        </div>
        <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.network} onClick={onCollapse} />
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-[96px] flex-1 items-center justify-center">
        <ArcGauge
          percent={gaugePct}
          tone={tone}
          valueLabel={formatNetworkSpeed(activeKb)}
          maxLabel={`max ${scale.label}`}
          ariaLabel={`${t.modules.network}: ${formatNetworkSpeed(activeKb)}, 0–${scale.label}`}
        />
      </div>

      <div className="min-w-0 space-y-0.5">
        <div className="break-words text-[8px] leading-[9px] text-foreground" title={network.interfaceName}>{network.interfaceName}</div>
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