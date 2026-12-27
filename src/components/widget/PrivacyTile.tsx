import { useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getXcBridge } from "@/lib/xc-bridge";
import { privacyLabels, privacySummary, unavailablePrivacyReport, type PrivacyReport } from "@/lib/hardware-privacy";
import { getStrings } from "@/lib/i18n";
import type { Language } from "@/lib/top-monitor-types";
import { ModuleCollapseButton } from "./ModuleControls";
import { downloadPrivacyPdf } from "@/lib/privacy-pdf";

const colors = { ok: "var(--metric-ok)", warn: "var(--privacy-warn)", crit: "var(--status-crit)" };
export function PrivacyTile({ lang, onCollapse }: { lang: Language; onCollapse: () => void }) {
  const t = getStrings(lang);
  const labels = privacyLabels[lang];
  const [report, setReport] = useState<PrivacyReport | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const scanning = useRef(false);
  const level = privacySummary(report);
  async function scan() {
    if (scanning.current) return;
    scanning.current = true;
    setBusy(true);
    const bridge = getXcBridge();
    try {
      setReport(bridge.scanHardwarePrivacy ? await bridge.scanHardwarePrivacy() : unavailablePrivacyReport(bridge.isElectron ? "desktop" : "browser"));
    } catch {
      setReport(unavailablePrivacyReport(bridge.isElectron ? "desktop" : "browser"));
    } finally { scanning.current = false; setBusy(false); }
  }
  return <>
    <section aria-label={t.modules.privacy} className="widget-tile flex h-full min-h-0 min-w-0 flex-col overflow-hidden p-1.5">
      <div className="flex items-start justify-between gap-1">
        <span className="sensor-title text-[10px] font-semibold leading-tight">{t.modules.privacy}</span>
        <ModuleCollapseButton label={t.collapseModule} moduleName={t.modules.privacy} onClick={onCollapse} />
      </div>
      <button type="button" aria-label={lang === "it" ? "Apri controllo privacy" : "Open privacy check"} onClick={() => setOpen(true)} className="flex min-h-0 flex-1 flex-col items-center justify-evenly rounded-sm focus-visible:outline-2 focus-visible:outline-ring">
        <ShieldCheck className="size-5 text-muted-foreground" />
        <span role="status" className="flex items-center gap-1 text-[9px] font-semibold leading-tight">
          <span data-privacy-status={level} className="size-3 shrink-0 rounded-full" style={{ background: colors[level] }} />{labels[level]}
        </span>
        <span className="text-[8px] text-muted-foreground">{report ? (lang === "it" ? "Vedi rapporto" : "View report") : (lang === "it" ? "Da verificare" : "Not checked")}</span>
      </button>
    </section>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[85dvh] w-[calc(100vw-16px)] max-w-md gap-3 overflow-y-auto p-3">
        <DialogTitle className="pr-8 text-base">{t.modules.privacy}</DialogTitle>
        <DialogDescription className="text-xs">{lang === "it" ? "Controlli locali, solo su richiesta. Nessun dato inviato al cloud e nessuna modifica ai permessi. Non è una certificazione di sicurezza né rileva tutti gli accessi in corso." : "Local checks on request. No cloud upload or permission changes. Not a security certification or a detector of every ongoing access."}</DialogDescription>
        <p className="text-xs text-muted-foreground">{lang === "it" ? "Verde: tutto OK nei controlli disponibili. Giallo: attenzione o dati mancanti. Rosso: controlla subito una protezione disattivata." : "Green: all available checks OK. Yellow: attention or missing data. Red: check a disabled protection now."}</p>
        <button type="button" disabled={busy} onClick={() => void scan()} className="omni-action rounded-sm border border-border bg-secondary p-2 text-xs disabled:opacity-60">{busy ? (lang === "it" ? "Scansione in corso…" : "Scanning…") : (lang === "it" ? "Avvia scansione" : "Start scan")}</button>
        <button type="button" disabled={!report || busy || exporting} onClick={async () => {
          if (!report || busy || exporting) return;
          setExporting(true); setExportError(false);
          try { await downloadPrivacyPdf(report, lang); }
          catch { setExportError(true); }
          finally { setExporting(false); }
        }} className="omni-action rounded-sm border border-border bg-secondary p-2 text-xs disabled:opacity-60">{exporting ? (lang === "it" ? "Preparazione PDF…" : "Preparing PDF…") : (lang === "it" ? "Scarica PDF" : "Download PDF")}</button>
        {!report && <p className="text-[10px] text-muted-foreground">{lang === "it" ? "Avvia una scansione per scaricare il rapporto PDF." : "Start a scan to download the PDF report."}</p>}
        {exportError && <p role="alert" className="text-xs">{lang === "it" ? "Non è stato possibile scaricare il PDF. Riprova." : "Could not download the PDF. Please try again."}</p>}
        {report && <div className="space-y-2">
          <p role="status" className="text-sm font-semibold" style={{ color: colors[level] }}>{labels[level]}</p>
          <p className="text-[10px] text-muted-foreground">{new Date(report.scannedAt).toLocaleString(lang === "it" ? "it-IT" : "en-GB")}</p>
          {report.source === "browser" && <p className="text-xs">{lang === "it" ? "Il browser non può controllare la privacy di tutto il PC. Usa il desktop aggiornato; nessun risultato hardware viene simulato." : "The browser cannot check whole-device privacy. Use the updated desktop; hardware results are not simulated."}</p>}
          {report.checks.map((check) => <div key={check.id} className="border-t border-border pt-2 text-xs">
            <p className="font-medium">{labels[check.id]}</p>
            <p style={{ color: check.level === "unknown" ? "var(--muted-foreground)" : colors[check.level] }}>{labels[check.level]}{check.count !== undefined ? ` · ${check.count}` : ""}</p>
            {(check.id === "camera" || check.id === "microphone" || check.id === "location") && <p className="text-[10px] text-muted-foreground">{lang === "it" ? "Verifica nelle impostazioni privacy del sistema quali app hanno accesso. Un permesso concesso non indica abuso." : "Review app access in system privacy settings. A granted permission does not mean abuse."}</p>}
            {check.id === "identifiers" && <p className="text-[10px] text-muted-foreground">{lang === "it" ? "Seriali, MAC e identificativi non vengono mostrati né salvati nel rapporto. La loro esposizione da parte di altre app non è verificabile." : "Serials, MACs and identifiers are not shown or saved in the report. Exposure by other apps cannot be verified."}</p>}
          </div>)}
        </div>}
      </DialogContent>
    </Dialog>
  </>;
}