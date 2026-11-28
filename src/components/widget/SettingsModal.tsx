import { RotateCcw } from "lucide-react";
import type { Language, ModuleId, WidgetSettings } from "@/lib/top-monitor-types";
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
import { Label } from "@/components/ui/label";

const ACCENT_PRESETS = ["#38bdf8", "#22c55e", "#f59e0b", "#f43f5e", "#a855f7", "#e2e8f0"];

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

  const setLang = (language: Language) => onUpdate({ language });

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