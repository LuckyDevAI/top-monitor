import { useState } from "react";
import { Eye, EyeOff, LogOut, ShieldAlert, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import type { Language } from "@/lib/top-monitor-types";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

function GoogleLogo() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="size-[18px] shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

export function SupportSignInCard({ lang }: { lang: Language }) {
  const isIt = lang === "it";
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleOAuth = async (provider: "google" | "lovable") => {
    setBusy(true);
    setError(null);
    try {
      window.sessionStorage.setItem("top-monitor-post-auth", window.location.pathname);
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        setError(result.error.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "reset") {
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/support`,
        });
        if (resetErr) throw resetErr;
        setNotice(isIt ? "Controlla la tua casella per reimpostare la password." : "Check your inbox to reset your password.");
      } else if (mode === "signup") {
        if (password.length < 8) {
          setError(isIt ? "La password deve avere almeno 8 caratteri." : "Password must be at least 8 characters.");
          return;
        }
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/support` },
        });
        if (signUpErr) throw signUpErr;
        if (!data.session) {
          setNotice(isIt ? "Account creato: conferma il link ricevuto via email per accedere." : "Account created: confirm your email link to sign in.");
        }
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : isIt ? "Accesso non riuscito." : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">
          {isIt ? "Accedi per le conversazioni AI su Cloud" : "Sign in for Cloud AI conversations"}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {isIt
            ? "Le tue conversazioni multiple con l'assistente vengono salvate in modo privato nel tuo account."
            : "Your multiple assistant conversations are stored privately under your account."}
        </p>
      </div>

      <div className="space-y-2">
        <Button
          type="button"
          disabled={busy}
          onClick={() => void handleOAuth("google")}
          className="h-10 w-full justify-center gap-2.5 border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] hover:bg-[#1e1f20]"
        >
          <GoogleLogo />
          <span>{isIt ? "Continua con Google" : "Continue with Google"}</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => void handleOAuth("lovable")}
          className="h-10 w-full justify-center gap-2.5 text-sm font-medium"
        >
          <LovableMark className="size-[18px]" />
          <span>{isIt ? "Continua con Lovable" : "Continue with Lovable"}</span>
        </Button>
      </div>

      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        <span>{isIt ? "oppure con email" : "or with email"}</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleEmailAuth} className="space-y-3">
        <div className="space-y-1">
          <Label htmlFor="auth-email" className="text-xs">Email</Label>
          <Input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        {mode !== "reset" && (
          <div className="space-y-1">
            <Label htmlFor="auth-password" className="text-xs">Password</Label>
            <div className="relative">
              <Input id="auth-password" type={showPassword ? "text" : "password"} value={password}
                onChange={(e) => setPassword(e.target.value)} required minLength={8} className="pr-9"
                autoComplete={mode === "signup" ? "new-password" : "current-password"} />
              <button type="button" onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Nascondi password" : "Mostra password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>
        )}
        {error && <p className="text-xs text-destructive">{error}</p>}
        {notice && <p className="text-xs text-primary">{notice}</p>}
        <Button type="submit" disabled={busy} className="w-full">
          {mode === "signin"
            ? isIt ? "Accedi" : "Sign in"
            : mode === "signup"
              ? isIt ? "Crea account" : "Create account"
              : isIt ? "Invia link recupero" : "Send reset link"}
        </Button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <button type="button" className="hover:text-foreground underline-offset-2 hover:underline"
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}>
          {mode === "signin" ? (isIt ? "Nuovo utente? Registrati" : "Need an account? Sign up") : isIt ? "Hai già un account? Accedi" : "Already have an account? Sign in"}
        </button>
        <button type="button" className="hover:text-foreground underline-offset-2 hover:underline"
          onClick={() => setMode(mode === "reset" ? "signin" : "reset")}>
          {mode === "reset" ? (isIt ? "Torna all'accesso" : "Back to sign in") : isIt ? "Password dimenticata?" : "Forgot password?"}
        </button>
      </div>
    </div>
  );
}

