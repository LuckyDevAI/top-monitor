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
export type Dictionaries = Partial<Record<Lang, Record<string, string>>>;
export function translate(dicts: Dictionaries, lang: Lang, key: string) {
  return dicts[lang]?.[key] ?? dicts.en?.[key] ?? dicts.it?.[key] ?? key;
}
export function missingKeys(dicts: Dictionaries, lang: Lang, keys: string[]) {
  return keys.filter(key => !dicts[lang]?.[key]?.trim());
}
export type Role = "admin" | "manager" | "user";
export const canManageRoles = (roles: Role[]) => roles.includes("admin");
export const canUseDashboard = (roles: Role[]) => roles.includes("admin") || roles.includes("manager");
export const canRevokeAdmin = (isAdmin: boolean, adminCount: number) => !isAdmin || adminCount > 1;
// I controlli sopra decidono soltanto la UI; il server deve autorizzare nuovamente.
export function canEnter(terms: boolean, noRefund: boolean, acceptedVersion: string | null, currentVersion: string) {
  return terms && noRefund && acceptedVersion === currentVersion;
}
export function canSubmitAccountDeletion(method: "password" | "provider", confirmation: string) {
  return method === "password" ? confirmation.length > 0 : confirmation === "ELIMINA";
}
export function trialDaysLeft(end: string | null, now: number = Date.now()) {
  return end ? Math.max(0, Math.ceil((Date.parse(end) - now) / 86400000)) || 0 : 0;
}
export async function platformBiometricsAvailable() {
  try { return typeof PublicKeyCredential !== "undefined" && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }
  catch { return false; }
}
