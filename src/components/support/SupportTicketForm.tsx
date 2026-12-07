import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Send, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { Language } from "@/lib/top-monitor-types";
import { supportTicketSchema, type SupportTicketInput } from "@/lib/support-knowledge";
import { submitSupportTicket } from "@/lib/support-ticket.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SupportTicketForm({ lang }: { lang: Language }) {
  const sendTicket = useServerFn(submitSupportTicket);
  const [senderName, setSenderName] = useState("");
  const [replyContact, setReplyContact] = useState("");
  const [category, setCategory] = useState<SupportTicketInput["category"]>("general");
  const [platform, setPlatform] = useState<SupportTicketInput["platform"]>("web");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isIt = lang === "it";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = supportTicketSchema.safeParse({
      senderName,
      replyContact: replyContact.trim() || undefined,
      category,
      subject,
      message,
      platform,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? (isIt ? "Controlla i campi." : "Check the form fields."));
      return;
    }
    setSubmitting(true);
    try {
      await sendTicket({ data: parsed.data });
      setSubmitted(true);
      setSenderName("");
      setReplyContact("");
      setSubject("");
      setMessage("");
      toast.success(isIt ? "Richiesta inviata al supporto." : "Support request saved.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : isIt ? "Invio non riuscito." : "Submission failed.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-border bg-card/80 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            {isIt ? "Modulo di richiesta assistenza protetto" : "Protected support ticket form"}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {isIt
              ? "Nessun indirizzo email esposto: la tua richiesta viene salvata direttamente nel sistema di supporto."
              : "No exposed email addresses: your request is saved directly in our support system."}
          </p>
        </div>
        <ShieldCheck className="size-4 shrink-0 text-primary" />
      </div>

      {submitted && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-foreground">
          <CheckCircle2 className="size-4 shrink-0 text-primary" />
          <span>
            {isIt
              ? "Ticket registrato correttamente. Puoi inviare un'altra richiesta quando vuoi."
              : "Ticket saved successfully. You can submit another request anytime."}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="ticket-name" className="text-xs">{isIt ? "Nome *" : "Name *"}</Label>
          <Input id="ticket-name" value={senderName} onChange={(e) => setSenderName(e.target.value)}
            placeholder={isIt ? "Es. Marco Rossi" : "e.g. Alex Smith"} maxLength={100} required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ticket-contact" className="text-xs">
            {isIt ? "Recapito per risposta (opzionale)" : "Reply contact (optional)"}
          </Label>
          <Input id="ticket-contact" value={replyContact} onChange={(e) => setReplyContact(e.target.value)}
            placeholder={isIt ? "Dove preferisci essere ricontattato" : "How you prefer to be reached"} maxLength={160} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="ticket-category" className="text-xs">{isIt ? "Categoria" : "Category"}</Label>
          <Select value={category} onValueChange={(v) => setCategory(v as SupportTicketInput["category"])}>
            <SelectTrigger id="ticket-category" className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="general">{isIt ? "Generale" : "General"}</SelectItem>
              <SelectItem value="sensors">{isIt ? "Sensori e hardware" : "Sensors & hardware"}</SelectItem>
              <SelectItem value="desktop">{isIt ? "App Desktop Windows/Mac/Linux" : "Desktop app"}</SelectItem>
              <SelectItem value="account">{isIt ? "Account e privacy" : "Account & privacy"}</SelectItem>
              <SelectItem value="billing">{isIt ? "Abbonamento (19,90 €/anno)" : "Subscription (€19.90/yr)"}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="ticket-platform" className="text-xs">{isIt ? "Piattaforma" : "Platform"}</Label>
          <Select value={platform} onValueChange={(v) => setPlatform(v as SupportTicketInput["platform"])}>
            <SelectTrigger id="ticket-platform" className="h-9 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="web">Web</SelectItem>
              <SelectItem value="windows">Windows</SelectItem>
              <SelectItem value="macos">macOS</SelectItem>
              <SelectItem value="linux">Linux</SelectItem>
              <SelectItem value="android">Android</SelectItem>
              <SelectItem value="ios">iOS / iPadOS</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="ticket-subject" className="text-xs">{isIt ? "Oggetto *" : "Subject *"}</Label>
        <Input id="ticket-subject" value={subject} onChange={(e) => setSubject(e.target.value)}
          placeholder={isIt ? "Sintetizza la tua richiesta" : "Short summary of your request"} maxLength={150} required />
      </div>

      <div className="space-y-1">
        <Label htmlFor="ticket-message" className="text-xs">{isIt ? "Messaggio *" : "Message *"}</Label>
        <Textarea id="ticket-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={4}
          placeholder={isIt ? "Descrivi il problema o la domanda..." : "Describe the issue or question..."} maxLength={2000} required />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <Button type="submit" disabled={submitting} className="w-full gap-2 sm:w-auto">
        <Send className="size-3.5" />
        <span>{submitting ? (isIt ? "Invio in corso..." : "Sending...") : isIt ? "Invia richiesta protetta" : "Submit support ticket"}</span>
      </Button>
    </form>
  );
}