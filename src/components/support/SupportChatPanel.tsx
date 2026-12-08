import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatStatus } from "ai";
import { AlertCircle, LifeBuoy } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Language } from "@/lib/top-monitor-types";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { SupportBrandMark } from "./SupportBrandMark";

export interface StoredChatMessage {
  id: string;
  role: "user" | "assistant";
  parts: Array<{ type: "text"; text: string }>;
}

const QUICK_PROMPTS: Record<Language, string[]> = {
  it: [
    "Spiegami i tre sensori STATO: DISCHI, I/O e TEMPERATURA, le soglie e cosa fare con giallo o rosso.",
    "Posso chiudere i sensori dettagliati? Cosa si aggiorna ogni 60 secondi?",
    "Come aggiungo o cambio il calendario con +Calendario?",
    "Come funzionano gli ultimi 10 layout e l'orientamento orizzontale?",
    "Come personalizzo CPU, GPU e RAM mostrati nella versione web?",
    "Cosa succede se elimino l'account? È previsto un rimborso?",
  ],
  en: [
    "Explain the three STATUS sensors: DISKS, I/O and TEMPERATURE, thresholds and what to do for yellow or red.",
    "Can I collapse detailed sensors? What updates every 60 seconds?",
    "How do I add or change a calendar with +Calendar?",
    "How do the last 10 layouts and horizontal mode work?",
    "How do I customize CPU, GPU, and RAM in the web preview?",
    "What happens if I delete my account? Is a refund available?",
  ],
};

