import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";
import { supportTicketSchema, type SupportTicketInput } from "./support-knowledge";

function createOpaqueSafeFetch(apiKey: string, bearerToken?: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );
    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }
    if (bearerToken) {
      headers.set("Authorization", `Bearer ${bearerToken}`);
    } else if (apiKey.startsWith("sb_") && headers.get("Authorization") === `Bearer ${apiKey}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", apiKey);
    return fetch(input, { ...init, headers });
  };
}

export const submitSupportTicket = createServerFn({ method: "POST" })
  .inputValidator((input: SupportTicketInput) => supportTicketSchema.parse(input))
  .handler(async ({ data }) => {
    const supabaseUrl = process.env["SUPABASE_URL"];
    const publishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!supabaseUrl || !publishableKey) {
      throw new Error("Servizio assistenza non configurato sul server.");
    }

    const req = getRequest();
    const authHeader = req?.headers.get("authorization");
    const bearerToken =
      authHeader?.startsWith("Bearer ") && authHeader.slice(7).split(".").length === 3
        ? authHeader.slice(7)
        : undefined;

    const client = createClient<Database>(supabaseUrl, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: createOpaqueSafeFetch(publishableKey, bearerToken) },
    });

    let userId: string | null = null;
    if (bearerToken) {
      const { data: claimsData } = await client.auth.getClaims(bearerToken);
      if (claimsData?.claims?.sub) userId = claimsData.claims.sub;
    }

    const { error } = await client.from("support_tickets").insert({
      user_id: userId,
      sender_name: data.senderName,
      reply_contact: data.replyContact?.trim() || null,
      category: data.category,
      subject: data.subject,
      message: data.message,
      platform: data.platform,
    });

    if (error) {
      console.error("[support_tickets] insert failed:", error.message);
      throw new Error("Impossibile salvare la richiesta di assistenza. Riprova tra poco.");
    }

    return { ok: true as const };
  });