import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, ExternalLink, Monitor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DESKTOP_DOWNLOAD_URL, MONITOR_WEB_URL } from "@/lib/desktop-release";

export const Route = createFileRoute("/download")({
  head: () => ({ meta: [
    { title: "Scarica TOP MONITOR — Windows, macOS e Linux" },
    { name: "description", content: "Scarica l'ultima release desktop di TOP MONITOR per Windows, macOS e Linux dalla pagina ufficiale delle release GitHub." },
    { property: "og:title", content: "Scarica TOP MONITOR — Windows, macOS e Linux" },
    { property: "og:description", content: "Scegli il pacchetto per il tuo sistema dall'ultima release ufficiale di TOP MONITOR su GitHub." },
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
        <section className="space-y-4 rounded-xl border border-border bg-card p-6" aria-label="Versione desktop">
          <h2 className="flex items-center gap-2 text-xl font-semibold"><Monitor className="size-5 text-primary" />Windows · macOS · Linux</h2>
          <p className="text-sm leading-relaxed text-muted-foreground">CPU, GPU, RAM e Rete con grafici in tempo reale, temperature, dischi, meteo e calendario. Scegli il pacchetto corretto dall’ultima release ufficiale su GitHub.</p>
          <Button asChild className="w-full sm:w-auto"><a href={DESKTOP_DOWNLOAD_URL} target="_blank" rel="noopener noreferrer"><Download />Scarica l’ultima release (GitHub)</a></Button>
          <div className="rounded-lg border border-border bg-secondary/30 p-4">
            <h3 className="text-sm font-semibold">Quale file scegliere</h3>
            <ul className="mt-2 list-inside list-disc space-y-2 text-sm leading-relaxed text-muted-foreground">
              <li><strong className="text-foreground">Windows 10/11:</strong> Setup (.exe) per l’installazione oppure ZIP per la versione portabile.</li>
              <li><strong className="text-foreground">macOS Apple Silicon:</strong> pacchetto Apple Silicon per Mac M1, M2, M3 e M4.</li>
              <li><strong className="text-foreground">macOS Intel:</strong> pacchetto Intel per i Mac con processore Intel.</li>
              <li><strong className="text-foreground">Linux:</strong> pacchetto Linux.</li>
            </ul>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">Il collegamento apre sempre la release più recente. Chiudi la copia già aperta prima di installare o sostituire il programma; le copie installate non si aggiornano automaticamente.</p>
          <p className="text-xs leading-relaxed text-muted-foreground">I pacchetti non sono firmati: il sistema operativo può mostrare un avviso sull’autore. Le letture dipendono dai sensori accessibili sul computer.</p>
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
