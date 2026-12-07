import { useEffect, useState } from "react";
import { Check, Globe, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PRESET_ZONES, rememberCity, searchTimeZoneCities } from "@/lib/time-zone-cities";
import { getStrings } from "@/lib/i18n";
import type { Language, TimeZoneEntry } from "@/lib/top-monitor-types";

export function TimeZoneCityPicker({ lang, timeZones, recentCities, onSelect }: {
  lang: Language;
  timeZones: TimeZoneEntry[];
  recentCities: TimeZoneEntry[];
  onSelect: (timeZones: TimeZoneEntry[], recentCities: TimeZoneEntry[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TimeZoneEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const t = getStrings(lang);
  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]); setLoading(false); setFailed(false);
      return;
    }
    const controller = new AbortController();
    setResults([]); setLoading(true); setFailed(false);
    const timer = setTimeout(() => {
      void searchTimeZoneCities(query, lang, controller.signal)
        .then((cities) => { if (!controller.signal.aborted) setResults(cities); })
        .catch(() => { if (!controller.signal.aborted) setFailed(true); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, lang, open]);

  const choose = (city: TimeZoneEntry) => {
    const exists = timeZones.some((item) => item.id === city.id);
    onSelect(exists ? timeZones : [...timeZones, city].slice(-2), rememberCity(recentCities, city));
    setOpen(false); setQuery("");
  };
  const renderCity = (city: TimeZoneEntry) => {
    const selected = timeZones.some((item) => item.id === city.id);
    return <Button key={city.id} variant="ghost" onClick={() => choose(city)}
      className="h-auto min-h-8 w-full justify-between gap-2 px-2 py-1.5 text-left text-xs" aria-label={`${lang === "it" ? "Scegli" : "Choose"} ${city.label}`}>
      <span className="min-w-0 whitespace-normal break-words">{city.label}</span>
      {selected ? <Check className="size-3 text-primary" /> : <Plus className="size-3 text-muted-foreground" />}
    </Button>;
  };
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild><Button variant="ghost" size="icon" className="size-4 text-muted-foreground [&_svg]:size-3" title={t.addTimezone} aria-label={t.addTimezone}><Globe /></Button></PopoverTrigger>
    <PopoverContent className="w-72 max-w-[calc(100vw-24px)] space-y-2 p-2" align="end">
      <p className="text-xs font-medium">{t.addTimezone}</p>
      <Input value={query} onChange={(e) => setQuery(e.target.value)} aria-label={lang === "it" ? "Cerca città" : "Search cities"} placeholder={lang === "it" ? "Cerca città…" : "Search cities…"} className="h-8 text-xs" />
      <div className="max-h-64 overflow-y-auto" aria-live="polite">
        {query.trim().length >= 2 ? <>
          {loading && <p className="p-2 text-xs text-muted-foreground">{lang === "it" ? "Ricerca…" : "Searching…"}</p>}
          {failed && <p className="p-2 text-xs text-status-warn">{lang === "it" ? "Ricerca non disponibile. Riprova." : "Search unavailable. Try again."}</p>}
          {!loading && !failed && results.length === 0 && <p className="p-2 text-xs text-muted-foreground">{lang === "it" ? "Nessuna città trovata" : "No cities found"}</p>}
          {results.map(renderCity)}
        </> : <>
          {recentCities.length > 0 && <><p className="px-2 py-1 text-[10px] text-muted-foreground">{lang === "it" ? "Città recenti" : "Recent cities"}</p>{recentCities.slice(0, 8).map(renderCity)}<div className="my-1 border-t" /></>}
          {PRESET_ZONES.filter((city) => !timeZones.some((item) => item.id === city.id)).map(renderCity)}
        </>}
      </div>
    </PopoverContent>
  </Popover>;
}