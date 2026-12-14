import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useSupportContext } from "@/components/support/support-context";
import { SupportChatPanel, type StoredChatMessage } from "@/components/support/SupportChatPanel";
import { LegalConsentGate, SupportSignInCard } from "@/components/support/SupportAuthGate";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/support/$threadId")({
  head: () => ({
    meta: [
      { title: "Conversazione Assistenza AI — TOP MONITOR" },
      {
        name: "description",
        content: "Conversazione dedicata con l'assistente AI di TOP MONITOR salvata su Lovable Cloud.",
      },
      { property: "og:title", content: "Conversazione Assistenza AI — TOP MONITOR" },
      {
        property: "og:description",
        content: "Chat dedicata con cronologia persistente su Cloud per il supporto di TOP MONITOR.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupportThreadPage,
});

function parseParts(rawParts: unknown, fallbackContent: string): Array<{ type: "text"; text: string }> {
  if (Array.isArray(rawParts)) {
    const valid = rawParts
      .filter(
        (p): p is { type: "text"; text: string } =>
          Boolean(p) &&
          typeof p === "object" &&
          (p as { type?: unknown }).type === "text" &&
          typeof (p as { text?: unknown }).text === "string",
      );
    if (valid.length > 0) return valid;
  }
  return [{ type: "text", text: fallbackContent }];
}

function SupportThreadPage() {
  const { threadId } = Route.useParams();
  const { lang, session, authLoading, consentOk, setConsentOk, refreshThreads } = useSupportContext();
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [messages, setMessages] = useState<StoredChatMessage[]>([]);

  useEffect(() => {
    if (!session || !consentOk) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    setNotFound(false);

    const loadThread = async () => {
      const { data: thread, error: threadErr } = await supabase
        .from("support_threads")
        .select("id")
        .eq("id", threadId)
        .maybeSingle();

      if (!active) return;
      if (threadErr || !thread) {
        setNotFound(true);
        setMessages([]);
        setLoading(false);
        return;
      }

      const { data: rows } = await supabase
        .from("support_messages")
        .select("id, role, content, parts, server_generated")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });

      if (!active) return;
      setMessages(
        (rows ?? []).map((row) => ({
          id: row.id,
          role: row.role === "assistant" && row.server_generated ? "assistant" : "user",
          parts: parseParts(row.parts, row.content),
        })),
      );
      setLoading(false);
    };

    void loadThread();
    return () => {
      active = false;
    };
  }, [consentOk, session, threadId]);

  if (authLoading) {
    return <div className="rounded-xl border border-border bg-card/70 p-6 text-xs text-muted-foreground">Caricamento...</div>;
  }
  if (!session) {
    return <SupportSignInCard lang={lang} />;
  }
  if (!consentOk) {
    return (
      <LegalConsentGate
        userId={session.user.id}
        lang={lang}
        onAccepted={() => {
          setConsentOk(true);
          void refreshThreads();
        }}
      />
    );
  }
  if (loading) {
    return <div className="rounded-xl border border-border bg-card/70 p-6 text-xs text-muted-foreground">Caricamento conversazione...</div>;
  }
  if (notFound) {
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card/70 p-6 text-center">
        <p className="text-sm font-medium text-foreground">
          {lang === "it" ? "Conversazione non trovata." : "Conversation not found."}
        </p>
        <Button asChild size="sm" variant="secondary">
          <Link to="/support">{lang === "it" ? "Torna alla guida e assistenza" : "Back to guide & support"}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-7rem)] min-h-[460px]">
      <SupportChatPanel
        key={threadId}
        threadId={threadId}
        lang={lang}
        initialMessages={messages}
        onThreadUpdated={() => void refreshThreads()}
      />
    </div>
  );
}