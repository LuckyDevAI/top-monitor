import { createContext, useContext } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Language } from "@/lib/top-monitor-types";

export interface SupportThreadSummary {
  id: string;
  title: string;
  updated_at: string;
}

export interface SupportContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  session: Session | null;
  authLoading: boolean;
  consentOk: boolean;
  setConsentOk: (ok: boolean) => void;
  threads: SupportThreadSummary[];
  refreshThreads: () => Promise<void>;
  createThread: () => Promise<void>;
}

export const SupportCtx = createContext<SupportContextValue | null>(null);

export function useSupportContext() {
  const ctx = useContext(SupportCtx);
  if (!ctx) throw new Error("useSupportContext must be used inside /support");
  return ctx;
}