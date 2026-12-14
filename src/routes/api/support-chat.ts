import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { buildSupportSystemPrompt } from "@/lib/support-knowledge";
import { buildSupportModelInput } from "@/lib/support-message-security";

const chatRequestSchema = z.object({
  threadId: z.string().uuid(),
  message: z.string().trim().min(1).max(2000),
  language: z.enum(["it", "en"]).default("it"),
});

function createAuthedClient(supabaseUrl: string, publishableKey: string, token: string) {
  return createClient<Database>(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(
          typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
        );
        if (init?.headers) {
          new Headers(init.headers).forEach((value, key) => headers.set(key, value));
        }
        headers.set("apikey", publishableKey);
        headers.set("Authorization", `Bearer ${token}`);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function sseFrame(payload: Record<string, unknown>): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`);
}

export const Route = createFileRoute("/api/support-chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const supabaseUrl = process.env["SUPABASE_URL"];
        const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (!supabaseUrl || !publishableKey) {
          return Response.json({ error: "Backend not configured" }, { status: 500 });
        }

        const authHeader = request.headers.get("authorization");
        const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : "";
        if (!token || token.split(".").length !== 3) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        const supabase = createAuthedClient(supabaseUrl, publishableKey, token);
        const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
        const userId = claimsData?.claims?.sub;
        if (claimsError || !userId) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }

        let parsed: z.infer<typeof chatRequestSchema>;
        try {
          parsed = chatRequestSchema.parse(await request.json());
        } catch {
          return Response.json({ error: "Richiesta non valida" }, { status: 400 });
        }

        const { data: thread, error: threadErr } = await supabase
          .from("support_threads")
          .select("id, title")
          .eq("id", parsed.threadId)
          .eq("user_id", userId)
          .single();

        if (threadErr || !thread) {
          return Response.json({ error: "Conversazione non trovata" }, { status: 404 });
        }

        const { error: userInsertErr } = await supabase.from("support_messages").insert({
          thread_id: parsed.threadId,
          user_id: userId,
          role: "user",
          server_generated: false,
          content: parsed.message,
          parts: [{ type: "text", text: parsed.message }],
        });
        if (userInsertErr) {
          return Response.json({ error: "Errore nel salvataggio del messaggio" }, { status: 500 });
        }

        const { data: historyRows, error: historyErr } = await supabase
          .from("support_messages")
          .select("role, content, server_generated")
          .eq("thread_id", parsed.threadId)
          .order("created_at", { ascending: true });

        if (historyErr || !historyRows) {
          return Response.json({ error: "Errore nel caricamento della cronologia" }, { status: 500 });
        }

        const input = buildSupportModelInput(historyRows);

        const isDefaultTitle =
          thread.title === "Nuova conversazione" || thread.title === "New conversation";
        const nextTitle = isDefaultTitle
          ? parsed.message.slice(0, 48).trim() || thread.title
          : thread.title;

        const stream = new ReadableStream<Uint8Array>({
          async start(controller) {
            let fullText = "";
            try {
              const aiStream = await streamResponse({
                model: "openai/gpt-6.1-sol",
                instructions: buildSupportSystemPrompt(parsed.language),
                input,
              });

              for await (const event of aiStream) {
                if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
                  fullText += event.delta;
                  controller.enqueue(sseFrame({ type: "delta", text: event.delta }));
                }
              }

              const finalText =
                fullText.trim() ||
                (parsed.language === "it"
                  ? "Non ho ricevuto una risposta dal modello. Puoi riprovare o usare il modulo di contatto protetto."
                  : "No response received. Please try again or use the protected contact form.");

              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { data: savedAssistant, error: saveErr } = await supabaseAdmin
                .from("support_messages")
                .insert({
                  thread_id: parsed.threadId,
                  user_id: userId,
                  role: "assistant",
                  server_generated: true,
                  content: finalText,
                  parts: [{ type: "text", text: finalText }],
                })
                .select("id")
                .single();

              if (saveErr) {
                console.error("[support_messages] assistant save error:", saveErr.message);
              }

              await supabase
                .from("support_threads")
                .update({ title: nextTitle, updated_at: new Date().toISOString() })
                .eq("id", parsed.threadId)
                .eq("user_id", userId);

              controller.enqueue(
                sseFrame({
                  type: "done",
                  messageId: savedAssistant?.id ?? null,
                  title: nextTitle,
                }),
              );
            } catch (err) {
              if (err instanceof GatewayError) {
                console.error("[support-chat] GatewayError:", err.code, err.ids, err.message);
                const safeMsg =
                  err.code === "payment_required"
                    ? "Crediti AI temporaneamente esauriti. Puoi comunque inviare un ticket dal modulo contatti."
                    : err.code === "rate_limited"
                      ? "Troppe richieste in questo momento. Riprova tra qualche secondo."
                      : "Assistente AI temporaneamente non disponibile. Riprova o usa il modulo di contatto protetto.";
                controller.enqueue(sseFrame({ type: "error", message: safeMsg }));
              } else {
                console.error("[support-chat] Unexpected error:", err);
                controller.enqueue(
                  sseFrame({
                    type: "error",
                    message: "Errore imprevisto durante la risposta. Riprova tra poco.",
                  }),
                );
              }
            } finally {
              controller.close();
            }
          },
        });

        return new Response(stream, {
          status: 200,
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform",
            Connection: "keep-alive",
          },
        });
      },
    },
  },
});