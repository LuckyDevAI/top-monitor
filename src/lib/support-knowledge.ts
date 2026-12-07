import { z } from "zod";
import type { Language } from "./top-monitor-types";

export const supportTicketSchema = z.object({
  senderName: z.string().trim().min(2, "Inserisci il tuo nome").max(100, "Massimo 100 caratteri"),
  replyContact: z.string().trim().max(160, "Massimo 160 caratteri").optional(),
  category: z.enum(["general", "sensors", "desktop", "account", "billing"]),
  subject: z.string().trim().min(3, "Inserisci un oggetto").max(150, "Massimo 150 caratteri"),
  message: z.string().trim().min(10, "Scrivi almeno 10 caratteri").max(2000, "Massimo 2000 caratteri"),
  platform: z.enum(["web", "windows", "macos", "linux", "android", "ios"]),
});

export type SupportTicketInput = z.infer<typeof supportTicketSchema>;

export interface GuideStep {
  title: string;
  summary: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export const QUICK_START_GUIDE: Record<Language, GuideStep[]> = {
  it: [
    {
      title: "1. Organizza i moduli con il trascinamento",
      summary:
        "Trascina la maniglia in alto a sinistra di qualsiasi riquadro per spostarlo. Ogni disposizione viene salvata automaticamente con data e ora tra gli ultimi 10 layout nel menu centrale ···.",
    },
    {
      title: "2. Cambia orientamento e apri le Impostazioni",
      summary:
        "Dal menu centrale ··· scegli l'orientamento tra Verticale e Orizzontale (in Orizzontale i moduli si dispongono di default su 2 righe) e usi Default in mezzo per ripristinare tutto: moduli attivi, ordine e dimensioni tornano come al primo avvio. Trascinando il bordo azzurro la finestra si ingrandisce e moduli e testi crescono insieme in proporzione, restando 3 colonne in Verticale e 2 righe in Orizzontale. Da lì apri anche le Impostazioni e scegli i moduli attivi o il colore del bordo.",
    },
    {
      title: "3. Allinea il profilo web o usa la versione Windows",
      summary:
        "Sul web puoi personalizzare CPU, GPU, RAM e scheda LAN nelle Impostazioni (Profilo hardware simulato). Per letture reali ogni 5 secondi avvia il pacchetto desktop Windows.",
    },
    {
      title: "4. Usa i Controlli Stream Deck e Esegui (Win+R)",
      summary:
        "Regola il volume, controlla la riproduzione multimediale e lancia al volo Terminal, Task Mgr, Explorer o la finestra Esegui (Win+R). Desktop Virtuali offre nove pulsanti in un quadrato: vista attività, nuovo desktop, precedente/successivo, finestre, snap sinistro/destro, layout Snap (Windows 11) e impostazioni Multitasking. Nel browser i comandi sono simulati.",
    },
  ],
  en: [
    {
      title: "1. Reorder modules with drag and drop",
      summary:
        "Drag the top-left handle on any tile to move it. Every arrangement is stored with date and time in the last 10 layouts inside the center ··· menu.",
    },
    {
      title: "2. Switch orientation and open Settings",
      summary:
        "Open the center ··· menu to switch between Vertical and Horizontal layouts (Horizontal puts the modules on 2 rows by default), open Settings, and customize active modules or border color. Dragging the blue border grows the window and every module and its text in proportion, keeping 3 columns in Vertical and 2 rows in Horizontal.",
    },
    {
      title: "3. Match your PC profile on web or run Desktop",
      summary:
        "On the web preview you can customize CPU, GPU, RAM, and LAN labels in Settings. For live 5-second native sensors, run the Windows desktop build.",
    },
    {
      title: "4. Launch shortcuts including Run (Win+R)",
      summary:
        "Control master volume, media playback, and quick actions like Terminal, Task Mgr, Explorer, and Windows Run (Win+R). Virtual Desktops provides nine buttons in one square: Task View, new desktop, previous/next, window switching, left/right snap, Snap layouts (Windows 11) and Multitasking settings. Browser commands are simulated.",
    },
  ],
};

export const SUPPORT_FAQS: Record<Language, FaqEntry[]> = {
  it: [
    {
      question: "I dati CPU, GPU e RAM sul web sono reali o simulati?",
      answer:
        "Nel browser i sensori hardware sono simulati per sicurezza del browser, ma puoi personalizzare i modelli esatti del tuo PC da Impostazioni → Profilo hardware simulato. Le letture reali ogni 5 secondi sono attive nell'app desktop Windows.",
    },
    {
      question: "Come funzionano gli ultimi 10 layout e il cambio orientamento?",
      answer:
        "Apri il menu centrale ··· nell'intestazione: trovi sulla stessa riga i tre pulsanti Verticale, Default e Orizzontale (Default riporta moduli, ordine e dimensioni a quelli iniziali) e la cronologia < layout > con data e ora di ciascuna delle ultime 10 disposizioni salvate.",
    },
    {
      question: "Cosa succede se elimino il mio account? È previsto un rimborso?",
      answer:
        "La cancellazione volontaria dell'account comporta l'eliminazione immediata e irreversibile dei dati e dell'accesso, e NON dà diritto ad alcun rimborso, totale o parziale, per il periodo di abbonamento residuo già pagato (es. piano annuale 19,90 €/anno). Se desideri solo fermare i rinnovi futuri, disattiva il rinnovo automatico invece di eliminare l'account.",
    },
    {
      question: "Come contatto l'assistenza umana?",
      answer:
        "Compila direttamente il modulo di richiesta assistenza protetto presente in questa pagina: la richiesta viene registrata in modo sicuro senza esporre indirizzi email.",
    },
  ],
  en: [
    {
      question: "Are CPU, GPU, and RAM metrics on the web live or simulated?",
      answer:
        "In a web browser hardware metrics are simulated due to browser sandboxing, and you can match your exact PC models under Settings → Simulated hardware profile. Live 5-second telemetry runs in the native Windows desktop app.",
    },
    {
      question: "How do the last 10 layouts and orientation switch work?",
      answer:
        "Open the center ··· header menu to switch between Vertical and Horizontal layouts and pick any of your last 10 timestamped layouts.",
    },
    {
      question: "What happens if I delete my account? Is there a refund?",
      answer:
        "Voluntary account deletion causes immediate and irreversible removal of your data and access, and does NOT entitle you to any full or partial refund for any remaining paid subscription period (including the €19.90/year plan). To stop future charges only, disable auto-renewal instead of deleting your account.",
    },
    {
      question: "How do I reach human support?",
      answer:
        "Use the protected support request form right on this page. Submissions are saved securely without exposing any email addresses.",
    },
  ],
};

export function buildSupportSystemPrompt(lang: Language): string {
  return [
    "Sei l'assistente ufficiale di TOP MONITOR (Mega-Widget di monitoraggio hardware per Windows 10/11 e web).",
    lang === "it"
      ? "Rispondi sempre in italiano chiaro, conciso e pratico, usando elenchi puntati quando utile."
      : "Always reply in clear, concise English, using bullet points when helpful.",
    "Conoscenza dell'app:",
    "- Moduli disponibili: Orologio & Data (con fusi orari e ultime 8 città), Orologio Rotondo (quadrato senza titolo), Meteo, CPU, GPU & RAM, Rete / LAN (con Speed Test esterno), Temperature & Ventole, Dischi & Temp (con torta spazio e capacità massima), I/O Dischi, Calendario (1 colonna × 2 righe, agenda di 1, 3 o 7 giorni da file o URL ICS con soli primi 5 eventi anche su più giorni; senza collegamento mostra Aggiungi calendario), Controlli Stream Deck (incluso pulsante Esegui Win+R), Desktop Virtuali (1x1, nove pulsanti: vista attività, nuovo, impostazioni Multitasking, precedente, finestre, successivo, snap sinistro, layout Snap Windows 11, snap destro; nel browser solo simulazione).",
    "- Menu centrale ···: contiene Impostazioni, selettore orientamento Verticale / Orizzontale, il pulsante Default in mezzo che ripristina moduli, ordine e dimensioni come al primo avvio, cronologia degli ultimi 10 layout con data e ora e accesso a Guida & Assistenza AI.",
    "- Web vs Desktop: sul browser i valori sono simulati e i modelli del PC (CPU, GPU, VRAM, RAM, LAN) sono personalizzabili da Impostazioni → Profilo hardware simulato (Web). Su Windows Desktop i sensori sono letti ogni 5 secondi.",
    "- Abbonamento standard: 19,90 €/anno (meno di un cappuccino al mese).",
    "REGOLE OBBLIGATORIE:",
    "1. Quando l'utente chiede informazioni su cancellazione account, rimborsi o abbonamento, dichiara esplicitamente (in italiano o inglese in base alla lingua) che la cancellazione volontaria dell'account è immediata e irreversibile e NON dà diritto ad alcun rimborso, totale o parziale, per il periodo di abbonamento residuo già pagato (distinguendola dalla disattivazione del rinnovo automatico).",
    "2. NON mostrare, inventare o scrivere MAI alcun indirizzo email (né aziendale né personale) nelle risposte. Per assistenza umana invita sempre l'utente a compilare il modulo di richiesta assistenza protetto presente nella scheda Contatto di questa pagina.",
  ].join("\n");
}