import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, ExternalLink, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MONITOR_WEB_URL, WINDOWS_DOWNLOAD_URL, WINDOWS_SETUP_URL } from "@/lib/desktop-release";
import { DESKTOP_APP_VERSION } from "@/lib/desktop-app-version";
import { WINDOWS_RELEASE } from "@/lib/windows-release";

export const Route = createFileRoute("/download")({
  head: () => ({ meta: [
    { title: "Scarica TOP MONITOR — Windows 10/11" },
    { name: "description", content: "Scarica la versione desktop di TOP MONITOR o apri il monitor web. Un unico collegamento per l'ultimo pacchetto Windows disponibile." },
    { property: "og:title", content: "Scarica TOP MONITOR — Windows 10/11" },
    { property: "og:description", content: "Monitor desktop con sensori nativi e versione web sempre allineata all'ultima pubblicazione." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DownloadsPage,
});

function DownloadsPage() {
  return (
    <main className="min-h-screen bg-background px-5 py-10 text-foreground sm:py-20">
      <div className="mx-auto max-w-2xl space-y-8">
        <Button asChild variant="ghost"><Link to="/"><ArrowLeft />Torna al monitor</Link></Button>
        <div className="space-y-3">
          <p className="font-mono text-xs tracking-widest text-primary">FREE FOR YOU</p>
          <h1 className="font-display text-4xl font-bold">TOP MONITOR</h1>
          <p className="text-muted-foreground">Un solo monitor. Due modi per utilizzarlo.</p>
        </div>
        <section className="space-y-4 rounded-xl border border-border bg-card p-6" aria-label="Versione Windows">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><Monitor className="size-5 text-primary" />Windows 10 / 11 · 64 bit</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">CPU, RAM e Rete ogni secondo; temperature e dischi ogni 5 secondi. Calendario mensile separato, temi a tendina e disposizioni personalizzabili.</p>
          {WINDOWS_RELEASE ? <>
            <div className="flex flex-wrap gap-3"><Button asChild className="w-full sm:w-auto"><a href={WINDOWS_SETUP_URL} target="_blank" rel="noopener noreferrer"><Download />Scarica installer Windows</a></Button><Button asChild variant="outline" className="w-full sm:w-auto"><a href={WINDOWS_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer"><Download />Scarica ZIP portabile</a></Button></div>
            <p className="text-xs text-muted-foreground">Versione {DESKTOP_APP_VERSION} · Installer .exe oppure ZIP portabile</p>
            <p className="text-sm leading-relaxed text-muted-foreground">Chiudi la copia già aperta. L’installer permette di scegliere una cartella vuota, aggiunge il programma al menu Start e configura l’avvio con Windows, disattivabile nell’ingranaggio. Il monitor non compare nella barra delle applicazioni: resta nell’area di notifica. Per lo ZIP:</p>
            <ol className="list-inside list-decimal space-y-2 text-sm text-muted-foreground"><li>Estrai tutto lo ZIP in una cartella nuova.</li><li>Avvia TOP-MONITOR.exe.</li><li>Completa la guida al primo avvio.</li></ol>
            <p className="text-xs leading-relaxed text-muted-foreground">Il programma non è firmato: Windows può mostrare un avviso sull'autore. Le letture dipendono dai sensori accessibili sul PC. La verifica su un PC Windows reale resta necessaria.</p>
            <p className="text-xs leading-relaxed text-muted-foreground">Questo collegamento offre sempre l'ultimo pacchetto pubblicato. Le copie già installate non si aggiornano automaticamente: per aggiornare occorre scaricare il nuovo ZIP.</p>
          </> : <p className="text-sm text-muted-foreground">Pacchetto Windows in preparazione.</p>}
        </section>
        <section className="space-y-4 rounded-xl border border-border bg-card p-6" aria-label="Versione web">
          <h2 className="text-xl font-semibold">Apri nel browser</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">La versione web mostra dati simulati: il browser non può leggere tutti i sensori del PC. Le modifiche a questo progetto arrivano agli utenti dopo la pubblicazione, al prossimo caricamento della pagina.</p>
          <Button asChild variant="outline"><a href={MONITOR_WEB_URL} target="_blank" rel="noopener noreferrer">Apri monitor web<ExternalLink /></a></Button>
        </section>
        <footer className="apprentice-footer flex items-center justify-center text-xs text-muted-foreground">
          <a
            href="https://apprentice.technology"
            target="_blank"
            rel="noopener noreferrer"
            className="apprentice-footer-link flex flex-col items-center justify-center text-center font-mono leading-snug tracking-widest transition-colors"
          >
            <span>FREE FOR YOU</span>
            <span>APPRENTICE.TECHNOLOGY</span>
          </a>
        </footer>
      </div>
    </main>
  );
}