import { createFileRoute } from "@tanstack/react-router";
import { MessageSquarePlus } from "lucide-react";
import { QUICK_START_GUIDE, SENSOR_GUIDE, SUPPORT_FAQS } from "@/lib/support-knowledge";
import { useSupportContext } from "@/components/support/support-context";
import { SupportTicketForm } from "@/components/support/SupportTicketForm";
import { LegalConsentGate, SupportSignInCard } from "@/components/support/SupportAuthGate";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/support/")({
  head: () => ({
    meta: [
      { title: "Guida rapida, FAQ e Contatti — TOP MONITOR" },
      {
        name: "description",
        content:
          "Guida al primo avvio di TOP MONITOR, risposte alle domande frequenti inclusa la politica di cancellazione senza rimborso, chatbot AI e modulo contatti protetto.",
      },
      { property: "og:title", content: "Guida rapida, FAQ e Contatti — TOP MONITOR" },
      {
        property: "og:description",
        content: "Guida rapida, FAQ bilingui, assistente AI e modulo di contatto protetto.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SupportIndexPage,
});

function SupportIndexPage() {
  const { lang, session, authLoading, consentOk, setConsentOk, refreshThreads, createThread } =
    useSupportContext();
  const isIt = lang === "it";
  const guide = QUICK_START_GUIDE[lang];
  const faqs = SUPPORT_FAQS[lang];

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-xl border border-border bg-card/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-foreground">
              {isIt ? "Guida iniziale" : "Initial guide"}
            </h2>
            <p className="text-xs text-muted-foreground">
              {isIt
                ? "Tutto quello che serve per usare subito TOP MONITOR su web e Windows."
                : "Everything you need to start using TOP MONITOR on web and Windows."}
            </p>
          </div>
          {session && consentOk && (
            <Button type="button" size="sm" className="gap-1.5" onClick={() => void createThread()}>
              <MessageSquarePlus className="size-3.5" />
              <span>{isIt ? "Avvia chat con Assistente AI" : "Start AI Assistant chat"}</span>
            </Button>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {guide.map((step) => (
            <div key={step.title} className="rounded-lg border border-border/70 bg-secondary/35 p-3">
              <h3 className="text-xs font-semibold text-foreground">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-border bg-card/70 p-4" aria-labelledby="sensor-guide-title">
        <h2 id="sensor-guide-title" className="font-display text-base font-semibold text-foreground">
          {isIt ? "STATO: i tre sensori spiegati bene" : "STATUS: understanding the three sensors"}
        </h2>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {isIt
            ? "Verde: nei limiti • Giallo: attenzione • Rosso: controlla la causa. Il colore è un riepilogo, non una diagnosi."
            : "Green: within limits • Yellow: caution • Red: investigate. The colour is a summary, not a diagnosis."}
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {SENSOR_GUIDE[lang].map((step) => (
            <article key={step.title} className="rounded-lg border border-border/70 bg-secondary/35 p-3">
              <h3 className="text-xs font-semibold text-foreground">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.summary}</p>
            </article>
          ))}
        </div>
      </section>

      {!authLoading && !session && <SupportSignInCard lang={lang} />}
      {!authLoading && session && !consentOk && (
        <LegalConsentGate
          userId={session.user.id}
          lang={lang}
          onAccepted={() => {
            setConsentOk(true);
            void refreshThreads();
          }}
        />
      )}

      <section className="space-y-2 rounded-xl border border-border bg-card/70 p-4">
        <h2 className="font-display text-base font-semibold text-foreground">
          {isIt ? "Domande frequenti (FAQ)" : "Frequently Asked Questions"}
        </h2>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, idx) => (
            <AccordionItem key={faq.question} value={`faq-${idx}`}>
              <AccordionTrigger className="text-left text-xs font-medium text-foreground">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="text-xs leading-relaxed text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      <div id="contact" className="scroll-mt-4">
        <SupportTicketForm lang={lang} />
      </div>
    </div>
  );
}