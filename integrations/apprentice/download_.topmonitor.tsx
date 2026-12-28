import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

const TITLE = "Top Monitor — Free software | apprentice.technology";
const DESC = "Top Monitor: free desktop monitoring for Windows, macOS and Linux. CPU, GPU, memory, network, temperatures, disks, weather and calendar.";
const URL = "https://apprentice.technology/download/topmonitor";

export const Route = createFileRoute("/download_/topmonitor")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: URL },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
  component: TopMonitorPage,
});

const T = {
  en: {
    back: "All software",
    desc: "A compact desktop mega-widget: live CPU, GPU, memory, network, temperatures, disks, weather and calendar.",
    open: "Open Top Monitor",
    availability: "The web monitor uses simulated data. Published changes appear on the next reload. Installed desktop copies require a new download.",
    download: "Download latest release (GitHub)",
    choose: "Choose Windows Setup (.exe), Windows ZIP, macOS Apple Silicon (M1–M4), macOS Intel or Linux.",
    preview: "Live web monitor",
    rights: "All rights reserved.",
  },
  it: {
    back: "Tutti i software",
    desc: "Un mega-widget compatto per il desktop: CPU, GPU, memoria, rete, temperature, dischi, meteo e calendario in tempo reale.",
    open: "Apri Top Monitor",
    availability: "Il monitor web usa dati simulati. Le modifiche pubblicate appaiono al prossimo caricamento. Le copie desktop installate richiedono un nuovo download.",
    download: "Scarica l'ultima release (GitHub)",
    choose: "Scegli Windows Setup (.exe), Windows ZIP, macOS Apple Silicon (M1–M4), macOS Intel oppure Linux.",
    preview: "Monitor web",
    rights: "Tutti i diritti riservati.",
  },
} as const;

function TopMonitorPage() {
  const [lang, setLang] = useState<"en" | "it">("en");
  const t = T[lang];
  return (
    <div lang={lang} className="flex min-h-screen flex-col bg-background font-body text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 pt-6 sm:px-8 lg:px-16 lg:pt-10">
        <Link to="/" translate="no" className="text-[11px] font-medium uppercase tracking-normal">apprentice.technology</Link>
        <nav aria-label={lang === "en" ? "Main navigation and language" : "Navigazione e lingua"} className="ml-auto flex items-center gap-3 text-[11px] uppercase tracking-normal sm:gap-6">
          <Link to="/download" className="text-primary">Download</Link>
          <Link to="/blog" className="text-muted-foreground hover:text-foreground">Blog</Link>
          {(["en", "it"] as const).map((l, i) => (
            <span key={l} translate="no" className="flex items-center gap-2">
              {i > 0 && <span className="text-muted-foreground">|</span>}
              <Button variant="ghost" aria-label={l === "en" ? "English" : "Italiano"} aria-pressed={lang === l} onClick={() => setLang(l)} className={`h-11 min-w-8 rounded-none px-1 text-[11px] uppercase tracking-normal hover:bg-transparent ${lang === l ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}>{l}</Button>
            </span>
          ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-14 sm:px-8 sm:py-24 lg:px-16">
        <Button asChild variant="ghost" className="gap-2 rounded-none px-0 text-[11px] uppercase text-muted-foreground hover:bg-transparent hover:text-primary">
          <Link to="/download"><ArrowLeft aria-hidden="true" />{t.back}</Link>
        </Button>
        <div className="mx-auto mt-14 max-w-xl text-center">
          <p translate="no" className="text-[11px] uppercase text-primary">01 · FREE FOR YOU</p>
          <h1 translate="no" className="mt-6 font-display text-5xl sm:text-6xl">Top Monitor</h1>
          <p className="mt-5 text-[11px] uppercase text-muted-foreground">Windows 10/11 · macOS (Apple Silicon / Intel) · Linux</p>
          <p className="mt-8 text-balance text-[15px] leading-relaxed text-muted-foreground">{t.desc}</p>
          <Button asChild variant="outline" className="mt-10 min-h-11 max-w-full gap-2 rounded-none border-primary px-6 text-[11px] uppercase text-primary hover:bg-primary hover:text-primary-foreground">
            <a href="https://top-monitor.lovable.app" target="_blank" rel="noopener">{t.open}<ArrowUpRight aria-hidden="true" /></a>
          </Button>
          <Button asChild variant="outline" className="mt-3 min-h-11 max-w-full gap-2 rounded-none border-primary px-6 text-[11px] uppercase text-primary hover:bg-primary hover:text-primary-foreground">
            <a href="https://github.com/LuckyDevAI/top-monitor/releases/latest" target="_blank" rel="noopener noreferrer"><Download aria-hidden="true" />{t.download}</a>
          </Button>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.choose}</p>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{t.availability}</p>
        </div>
        <section className="mt-12 w-full" aria-label={t.preview}>
          <h2 className="mb-4 text-center text-sm uppercase tracking-wide">{t.preview}</h2>
          <iframe
            src="https://top-monitor.lovable.app"
            title="TOP MONITOR"
            loading="lazy"
            allow="fullscreen; geolocation"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-[760px] w-full border border-border bg-background sm:h-[850px]"
          />
        </section>
      </main>
      <footer className="border-t border-border px-4 py-8 text-center text-[11px] uppercase text-muted-foreground">
        <Link to="/" className="inline-block py-3 hover:text-primary hover:underline">© 2026–2027 apprentice.technology — {t.rights}</Link>
      </footer>
    </div>
  );
}
