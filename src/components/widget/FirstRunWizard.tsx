import { calendarUrlIssue } from "@/lib/calendar-source";
import { useEffect, useState } from "react";
import { Calendar, Check, Cpu, Palette, Upload } from "lucide-react";
import type { CalendarMode, WidgetSettings } from "@/lib/top-monitor-types";
import { getStrings } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const ACCENTS = ["#38bdf8", "#22c55e", "#f59e0b", "#f43f5e", "#a855f7"];
const CALENDAR_LINK_PRESETS = [
  { label: "Google", url: "https://calendar.google.com" },
  { label: "Outlook", url: "https://outlook.live.com/calendar" },
  { label: "iCloud", url: "https://www.icloud.com/calendar" },
  { label: "Windows", url: "outlookcal:" },
];

interface FirstRunWizardProps {
  open: boolean;
  initialStep?: 1 | 2 | 3;
  settings: WidgetSettings;
  onFinish: (patch: Partial<WidgetSettings>) => void;
  onDismiss: () => void;
}

export function FirstRunWizard({
  open,
  initialStep = 1,
  settings,
  onFinish,
  onDismiss,
}: FirstRunWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(initialStep);
  const [draft, setDraft] = useState<WidgetSettings>(settings);

  useEffect(() => {
    if (open) {
      setStep(initialStep);
      setDraft(settings);
    }
  }, [open, initialStep, settings]);

  const t = getStrings(draft.language);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setDraft((prev) => ({
        ...prev,
        calendarMode: "file",
        calendarFileName: file.name,
        calendarIcsContent: content,
      }));
    };
    reader.readAsText(file);
  };

  const complete = () => {
    onFinish({
      language: draft.language,
      accentColor: draft.accentColor,
      calendarMode: draft.calendarMode,
      calendarUrl: draft.calendarUrl.trim(),
      calendarFileName: draft.calendarFileName,
      calendarIcsContent: draft.calendarIcsContent,
      calendarLinkUrl: draft.calendarLinkUrl.trim() || "https://calendar.google.com",
      calendarAgendaDays: draft.calendarAgendaDays,
      advancedSensors: draft.advancedSensors,
      sensorsWithoutUac: draft.sensorsWithoutUac,
      smartEnabled: draft.smartEnabled,
      diskIoEnabled: draft.diskIoEnabled,
      autoStartWindows: draft.autoStartWindows,
      minimizeToTray: draft.minimizeToTray,
      wizardCompleted: true,
    });
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onDismiss()}>
      <DialogContent className="max-w-md border-border bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="font-display text-base">{t.wizardTitle}</DialogTitle>
          <p className="text-xs text-muted-foreground">{t.wizardSubtitle}</p>
        </DialogHeader>

        <div className="flex items-center gap-1.5 pb-1">
          {([1, 2, 3] as const).map((s) => (
            <div
              key={s}
              className="h-1 flex-1 rounded-full transition-colors"
              style={{
                backgroundColor: s <= step ? draft.accentColor : "var(--color-secondary)",
              }}
            />
          ))}
        </div>

        {step === 1 && (
          <div className="space-y-4 py-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Palette className="size-4" style={{ color: draft.accentColor }} />
              <span>{t.wizardStep1}</span>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-muted-foreground">{t.languageLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                {(["it", "en"] as const).map((lang) => (
                  <Button
                    key={lang}
                    type="button"
                    variant={draft.language === lang ? "default" : "secondary"}
                    size="sm"
                    onClick={() => setDraft((p) => ({ ...p, language: lang }))}
                  >
                    {lang === "it" ? "Italiano" : "English"}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs text-muted-foreground">{t.accentColor}</span>
              <div className="flex items-center gap-2">
                {ACCENTS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, accentColor: hex }))}
                    className="flex size-7 items-center justify-center rounded-full border border-foreground/20"
                    style={{ backgroundColor: hex }}
                    aria-label={`Color ${hex}`}
                  >
                    {draft.accentColor === hex && <Check className="size-3.5 text-background" />}
                  </button>
                ))}
                <input
                  type="color"
                  value={draft.accentColor}
                  onChange={(e) => setDraft((p) => ({ ...p, accentColor: e.target.value }))}
                  className="h-7 w-9 cursor-pointer rounded border border-border bg-transparent"
                  aria-label={t.accentColor}
                />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-3 py-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Calendar className="size-4" style={{ color: draft.accentColor }} />
              <span>{t.wizardStep2}</span>
            </div>

            <div className="space-y-1.5 rounded-md bg-secondary/35 p-2.5">
              <span className="text-[11px] font-medium text-foreground">{t.calendarLinkLabel}</span>
              <div className="grid grid-cols-4 gap-1">
                {CALENDAR_LINK_PRESETS.map((preset) => (
                  <Button
                    key={preset.label}
                    type="button"
                    size="sm"
                    variant={draft.calendarLinkUrl === preset.url ? "default" : "secondary"}
                    className="h-6 px-1.5 text-[10px]"
                    onClick={() => setDraft((p) => ({ ...p, calendarLinkUrl: preset.url }))}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
              <Input
                value={draft.calendarLinkUrl}
                onChange={(e) => setDraft((p) => ({ ...p, calendarLinkUrl: e.target.value }))}
                placeholder={t.calendarLinkPlaceholder}
                className="h-7 text-xs"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  ["none", t.calNone],
                  ["file", t.calFile],
                  ["url", t.calUrl],
                ] as Array<[CalendarMode, string]>
              ).map(([mode, label]) => (
                <Button
                  key={mode}
                  type="button"
                  size="sm"
                  variant={draft.calendarMode === mode ? "default" : "secondary"}
                  className="h-auto whitespace-normal py-2 text-[11px]"
                  onClick={() => setDraft((p) => ({ ...p, calendarMode: mode }))}
                >
                  {label}
                </Button>
              ))}
            </div>

            {draft.calendarMode === "file" && (
              <label className="flex cursor-pointer flex-col items-center gap-1.5 rounded-md border border-dashed border-border bg-secondary/30 p-4 text-center text-xs text-muted-foreground hover:border-foreground/40">
                <Upload className="size-4" />
                <span>{draft.calendarFileName || t.calUploadHint}</span>
                <input type="file" accept=".ics,text/calendar" className="hidden" onChange={handleFileChange} />
              </label>
            )}

            {draft.calendarMode === "url" && (
              <div className="space-y-2">
              <p className="text-xs text-muted-foreground">{draft.language === "it" ? "Per Google usa Impostazioni e condivisione → Integra calendario → Indirizzo segreto in formato iCal. Non condividere questo link. L’autorizzazione Google personale richiede ancora la configurazione del servizio." : "For Google use Settings and sharing → Integrate calendar → Secret address in iCal format. Do not share this link. Personal Google authorization still requires service setup."}</p>
              <Input
                aria-label={t.calUrl}
                value={draft.calendarUrl}
                onChange={(e) => setDraft((p) => ({ ...p, calendarUrl: e.target.value }))}
                placeholder={t.calUrlPlaceholder}
                className="text-xs"
              />
              {draft.calendarUrl.trim() && calendarUrlIssue(draft.calendarUrl) && <p role="alert" className="text-xs text-status-warn">{draft.language === "it" ? "Questo indirizzo non è un feed iCal. Il link della pagina Google apre il calendario, ma non importa gli eventi." : "This is not an iCal feed. A Google page link opens the calendar but does not import events."}</p>}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3 py-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Cpu className="size-4" style={{ color: draft.accentColor }} />
              <span>{t.wizardStep3}</span>
            </div>
            <div className="space-y-2 rounded-md bg-secondary/40 p-3">
              {(
                [
                  ["advancedSensors", t.advancedSensors],
                  ["sensorsWithoutUac", t.sensorsWithoutUac],
                  ["smartEnabled", t.smartEnabled],
                  ["diskIoEnabled", t.diskIoEnabled],
                  ["autoStartWindows", t.autoStart],
                  ["minimizeToTray", t.minimizeTrayPref],
                ] as Array<[keyof WidgetSettings, string]>
              ).map(([key, label]) => (
                <div key={key} className="flex items-center gap-2">
                  <Checkbox
                    id={`wiz-${key}`}
                    checked={Boolean(draft[key])}
                    onCheckedChange={(v) => setDraft((p) => ({ ...p, [key]: Boolean(v) }))}
                  />
                  <Label htmlFor={`wiz-${key}`} className="cursor-pointer text-xs font-normal">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Button type="button" variant="ghost" size="sm" className="text-xs" onClick={onDismiss}>
            {t.wizardSkip}
          </Button>
          <div className="flex gap-1.5">
            {step > 1 && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="text-xs"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              >
                {t.wizardBack}
              </Button>
            )}
            {step < 3 ? (
              <Button
                type="button"
                size="sm"
                className="text-xs"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
              >
                {t.wizardNext}
              </Button>
            ) : (
              <Button type="button" size="sm" className="text-xs" onClick={complete}>
                {t.wizardFinish}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}