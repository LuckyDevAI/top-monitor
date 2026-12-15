import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { ArrowLeft, BookOpen, MessageSquarePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Language } from "@/lib/top-monitor-types";
import { Button } from "@/components/ui/button";
import { SupportBrandMark } from "@/components/support/SupportBrandMark";
import { AccountSelfServiceBar, PasswordRecoveryForm } from "@/components/support/SupportAuthGate";
import { SupportCtx, type SupportThreadSummary } from "@/components/support/support-context";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "Guida rapida & Assistenza AI — TOP MONITOR" },
      {
        name: "description",
        content:
          "Guida rapida al primo avvio di TOP MONITOR, FAQ, chatbot AI con conversazioni salvate su Cloud e modulo di richiesta assistenza protetto.",
      },
      { property: "og:title", content: "Guida rapida & Assistenza AI — TOP MONITOR" },
      {
        property: "og:description",
        content:
          "Assistenza AI, guida iniziale, FAQ bilingui e modulo contatti protetto per TOP MONITOR.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupportLayout,
});

function SupportLayout() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [lang, setLang] = useState<Language>("it");
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [consentOk, setConsentOk] = useState(false);
  const [threads, setThreads] = useState<SupportThreadSummary[]>([]);
  const [creating, setCreating] = useState(false);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  const refreshThreads = useCallback(async () => {
    const { data: sess } = await supabase.auth.getSession();
    if (!sess.session) {
      setThreads([]);
      return;
    }
    const { data, error } = await supabase
      .from("support_threads")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false });
    if (!error && data) setThreads(data);
  }, []);

  useEffect(() => {
    let active = true;
    const syncAuth = async (nextSession: Session | null) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        setConsentOk(false);
        setThreads([]);
        setAuthLoading(false);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("terms_accepted, no_refund_policy_accepted")
        .eq("id", nextSession.user.id)
        .maybeSingle();
      if (!active) return;
      const accepted = Boolean(profile?.terms_accepted && profile?.no_refund_policy_accepted);
      setConsentOk(accepted);
      if (accepted) {
        await refreshThreads();
      }
      setAuthLoading(false);
    };

    void supabase.auth.getSession().then(({ data }) => syncAuth(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_ev, nextSession) => {
      if (_ev === "PASSWORD_RECOVERY") setPasswordRecovery(true);
      void syncAuth(nextSession);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [refreshThreads]);

  const createThread = useCallback(async () => {
    if (!session || !consentOk || creating) return;
    setCreating(true);
    const title = lang === "it" ? "Nuova conversazione" : "New conversation";
    const { data, error } = await supabase
      .from("support_threads")
      .insert({ user_id: session.user.id, title })
      .select("id, title, updated_at")
      .single();
    setCreating(false);
    if (error || !data) {
      toast.error(error?.message ?? "Impossibile creare la conversazione.");
      return;
    }
    setThreads((prev) => [data, ...prev]);
    await navigate({ to: "/support/$threadId", params: { threadId: data.id } });
  }, [consentOk, creating, lang, navigate, session]);

  const deleteThread = async (id: string) => {
    const { error } = await supabase.from("support_threads").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setThreads((prev) => prev.filter((t) => t.id !== id));
    if (pathname === `/support/${id}`) {
      await navigate({ to: "/support" });
    }
  };

  const isIt = lang === "it";

  return (
    <SupportCtx.Provider
      value={{ lang, setLang, session, authLoading, consentOk, setConsentOk, threads, refreshThreads, createThread }}
    >
      <div className="min-h-screen bg-background text-foreground">
        <header className="sticky top-0 z-20 border-b border-border bg-card/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <ArrowLeft className="size-3.5" />
                <span>TOP MONITOR</span>
              </Link>
              <div className="flex items-center gap-2">
                <SupportBrandMark className="size-5 text-primary" />
                <h1 className="font-display text-sm font-semibold tracking-wide">
                  {isIt ? "Guida & Assistenza AI" : "Guide & AI Support"}
                </h1>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button type="button" size="sm" variant={lang === "it" ? "default" : "secondary"}
                className="h-7 px-2 text-xs" onClick={() => setLang("it")}>IT</Button>
              <Button type="button" size="sm" variant={lang === "en" ? "default" : "secondary"}
                className="h-7 px-2 text-xs" onClick={() => setLang("en")}>EN</Button>
            </div>
          </div>
        </header>

        {passwordRecovery && <PasswordRecoveryForm onDone={() => setPasswordRecovery(false)} />}
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-4 p-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="space-y-3 rounded-xl border border-border bg-card/70 p-3 lg:self-start">
            <Link
              to="/support"
              className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                pathname === "/support"
                  ? "bg-primary/15 text-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <BookOpen className="size-3.5 text-primary" />
              <span>{isIt ? "Guida rapida, FAQ & Contatti" : "Quick start, FAQs & Contact"}</span>
            </Link>

            <div className="space-y-2 border-t border-border/80 pt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {isIt ? "Conversazioni AI" : "AI Conversations"}
                </span>
                {session && consentOk && (
                  <Button type="button" size="sm" variant="secondary" disabled={creating}
                    className="h-7 gap-1 px-2 text-[11px]" onClick={() => void createThread()}>
                    <MessageSquarePlus className="size-3.5" />
                    <span>{isIt ? "Nuova" : "New"}</span>
                  </Button>
                )}
              </div>

              {!session ? (
                <p className="text-[11px] text-muted-foreground">
                  {isIt
                    ? "Accedi per creare e conservare più conversazioni nel database Cloud."
                    : "Sign in to create and save multiple conversations in Cloud."}
                </p>
              ) : !consentOk ? (
                <p className="text-[11px] text-muted-foreground">
                  {isIt ? "Completa l'accettazione legale per sbloccare le chat." : "Accept the legal notice to unlock chats."}
                </p>
              ) : threads.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  {isIt ? "Nessuna conversazione salvata. Avviane una nuova." : "No saved conversations yet. Start a new one."}
                </p>
              ) : (
                <ul className="space-y-1">
                  {threads.map((thread) => {
                    const active = pathname === `/support/${thread.id}`;
                    return (
                      <li key={thread.id} className="flex items-center gap-1">
                        <Link
                          to="/support/$threadId"
                          params={{ threadId: thread.id }}
                          className={`min-w-0 flex-1 truncate rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                            active
                              ? "bg-primary/15 font-medium text-foreground"
                              : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                          }`}
                        >
                          {thread.title}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void deleteThread(thread.id)}
                          aria-label={isIt ? `Elimina ${thread.title}` : `Delete ${thread.title}`}
                          className="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {session && (
              <div className="border-t border-border/80 pt-3">
                <AccountSelfServiceBar email={session.user.email} lang={lang} />
              </div>
            )}
          </aside>

          <main className="min-w-0">
            <Outlet />
          </main>
        </div>
      </div>
    </SupportCtx.Provider>
  );
}