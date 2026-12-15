import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accountDeletionSchema, passwordChangeSchema } from "./account-security";

export const deleteVerifiedAccount = createServerFn({ method: "POST" })
 .middleware([requireSupabaseAuth])
 .inputValidator((input: unknown) => accountDeletionSchema.parse(input))
 .handler(async ({ data, context }) => {
  const { data: current, error } = await context.supabase.auth.getUser();
  if (error || !current.user?.email || current.user.id !== context.userId) return { ok: false, message: "Accesso non valido. Accedi nuovamente." };
  // Password verification occurs on the auth server, never only in the UI.
  const { data: verified, error: verifyError } = await context.supabase.auth.signInWithPassword({ email: current.user.email, password: data.password });
  if (verifyError || verified.user?.id !== context.userId) return { ok: false, message: "Password non valida. Per accessi social, imposta prima una password dal recupero account." };
  const { error: deleteError } = await context.supabase.rpc("delete_own_account");
  if (deleteError) return { ok: false, message: "Impossibile eliminare l’account. Riprova più tardi." };
  return { ok: true, message: "" };
 });

export const changeVerifiedPassword = createServerFn({ method: "POST" })
 .middleware([requireSupabaseAuth])
 .inputValidator((input: unknown) => passwordChangeSchema.parse(input))
 .handler(async ({ data, context }) => {
  const { data: current, error } = await context.supabase.auth.getUser();
  if (error || !current.user?.email || current.user.id !== context.userId) return { ok: false };
  const { data: verified, error: verifyError } = await context.supabase.auth.signInWithPassword({ email: current.user.email, password: data.currentPassword });
  if (verifyError || verified.user?.id !== context.userId) return { ok: false };
  const { error: updateError } = await context.supabase.auth.updateUser({ password: data.newPassword });
  return { ok: !updateError };
 });
