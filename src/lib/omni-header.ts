// Modello indipendente dal backend: adattare alle regole del progetto.
export const LANGUAGES = [
  ["en", "English", "🇬🇧"], ["zh", "中文", "🇨🇳"], ["hi", "हिन्दी", "🇮🇳"],
  ["es", "Español", "🇪🇸"], ["ar", "العربية", "🇸🇦"], ["fr", "Français", "🇫🇷"],
  ["bn", "বাংলা", "🇧🇩"], ["pt", "Português", "🇵🇹"], ["id", "Bahasa Indonesia", "🇮🇩"],
  ["ur", "اردو", "🇵🇰"], ["ru", "Русский", "🇷🇺"], ["de", "Deutsch", "🇩🇪"],
  ["ja", "日本語", "🇯🇵"], ["mr", "मराठी", "🇮🇳"], ["vi", "Tiếng Việt", "🇻🇳"],
  ["te", "తెలుగు", "🇮🇳"], ["sw", "Kiswahili", "🇰🇪"], ["tr", "Türkçe", "🇹🇷"],
  ["pa", "ਪੰਜਾਬੀ", "🇮🇳"], ["fil", "Filipino", "🇵🇭"], ["ta", "தமிழ்", "🇮🇳"],
  ["fa", "فارسی", "🇮🇷"], ["ko", "한국어", "🇰🇷"], ["th", "ไทย", "🇹🇭"],
  ["it", "Italiano", "🇮🇹"], ["pl", "Polski", "🇵🇱"], ["uk", "Українська", "🇺🇦"],
  ["nl", "Nederlands", "🇳🇱"], ["ms", "Bahasa Melayu", "🇲🇾"], ["he", "עברית", "🇮🇱"],
  ["gu", "ગુજરાતી", "🇮🇳"], ["kn", "ಕನ್ನಡ", "🇮🇳"], ["ml", "മലയാളം", "🇮🇳"],
  ["ne", "नेपाली", "🇳🇵"], ["si", "සිංහල", "🇱🇰"], ["my", "မြန်မာ", "🇲🇲"],
  ["am", "አማርኛ", "🇪🇹"], ["ha", "Hausa", "🇳🇬"], ["yo", "Yorùbá", "🇳🇬"],
  ["ig", "Igbo", "🇳🇬"], ["zu", "isiZulu", "🇿🇦"], ["xh", "isiXhosa", "🇿🇦"],
  ["so", "Soomaali", "🇸🇴"], ["ro", "Română", "🇷🇴"], ["hu", "Magyar", "🇭🇺"],
  ["cs", "Čeština", "🇨🇿"], ["el", "Ελληνικά", "🇬🇷"], ["sv", "Svenska", "🇸🇪"],
  ["da", "Dansk", "🇩🇰"], ["fi", "Suomi", "🇫🇮"],
] as const;
export type Lang = typeof LANGUAGES[number][0];
export function orderedLanguages(systemLanguage: string) {
  const systemCode = systemLanguage.toLowerCase().split(/[-_]/)[0];
  const systemEntry = LANGUAGES.find(([code]) => code === systemCode);
  return systemEntry ? [systemEntry, ...LANGUAGES.filter(([code]) => code !== systemCode)] : [...LANGUAGES];
}
export const directionFor = (lang: Lang) => ["ar", "ur", "fa", "he"].includes(lang) ? "rtl" : "ltr";
export const OMNI_THEMES = [
  ["light", "Chiaro"], ["dark", "Scuro"], ["mobile", "Mobile"],
  ["scuderia", "Scuderia"], ["royal-gold", "Royal Gold"], ["rainbow", "Rainbow"],
  ["platis-gialos", "Platis Gialos"], ["maddalena-beach", "Maddalena Beach"],
  ["green-earth", "Green Earth"], ["emerald", "Emerald"], ["coffee-break", "Coffee Break"],
  ["blue-topaz", "Blue Topaz"], ["black-white", "Black & White"],
] as const;

export type OmniTheme = typeof OMNI_THEMES[number][0];
export const themeAccents: Record<OmniTheme, string> = {
 light: "oklch(0.5 0.15 240)", dark: "oklch(0.76 0.145 220)", mobile: "oklch(0.9 0.15 145)",
 scuderia: "oklch(0.7 0.22 25)", "royal-gold": "oklch(0.85 0.15 85)", rainbow: "oklch(0.78 0.17 310)",
 "platis-gialos": "oklch(0.8 0.13 210)", "maddalena-beach": "oklch(0.82 0.13 185)",
 "green-earth": "oklch(0.76 0.16 135)", emerald: "oklch(0.78 0.17 160)",
 "coffee-break": "oklch(0.78 0.1 65)", "blue-topaz": "oklch(0.78 0.15 240)", "black-white": "oklch(0.98 0 0)"
};
export function resolveLocale(saved: string | undefined, system: string): Lang {
 const code = saved ?? system.toLowerCase().split(/[-_]/)[0];
 return LANGUAGES.find(([id]) => id === code)?.[0] ?? "en";
}
export function contentLanguage(locale: string): "it" | "en" { return locale === "it" ? "it" : "en"; }