export function SupportChatPanel({
  threadId,
  lang,
  initialMessages,
  onThreadUpdated,
}: {
  threadId: string;
  lang: Language;
  initialMessages: StoredChatMessage[];
  onThreadUpdated: () => void;
}) {
  const isIt = lang === "it";
  const [messages, setMessages] = useState<StoredChatMessage[]>(initialMessages);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setMessages(initialMessages);
    setStatus("ready");
    setErrorMsg(null);
    const timer = window.setTimeout(() => textareaRef.current?.focus(), 60);
    return () => window.clearTimeout(timer);
  }, [threadId, initialMessages]);

  const focusInput = useCallback(() => {
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  }, []);

  const sendText = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (!trimmed || status === "submitted" || status === "streaming") return;

      setErrorMsg(null);
      const { data: sessionData } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) {
        setErrorMsg(isIt ? "Sessione scaduta: accedi di nuovo per inviare messaggi." : "Session expired: please sign in again.");
        return;
      }

      const userMsg: StoredChatMessage = {
        id: `local-user-${Date.now()}`,
        role: "user",
        parts: [{ type: "text", text: trimmed }],
      };
      const assistantTempId = `local-assistant-${Date.now()}`;
      setMessages((prev) => [...prev, userMsg]);
      setStatus("submitted");
      focusInput();

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch("/api/support-chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ threadId, message: trimmed, language: lang }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const errBody = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(errBody.error || (isIt ? "Errore del server chat." : "Chat server error."));
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let assistantText = "";
        let addedAssistant = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() ?? "";

          for (const frame of frames) {
            const line = frame.trim();
            if (!line.startsWith("data:")) continue;
            const payload = JSON.parse(line.slice(5).trim()) as {
              type: "delta" | "done" | "error";
              text?: string;
              message?: string;
            };

            if (payload.type === "delta" && payload.text) {
              assistantText += payload.text;
              setStatus("streaming");
              if (!addedAssistant) {
                addedAssistant = true;
                setMessages((prev) => [
                  ...prev,
                  { id: assistantTempId, role: "assistant", parts: [{ type: "text", text: assistantText }] },
                ]);
              } else {
                setMessages((prev) =>
                  prev.map((m) =>
                    m.id === assistantTempId ? { ...m, parts: [{ type: "text", text: assistantText }] } : m,
                  ),
                );
              }
            } else if (payload.type === "error") {
              setErrorMsg(payload.message ?? (isIt ? "Errore durante la risposta." : "Error generating reply."));
            } else if (payload.type === "done") {
              onThreadUpdated();
            }
          }
        }
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setErrorMsg(err instanceof Error ? err.message : isIt ? "Errore di connessione." : "Connection error.");
        }
      } finally {
        abortRef.current = null;
        setStatus("ready");
        focusInput();
      }
    },
    [focusInput, isIt, lang, onThreadUpdated, status, threadId],
  );

  const handleStop = () => {
    abortRef.current?.abort();
  };

  return (
    <div className="flex h-full min-h-[420px] flex-col rounded-xl border border-border bg-card/70">
      <div className="flex items-center justify-between gap-2 border-b border-border/80 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <SupportBrandMark className="size-6 text-primary" />
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              {isIt ? "Assistente TOP MONITOR" : "TOP MONITOR Assistant"}
            </h2>
            <p className="text-[11px] text-muted-foreground">
              {isIt ? "Sensori STATO, guida all’uso, FAQ e assistenza" : "STATUS sensors, usage guide, FAQs & support"}
            </p>
          </div>
        </div>
        <Link
          to="/support"
          className="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <LifeBuoy className="size-3.5" />
          <span>{isIt ? "Modulo contatti" : "Contact form"}</span>
        </Link>
      </div>

      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="gap-5 p-4">
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<SupportBrandMark className="size-10 text-primary" />}
              title={isIt ? "Come posso aiutarti con TOP MONITOR?" : "How can I help with TOP MONITOR?"}
              description={
                isIt
                  ? "Ti spiego DISCHI, I/O e TEMPERATURA: colori, soglie e cosa controllare. Puoi chiedermi anche calendario, layout e aggiornamenti."
                  : "I can explain DISKS, I/O and TEMPERATURE: colours, thresholds and what to check, plus calendar, layouts and updates."
              }
            >
              <SupportBrandMark className="size-10 text-primary" />
              <div className="space-y-1">
                <h3 className="text-sm font-medium text-foreground">
                  {isIt ? "Come posso aiutarti con TOP MONITOR?" : "How can I help with TOP MONITOR?"}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {isIt
                    ? "Partiamo dai tre segnali di STATO: scegli una domanda o descrivi il colore e il valore che vedi."
                    : "Start with the three STATUS signals: choose a question or describe the colour and value you see."}
                </p>
              </div>
              <div className="mt-2 flex flex-wrap justify-center gap-1.5">
                {QUICK_PROMPTS[lang].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendText(prompt)}
                    className="rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-left text-xs text-foreground transition-colors hover:bg-secondary"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </ConversationEmptyState>
          ) : (
            <>
              {messages.map((msg) => (
                <Message key={msg.id} from={msg.role}>
                  <MessageContent
                    className={
                      msg.role === "user"
                        ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground"
                        : "bg-transparent px-0 py-0 text-foreground"
                    }
                  >
                    {msg.parts.map((part, idx) =>
                      part.type === "text" ? (
                        msg.role === "assistant" ? (
                          <MessageResponse key={idx}>{part.text}</MessageResponse>
                        ) : (
                          <p key={idx} className="whitespace-pre-wrap">
                            {part.text}
                          </p>
                        )
                      ) : null,
                    )}
                  </MessageContent>
                </Message>
              ))}
              {status === "submitted" && (
                <Message from="assistant">
                  <MessageContent className="bg-transparent px-0 py-0">
                    <Shimmer className="text-sm">
                      {isIt ? "Sto elaborando la risposta..." : "Thinking..."}
                    </Shimmer>
                  </MessageContent>
                </Message>
              )}
            </>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {errorMsg && (
        <div className="mx-4 mb-2 flex items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="border-t border-border/80 p-3">
        <PromptInput onSubmit={({ text }) => sendText(text)}>
          <PromptInputTextarea
            ref={textareaRef}
            placeholder={
              isIt ? "Scrivi una domanda su TOP MONITOR..." : "Ask a question about TOP MONITOR..."
            }
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} onStop={handleStop} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}