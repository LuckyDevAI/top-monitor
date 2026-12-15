import { useState, type ReactNode } from "react";
import { OmniLanguagePicker } from "./OmniLanguagePicker";
import { LANGUAGES, OMNI_THEMES, directionFor, orderedLanguages, type Lang, type Role, canUseDashboard } from "./omni-core";
// Componenti di riferimento, non installati nell'app. Tradurre tutte le etichette
// tramite t(); t viene fornita dal dizionario del progetto.
type T = (key: string) => string;
export function OmniLanguageSelect({ lang, setLang, systemLanguage = "it", t }: {lang: Lang; setLang: (l: Lang) => void; systemLanguage?: string; t: T}) {
  return <div><p>{t("language")}</p><OmniLanguagePicker value={lang} languages={orderedLanguages(systemLanguage)} systemLanguage={systemLanguage} label={t("language")} systemLabel={t("language.system")} onChange={value => {
    const next = value as Lang;
    document.documentElement.lang = next; document.documentElement.dir = directionFor(next); setLang(next);
  }} /></div>;
}
export function OmniHeader({ logo, appName, profile, lang, setLang, systemLanguage, theme, setTheme, tutorial, support, version, startup, windowControls, t }: {
  logo: ReactNode; appName: string; profile: ReactNode; lang: Lang; setLang: (lang: Lang) => void;
  systemLanguage: string; theme: string; setTheme: (theme: string) => void; tutorial: () => void;
  support: ReactNode; version: string; startup?: ReactNode; t: T;
  windowControls?: { minimize?: () => void; toggleMaximize?: () => void; close?: () => void };
}) {
  return <header>
    <a href="/" aria-label={t("header.home")}>{logo}</a><strong>{appName}</strong>
    <details><summary aria-label={t("header.settings")}>⚙️</summary><div role="menu">
      <section aria-label={t("profile.title")}>{profile}</section>
      <section aria-label={t("language")}><OmniLanguageSelect lang={lang} setLang={setLang} systemLanguage={systemLanguage} t={t} /></section>
      <section aria-label={t("theme.title")}>{OMNI_THEMES.map(([id, label]) => <button key={id} aria-pressed={theme === id} onClick={() => setTheme(id)}>{label}</button>)}</section>
      {startup}<button onClick={tutorial}>{t("tour.reopen")}</button>{support}
      <p>{t("version")}: {version}</p><a href="https://apprentice.technology">Apprentice Technology</a>
    </div></details>
    {windowControls?.minimize && <button aria-label={t("window.minimize")} onClick={windowControls.minimize}>−</button>}
    {windowControls?.toggleMaximize && <button aria-label={t("window.maximize")} onClick={windowControls.toggleMaximize}>□</button>}
    {windowControls?.close && <button aria-label={t("window.close")} onClick={windowControls.close}>✕</button>}
  </header>;
}
export function OmniAccessActions({ apple, google, passkey, emailForm, t }: {
  apple?: ReactNode; google?: ReactNode; passkey?: () => Promise<void>; emailForm: ReactNode; t: T;
}) {
  // Apple e Google sono i pulsanti ufficiali forniti dal progetto, con chiamate già configurate.
  const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  return <section>{apple}{google}{emailForm}{passkey && <button disabled={busy} onClick={async () => {
    setBusy(true); setError(false); try { await passkey(); } catch { setError(true); } finally { setBusy(false); }
  }}>{t("auth.passkey")}</button>}{error && <p role="alert">{t("auth.error")}</p>}</section>;
}
export function OmniConsent({ save, legalLinks, children, t }: {
  save: () => Promise<void>; legalLinks: ReactNode; children: ReactNode; t: T;
}) {
  // Il chiamante rimonta questo gate solo quando versione o consenso richiedono accettazione.
  const [terms, setTerms] = useState(false); const [noRefund, setNoRefund] = useState(false);
  const [busy, setBusy] = useState(false); const [saved, setSaved] = useState(false); const [error, setError] = useState(false);
  if (saved) return <>{children}</>;
  return <section aria-labelledby="omni-consent-title"><h1 id="omni-consent-title">{t("consent.title")}</h1>{legalLinks}
    <label><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} />{t("consent.terms")}</label>
    <label><input type="checkbox" checked={noRefund} onChange={e => setNoRefund(e.target.checked)} />{t("consent.noRefund")}</label>
    <button disabled={!terms || !noRefund || busy} onClick={async () => {
      setBusy(true); setError(false); try { await save(); setSaved(true); } catch { setError(true); } finally { setBusy(false); }
    }}>{t("consent.accept")}</button>{error && <p role="alert">{t("consent.error")}</p>}
  </section>;
}
export function OmniTutorial({ steps, complete, t }: {
  steps: {title: string; body: string}[]; complete: () => Promise<void>; t: T;
}) {
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false); const [error, setError] = useState(false);
  if (!steps.length) return null;
  const finish = async () => { setBusy(true); setError(false); try { await complete(); } catch { setError(true); } finally { setBusy(false); } };
  return <section aria-labelledby="omni-tour-title"><p>{step + 1} / {steps.length}</p>
    <h1 id="omni-tour-title">{steps[step].title}</h1><p>{steps[step].body}</p>
    <button disabled={busy || step === 0} onClick={() => setStep(step - 1)}>{t("tour.back")}</button>
    <button disabled={busy} onClick={() => step < steps.length - 1 ? setStep(step + 1) : void finish()}>{t(step < steps.length - 1 ? "tour.next" : "tour.done")}</button>
    <button disabled={busy} onClick={() => void finish()}>{t("tour.skip")}</button>{error && <p role="alert">{t("tour.error")}</p>}
  </section>;
}
export const ADMIN_SECTIONS = ["overview", "users", "subscriptions", "support", "audit", "settings"] as const;
export function OmniAdminShell({ roles, active, navigate, children, t }: {
  roles: Role[]; active: string; navigate: (section: string) => void; children: ReactNode; t: T;
}) {
  if (!canUseDashboard(roles)) return <p>{t("admin.restricted")}</p>;
  return <main><h1>{t("admin.title")}</h1><nav aria-label={t("admin.sections")}>{ADMIN_SECTIONS
    .filter(section => section !== "audit" || roles.includes("admin"))
    .map(section => <button key={section} aria-current={active === section ? "page" : undefined} onClick={() => navigate(section)}>{t(`admin.${section}`)}</button>)}
  </nav>{children}</main>;
}