export function LegalConsentGate({
  userId,
  lang,
  onAccepted,
}: {
  userId: string;
  lang: Language;
  onAccepted: () => void;
}) {
  const isIt = lang === "it";
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleConfirm = async () => {
    if (!accepted) return;
    setSaving(true);
    const now = new Date().toISOString();
    const { error } = await supabase.from("profiles").upsert({
      id: userId,
      preferred_language: lang,
      terms_accepted: true,
      no_refund_policy_accepted: true,
      terms_accepted_at: now,
      terms_version: "1.0",
      updated_at: now,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    onAccepted();
  };

  return (
    <div className="mx-auto w-full max-w-lg space-y-4 rounded-xl border border-primary/50 bg-card p-5">
      <div className="flex items-start gap-2.5">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-primary" />
        <div>
          <h2 className="text-base font-semibold text-foreground">
            {isIt ? "Accettazione obbligatoria al primo accesso" : "Mandatory first-login acceptance"}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {isIt
              ? "Prima di utilizzare le conversazioni Cloud conferma i Termini, la Privacy Policy e la clausola di cancellazione account."
              : "Before using Cloud conversations, please accept our Terms, Privacy Policy, and account deletion clause."}
          </p>
        </div>
      </div>

      <div className="space-y-2 rounded-lg bg-secondary/50 p-3 text-xs leading-relaxed text-foreground">
        <p>
          <strong>IT:</strong> Accetto i Termini e Condizioni e la Privacy Policy. Prendo atto che l&apos;eventuale
          cancellazione volontaria dell&apos;account è immediata e irreversibile e <strong>non dà diritto ad alcun rimborso</strong>{" "}
          (né totale né pro-rata) per il periodo di abbonamento residuo già pagato.
        </p>
        <p className="text-muted-foreground">
          <strong>EN:</strong> I accept the Terms &amp; Conditions and Privacy Policy, and acknowledge that voluntary
          account deletion is permanent and irreversible and <strong>does not entitle me to any full or partial refund</strong>{" "}
          for any remaining paid subscription period.
        </p>
      </div>

      <label className="flex cursor-pointer items-start gap-2.5 text-xs text-foreground">
        <Checkbox checked={accepted} onCheckedChange={(v) => setAccepted(Boolean(v))} className="mt-0.5" />
        <span>
          {isIt
            ? "Ho letto e accetto integralmente i Termini, la Privacy Policy e la clausola di cancellazione senza rimborso."
            : "I have read and accept the Terms, Privacy Policy, and the no-refund account deletion policy."}
        </span>
      </label>

      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => void supabase.auth.signOut()}>
          <LogOut className="mr-1.5 size-3.5" />
          {isIt ? "Esci" : "Sign out"}
        </Button>
        <Button type="button" disabled={!accepted || saving} onClick={() => void handleConfirm()}>
          {saving ? (isIt ? "Salvataggio..." : "Saving...") : isIt ? "Accetta e continua" : "Accept & continue"}
        </Button>
      </div>
    </div>
  );
}

export function AccountSelfServiceBar({ email, lang }: { email: string | undefined; lang: Language }) {
  const isIt = lang === "it";
  const [deleting, setDeleting] = useState(false);

  const handleDeleteAccount = async () => {
    setDeleting(true);
    const { error } = await supabase.rpc("delete_own_account");
    if (error) {
      setDeleting(false);
      toast.error(error.message);
      return;
    }
    await supabase.auth.signOut();
    toast.success(isIt ? "Account eliminato definitivamente." : "Account permanently deleted.");
    setDeleting(false);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-secondary/30 px-2.5 py-1.5 text-[11px]">
      <span className="truncate text-muted-foreground">{email ?? (isIt ? "Utente autenticato" : "Signed in")}</span>
      <div className="flex items-center gap-1">
        <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-[11px]"
          onClick={() => void supabase.auth.signOut()}>
          <LogOut className="mr-1 size-3" />
          {isIt ? "Esci" : "Sign out"}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="ghost" size="sm" className="h-6 px-2 text-[11px] text-destructive hover:text-destructive">
              <Trash2 className="mr-1 size-3" />
              {isIt ? "Elimina account" : "Delete account"}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{isIt ? "Eliminare definitivamente l'account?" : "Permanently delete account?"}</AlertDialogTitle>
              <AlertDialogDescription>
                {isIt
                  ? "Questa azione elimina immediatamente e in modo irreversibile il tuo account e tutte le conversazioni salvate. Non dà diritto ad alcun rimborso totale o parziale per eventuali periodi di abbonamento pagati (per fermare i rinnovi futuri disattiva invece il rinnovo automatico)."
                  : "This permanently and irreversibly deletes your account and all saved conversations. Voluntary deletion does not entitle you to any full or partial refund for any paid subscription period (disable auto-renewal instead to stop future billing)."}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{isIt ? "Annulla" : "Cancel"}</AlertDialogCancel>
              <AlertDialogAction disabled={deleting} onClick={() => void handleDeleteAccount()}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                {deleting ? (isIt ? "Eliminazione..." : "Deleting...") : isIt ? "Elimina definitivamente" : "Delete permanently"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}