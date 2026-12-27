import { PRIVACY_CHECK_IDS, privacyLabels, privacySummary, type PrivacyReport } from "./hardware-privacy";
import type { Language } from "./top-monitor-types";

/** Export only the approved report fields, never hardware identifiers. Called on user action. */
export async function createPrivacyPdf(report: PrivacyReport, lang: Language) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const it = lang === "it";
  const labels = privacyLabels[lang];
  doc.setProperties({ title: it ? "TOP MONITOR - Controlla Privacy" : "TOP MONITOR - Privacy check" });
  let y = 22;
  const text = (value: string, size = 11, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(value, 172) as string[];
    for (const line of lines) {
      if (y > 275) { doc.addPage(); y = 22; }
      doc.text(line, 19, y);
      y += size * 0.48;
    }
    y += 3;
  };
  text("TOP MONITOR", 20, true);
  text(it ? "Controlla Privacy - Rapporto locale" : "Privacy check - Local report", 15, true);
  text(`${it ? "Scansione" : "Scanned"}: ${new Date(report.scannedAt).toLocaleString(it ? "it-IT" : "en-GB")}`);
  text(`${it ? "Ambiente" : "Environment"}: ${report.source === "desktop" ? "Desktop" : "Browser"}`);
  text(`${it ? "Esito generale" : "Overall result"}: ${labels[privacySummary(report)]}`, 12, true);
  for (const id of PRIVACY_CHECK_IDS) {
    const check = report.checks.find(item => item.id === id);
    text(`${labels[id]}: ${labels[check?.level ?? "unknown"]}${check?.count !== undefined ? ` (${check.count})` : ""}`);
  }
  y += 4;
  text(it ? "Limiti e informazioni" : "Limits and information", 12, true);
  text("Controlli locali su richiesta, senza invio al cloud o modifica dei permessi. Non è una certificazione di sicurezza e non rileva tutti gli accessi in corso. Giallo indica attenzione o dati mancanti; non verificabile non significa sicuro.", 10);
  text("Local checks on request, with no cloud upload or permission changes. Not a security certification or a detector of every ongoing access. Yellow indicates attention or missing data; unavailable does not mean safe.", 10);
  if (report.source === "browser") text(it ? "Il browser non può controllare la privacy di tutto il PC. Nessun risultato hardware viene simulato." : "The browser cannot check whole-device privacy. Hardware results are not simulated.", 10);
  text(it ? "Verifica nelle impostazioni privacy del sistema quali app hanno accesso a fotocamera, microfono e posizione. Un permesso concesso non indica abuso." : "Review app access to camera, microphone and location in system privacy settings. A granted permission does not mean abuse.", 10);
  text(it ? "Seriali, MAC e identificativi hardware non sono inclusi. L'esposizione da parte di altre app non è verificabile." : "Serials, MACs and hardware identifiers are not included. Exposure by other apps cannot be verified.", 10);
  const filename = `TOP-MONITOR-Privacy-${new Date(report.scannedAt).toISOString().replace(/[:.]/g, "-")}.pdf`;
  return { blob: doc.output("blob"), filename };
}

export async function downloadPrivacyPdf(report: PrivacyReport, lang: Language) {
  const { blob, filename } = await createPrivacyPdf(report, lang);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Keep the URL alive while the browser accepts the download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}