import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import type { Language, ModuleId, SimulatedHardwareProfile, WidgetSettings } from "@/lib/top-monitor-types";
import { DEFAULT_SIMULATED_HARDWARE, normalizeSimulatedHardware } from "@/lib/xc-bridge";
import { detectBrowserHardwareProfile } from "@/lib/hardware-detect";
import { getStrings, MODULE_ORDER } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ACCENT_PRESETS = ["#EAB308", "#38bdf8", "#22c55e", "#f59e0b", "#f43f5e", "#a855f7", "#e2e8f0"];

interface SettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: WidgetSettings;
  isElectron: boolean;
  onUpdate: (patch: Partial<WidgetSettings>) => void;
  onToggleModule: (id: ModuleId, enabled: boolean) => void;
  onToggleTaskScheduler: (enabled: boolean) => void;
  onReopenWizard: () => void;
}

export function SettingsModal({
  open,
  onOpenChange,
  settings,
  isElectron,
  onUpdate,
  onToggleModule,
  onToggleTaskScheduler,
  onReopenWizard,
}: SettingsModalProps) {
  const t = getStrings(settings.language);
  const [hwDraft, setHwDraft] = useState<SimulatedHardwareProfile>(() =>
    normalizeSimulatedHardware(settings.simulatedHardware),
  );
  const [hwError, setHwError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setHwDraft(normalizeSimulatedHardware(settings.simulatedHardware));
      setHwError(null);
    }
  }, [open, settings.simulatedHardware]);

  const setLang = (language: Language) => onUpdate({ language });

  const handleSaveHardware = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwDraft.cpuName.trim() || !hwDraft.gpuName.trim() || !hwDraft.networkInterfaceName.trim()) {
      setHwError(settings.language === "it" ? "Inserisci CPU, GPU e scheda di rete." : "Enter CPU, GPU, and network adapter.");
      return;
    }
    if (
      !Number.isFinite(hwDraft.cpuCores) || hwDraft.cpuCores < 1 ||
      !Number.isFinite(hwDraft.cpuThreads) || hwDraft.cpuThreads < hwDraft.cpuCores ||
      !Number.isFinite(hwDraft.gpuVramTotalGb) || hwDraft.gpuVramTotalGb < 1 ||
      !Number.isFinite(hwDraft.ramTotalGb) || hwDraft.ramTotalGb < 2
    ) {
      setHwError(
        settings.language === "it"
          ? "Controlla i valori numerici (RAM ≥ 2 GB, VRAM ≥ 1 GB, Thread ≥ Core)."
          : "Check numeric values (RAM ≥ 2 GB, VRAM ≥ 1 GB, Threads ≥ Cores).",
      );
      return;
    }
    setHwError(null);
    onUpdate({ simulatedHardware: normalizeSimulatedHardware(hwDraft) });
    toast.success(t.profileSaved);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto border-border bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="font-display text-base tracking-tight">
            {t.settings} — {t.appTitle}
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            {isElectron ? t.modeElectron : t.modeSimulated}
          </p>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.appearanceTitle}
            </h3>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-secondary/40 p-2.5">
              <span className="text-xs font-medium">{t.accentColor}</span>
              <div className="flex items-center gap-1.5">
                {ACCENT_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdate({ accentColor: hex })}
                    className="size-5 rounded-full border border-foreground/20 transition-transform hover:scale-110"
                    style={{
                      backgroundColor: hex,
                      outline: settings.accentColor === hex ? "2px solid currentColor" : "none",
                      outlineOffset: 2,
                    }}
                    aria-label={`Accent ${hex}`}
                  />
                ))}
                <input
                  type="color"
                  value={settings.accentColor}
                  onChange={(e) => onUpdate({ accentColor: e.target.value })}
                  aria-label={t.accentColor}
                  className="h-6 w-8 cursor-pointer rounded border border-border bg-transparent p-0"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-md bg-secondary/40 p-2.5">
              <span className="text-xs font-medium">{t.languageLabel}</span>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant={settings.language === "it" ? "default" : "secondary"}
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setLang("it")}
                >
                  Italiano
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={settings.language === "en" ? "default" : "secondary"}
                  className="h-7 px-2.5 text-xs"
                  onClick={() => setLang("en")}
                >
                  English
                </Button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.modulesTitle}
            </h3>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {MODULE_ORDER.map((id) => (
                <label
                  key={id}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-md bg-secondary/40 px-2.5 py-2 text-xs hover:bg-secondary/70"
                >
                  <span>{t.modules[id]}</span>
                  <Switch
                    checked={settings.enabledModules[id]}
                    onCheckedChange={(checked) => onToggleModule(id, checked)}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t.hardwareTitle}
            </h3>
            <div className="space-y-2 rounded-md bg-secondary/40 p-3">
              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="pref-adv-sensors"
                  checked={settings.advancedSensors}
                  onCheckedChange={(v) => onUpdate({ advancedSensors: Boolean(v) })}
                />
                <Label htmlFor="pref-adv-sensors" className="cursor-pointer text-xs font-normal">
                  {t.advancedSensors}
                </Label>
              </div>

              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="pref-no-uac"
                  checked={settings.sensorsWithoutUac}
                  onCheckedChange={(v) => onToggleTaskScheduler(Boolean(v))}
                />
                <Label htmlFor="pref-no-uac" className="cursor-pointer text-xs font-normal">
                  {t.sensorsWithoutUac}
                </Label>
              </div>

              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="pref-smart"
                  checked={settings.smartEnabled}
                  onCheckedChange={(v) => onUpdate({ smartEnabled: Boolean(v) })}
                />
                <Label htmlFor="pref-smart" className="cursor-pointer text-xs font-normal">
                  {t.smartEnabled}
                </Label>
              </div>

              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="pref-usb"
                  checked={settings.includeRemovableDisks}
                  onCheckedChange={(v) => onUpdate({ includeRemovableDisks: Boolean(v) })}
                />
                <Label htmlFor="pref-usb" className="cursor-pointer text-xs font-normal">
                  {t.includeRemovable}
                </Label>
              </div>

              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="pref-disk-io"
                  checked={settings.diskIoEnabled}
                  onCheckedChange={(v) => onUpdate({ diskIoEnabled: Boolean(v) })}
                />
                <Label htmlFor="pref-disk-io" className="cursor-pointer text-xs font-normal">
                  {t.diskIoEnabled}
                </Label>
              </div>

              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="pref-autostart"
                  checked={settings.autoStartWindows}
                  onCheckedChange={(v) => onUpdate({ autoStartWindows: Boolean(v) })}
                />
                <Label htmlFor="pref-autostart" className="cursor-pointer text-xs font-normal">
                  {t.autoStart}
                </Label>
              </div>

              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="pref-tray"
                  checked={settings.minimizeToTray}
                  onCheckedChange={(v) => onUpdate({ minimizeToTray: Boolean(v) })}
                />
                <Label htmlFor="pref-tray" className="cursor-pointer text-xs font-normal">
                  {t.minimizeTrayPref}
                </Label>
              </div>
            </div>
          </div>

          {!isElectron && (
            <form onSubmit={handleSaveHardware} className="space-y-2.5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t.simulatedProfileTitle}
                </h3>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{t.simulatedProfileHint}</p>
              </div>
              <div className="space-y-2 rounded-md bg-secondary/40 p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="hw-cpu" className="text-[11px]">{t.cpuModelLabel}</Label>
                    <Input id="hw-cpu" className="h-8 text-xs" value={hwDraft.cpuName}
                      onChange={(e) => setHwDraft((p) => ({ ...p, cpuName: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="hw-cores" className="text-[11px]">{t.coresLabel}</Label>
                    <Input id="hw-cores" type="number" min={1} max={256} className="h-8 text-xs" value={hwDraft.cpuCores}
                      onChange={(e) => setHwDraft((p) => ({ ...p, cpuCores: Number(e.target.value) }))} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="hw-threads" className="text-[11px]">{t.threadsLabel}</Label>
                    <Input id="hw-threads" type="number" min={1} max={512} className="h-8 text-xs" value={hwDraft.cpuThreads}
                      onChange={(e) => setHwDraft((p) => ({ ...p, cpuThreads: Number(e.target.value) }))} />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="hw-gpu" className="text-[11px]">{t.gpuModelLabel}</Label>
                    <Input id="hw-gpu" className="h-8 text-xs" value={hwDraft.gpuName}
                      onChange={(e) => setHwDraft((p) => ({ ...p, gpuName: e.target.value }))} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="hw-vram" className="text-[11px]">{t.vramTotalLabel}</Label>
                    <Input id="hw-vram" type="number" min={1} max={192} step={0.5} className="h-8 text-xs" value={hwDraft.gpuVramTotalGb}
                      onChange={(e) => setHwDraft((p) => ({ ...p, gpuVramTotalGb: Number(e.target.value) }))} />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="hw-ram" className="text-[11px]">{t.ramTotalLabel}</Label>
                    <Input id="hw-ram" type="number" min={2} max={1024} step={1} className="h-8 text-xs" value={hwDraft.ramTotalGb}
                      onChange={(e) => setHwDraft((p) => ({ ...p, ramTotalGb: Number(e.target.value) }))} />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor="hw-lan" className="text-[11px]">{t.lanModelLabel}</Label>
                    <Input id="hw-lan" className="h-8 text-xs" value={hwDraft.networkInterfaceName}
                      onChange={(e) => setHwDraft((p) => ({ ...p, networkInterfaceName: e.target.value }))} />
                  </div>
                </div>
                {hwError && <p className="text-[11px] text-destructive">{hwError}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      onClick={() => {
                        const detected = normalizeSimulatedHardware(
                          detectBrowserHardwareProfile(DEFAULT_SIMULATED_HARDWARE),
                        );
                        setHwDraft(detected);
                        setHwError(null);
                        onUpdate({ simulatedHardware: detected, hardwareAutoDetected: true });
                        toast.success(t.profileDetected);
                      }}
                    >
                      {t.detectProfile}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-muted-foreground"
                      onClick={() => {
                        const reset = { ...DEFAULT_SIMULATED_HARDWARE };
                        setHwDraft(reset);
                        setHwError(null);
                        onUpdate({ simulatedHardware: reset, hardwareAutoDetected: true });
                        toast.success(t.profileSaved);
                      }}
                    >
                      {t.resetProfile}
                    </Button>
                  </div>
                  <Button type="submit" size="sm" className="h-7 text-xs">
                    {t.saveProfile}
                  </Button>
                </div>
              </div>
            </form>
          )}

          <div className="flex items-center justify-between border-t border-border pt-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={() => {
                onOpenChange(false);
                onReopenWizard();
              }}
            >
              <RotateCcw className="size-3.5" />
              {t.reopenWizard}
            </Button>
            <Button type="button" size="sm" className="text-xs" onClick={() => onOpenChange(false)}>
              {t.close}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}