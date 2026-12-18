import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { AccountSelfServiceBar } from "@/components/support/SupportAuthGate";
import { orderedLanguages, OMNI_THEMES, type Lang, type OmniTheme } from "@/lib/omni-header";
import type { WidgetSettings } from "@/lib/top-monitor-types";
import { OmniLanguagePicker } from "./OmniLanguagePicker";

export function OmniMenuSections({ settings, onUpdate, isElectron }: {
 settings: WidgetSettings; onUpdate: (patch: Partial<WidgetSettings>) => Promise<void>; isElectron: boolean;
}) {
 const [user, setUser] = useState<User | null>(null);
 const [system, setSystem] = useState("it");
 useEffect(() => {
  setSystem(navigator.language);
  if (isElectron) return;
  void supabase.auth.getUser().then(({ data }) => setUser(data.user));
  const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
  return () => data.subscription.unsubscribe();
 }, [isElectron]);
 const it = settings.language === "it";
 return <>
  <section className="omni-section" aria-labelledby="omni-profile-heading">
   <h2 id="omni-profile-heading" className="omni-section-heading">{it ? "1. Profilo & Account" : "1. Profile & Account"}</h2>
   <div className="space-y-3 pt-2">
    {user ? <><div className="flex items-center gap-2"><span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-secondary font-semibold" aria-hidden="true">{typeof user.user_metadata["avatar_url"] === "string" && user.user_metadata["avatar_url"].startsWith("https://") ? <img src={user.user_metadata["avatar_url"]} width={36} height={36} alt="" className="size-9 object-cover" /> : (user.user_metadata["full_name"] as string | undefined)?.slice(0, 1) ?? user.email?.slice(0, 1)}</span><span className="min-w-0 break-all">{user.user_metadata["full_name"] as string | undefined}</span></div>
     <AccountSelfServiceBar email={user.email} lang={settings.language} />
    </> : <><p className="text-muted-foreground">{it ? "Il monitor è gratuito e utilizzabile senza account. Accedi al Centro Assistenza per gestire il tuo profilo e le conversazioni private." : "The monitor is free and needs no account. Sign in at the Support Center to manage your profile and private conversations."}</p><Link to="/support" className="omni-action">{it ? "Accedi / Gestisci account" : "Sign in / Manage account"}</Link></>}
   </div>
  </section>
  <section className="omni-section" aria-labelledby="omni-languages-heading">
   <h2 id="omni-languages-heading" className="omni-section-heading">{it ? "2. Lingue" : "2. Languages"}</h2>
   <div className="block space-y-2 pt-2"><span>{it ? "Lingua (sistema in cima)" : "Language (system first)"}</span>
    <OmniLanguagePicker label={it ? "Lingua OMNI" : "OMNI language"} systemLabel={it ? "Sistema" : "System"} systemLanguage={system} languages={orderedLanguages(system)} value={settings.omniLocale ?? settings.language} onChange={(value) => {
     const locale = value as Lang;
     void onUpdate({ omniLocale: locale, language: locale === "it" ? "it" : "en" });
    }} />
   </div>
   <p className="mt-2 text-muted-foreground">{it ? "50 lingue selezionabili per date e formato. Testi completi in italiano e inglese; le altre usano per ora l’inglese." : "50 selectable locales for dates and formatting. Complete text in Italian and English; other languages currently use English."}</p>
  </section>
  <section className="omni-section" aria-labelledby="omni-themes-heading">
   <h2 id="omni-themes-heading" className="omni-section-heading">{it ? "3. Temi" : "3. Themes"}</h2>
   <div className="grid grid-cols-2 gap-1 pt-2">{OMNI_THEMES.map(([id, name]) => <button key={id} type="button" aria-pressed={(settings.omniTheme ?? "dark") === id} data-theme-preview={id} className="omni-action omni-theme-option" onClick={() => void onUpdate({ omniTheme: id as OmniTheme })}><span className="omni-theme-swatch" aria-hidden="true" /><span className="min-w-0">{name}</span><span className="omni-theme-check" aria-hidden="true">{(settings.omniTheme ?? "dark") === id ? "✓" : ""}</span></button>)}</div>
  </section>
 </>;
}
