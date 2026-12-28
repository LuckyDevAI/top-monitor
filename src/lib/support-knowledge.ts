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

/** Shared explanations for the public guide, FAQs and AI instructions. */
export const SENSOR_GUIDE: Record<Language, GuideStep[]> = {
  it: [
    { title: "Controlla Privacy — scansione locale", summary: "Apri Altri sensori → Controlla Privacy per aggiungere il quadrato 100×100. Toccalo e scegli Avvia scansione: controlla gli stati disponibili di dispositivi audio/video e USB, permessi di fotocamera/microfono/posizione, firewall, protezione e cifratura. Nessun rapporto viene inviato al cloud e nessun permesso viene modificato. Verde Tutto OK richiede tutti i controlli positivi; giallo Attenzione include informazioni mancanti; rosso Controlla subito segnala un firewall disattivato. Permessi concessi non provano un abuso. Gli identificativi non compaiono nel rapporto, ma la loro esposizione da altre app non è verificabile: questa voce resta non verificabile. Il browser non esegue né simula una scansione completa del PC. Su macOS e Linux alcuni stati non sono accessibili; anche nei desktop il rapporto non certifica la sicurezza o tutti gli accessi in corso." },
    { title: "DISCHI — spazio occupato e salute", summary: "Controlla la percentuale occupata: verde sotto l’80%, giallo dall’80% al 90% compresi, rosso oltre il 90%. Il colore riassume il disco nella condizione peggiore; anche un avviso SMART sulla salute del disco lo rende rosso. In giallo libera spazio; in rosso controlla il modulo Dischi & Temp e fai una copia dei dati importanti, soprattutto se c’è un avviso SMART." },
    { title: "I / O — lettura e scrittura dei dischi", summary: "Somma la velocità di lettura e scrittura in MB/s: verde sotto 300 MB/s, giallo da 300 a 900 MB/s compresi, rosso oltre 900 MB/s. Un picco può essere normale durante copie o installazioni, soprattutto su SSD NVMe: il rosso segnala attività elevata, non prova un guasto. Se persiste senza motivo, apri I/O e controlla i programmi attivi." },
    { title: "TEMPERATURA — il sensore più caldo", summary: "Usa la temperatura più alta disponibile tra CPU, GPU e dischi: verde sotto 75 °C, giallo da 75 a 88 °C compresi, rosso oltre 88 °C. In giallo controlla ventilazione e carico; in rosso riduci il lavoro e verifica il raffreddamento. Sono soglie generiche di attenzione: i limiti effettivi dipendono dal produttore e dal modello, e non sono una diagnosi di guasto." },
    { title: "STATO — un quadrato, tre segnali", summary: "Attiva Stato Sensori nelle Impostazioni: il quadrato da 100×100 px mostra le tre righe anche se chiudi Dischi & Temp, I/O e Temp con il pulsante meno. Verde = nei limiti impostati, giallo = attenzione, rosso = controlla la causa. Passa il puntatore su una riga per leggere il valore. Riapri i dettagli dalle Impostazioni quando serve." },
    { title: "Ogni 60 secondi: cosa si aggiorna davvero", summary: "STATO aggiorna il riepilogo ogni 60 secondi: può non mostrare picchi avvenuti fra due campioni. Chiudere i riquadri dettagliati non ferma i sensori: i desktop aggiornano CPU, RAM e Rete ogni secondo, temperature e dischi ogni 5 secondi. Non è ancora una modalità di risparmio hardware ogni minuto. Nel browser i dati sono simulati. Se una temperatura mostra —, non è disponibile: un pallino verde senza letture valide non certifica che sia tutto a posto." },
  ],
  en: [
    { title: "Check Privacy — local scan", summary: "Open Other sensors → Check Privacy to add the 100×100 tile. Open it and choose Start scan to check available audio/video and USB inventory, camera/microphone/location permissions, firewall, system protection and encryption states. Reports are not uploaded to the cloud and permissions are not changed. Green All OK requires every check to pass; yellow Attention includes missing data; red Check now indicates a disabled firewall. Granted permissions do not prove abuse. Identifiers are not included in the report, but their exposure by other apps cannot be checked, so that item remains unavailable. The browser neither performs nor simulates a whole-device scan. Some macOS and Linux states cannot be accessed; desktop reports do not certify security or identify every ongoing access." },
    { title: "DISKS — space used and health", summary: "Green below 80% used, yellow from 80% through 90%, red above 90%. The worst drive determines the colour; a SMART health warning also turns it red. Free space for yellow; for red, inspect Disks & Temp and back up important data, especially with a SMART warning." },
    { title: "I / O — disk reads and writes", summary: "Combined read and write speed in MB/s: green below 300 MB/s, yellow from 300 through 900 MB/s, red above 900 MB/s. A spike can be normal during copying or installation, especially on NVMe SSDs: red means high activity, not a proven fault. If unexplained activity persists, open I/O and check running applications." },
    { title: "TEMPERATURE — the hottest sensor", summary: "Uses the highest available CPU, GPU or drive temperature: green below 75 °C, yellow from 75 through 88 °C, red above 88 °C. For yellow, check airflow and load; for red, reduce load and check cooling. These are generic attention thresholds: actual limits depend on the manufacturer and model, not a fault diagnosis." },
    { title: "STATUS — one square, three signals", summary: "Enable Sensor Status in Settings. The 100×100 px tile keeps its three rows visible even when Disks & Temp, I/O and Temp are collapsed with the minus button. Green means within configured limits, yellow means caution, red means investigate. Hover over a row for its value. Reopen detailed modules from Settings when needed." },
    { title: "Every 60 seconds: what really updates", summary: "STATUS refreshes its summary every 60 seconds and may miss peaks between samples. Collapsing detailed tiles does not stop sensors: desktop wrappers update CPU, RAM and Network every second, temperatures and disks every 5 seconds. Hardware power-saving polling once per minute is not implemented yet. Browser readings are simulated. A temperature shown as — is unavailable: green without valid readings does not certify that everything is fine." },
  ],
};

export const QUICK_START_GUIDE: Record<Language, GuideStep[]> = {
  it: [
    { title: "1. Scegli tra web e desktop", summary: "Nel browser puoi provare TOP MONITOR, ma SIM indica dati hardware simulati. Per le letture reali usa il pacchetto Windows: estrai tutto lo ZIP in una cartella nuova e avvia TOP-MONITOR.exe. Le letture disponibili dipendono dall’hardware e dai permessi; quelle mancanti non vanno considerate normali." },
    { title: "2. Scegli i moduli e organizza la finestra", summary: "Apri l’ingranaggio → Impostazioni sensori per attivare i moduli. Il meno chiude un riquadro, non il monitor. Trascina la maniglia di un modulo per spostarlo. Le misure iniziali sono 100×100 px per i singoli, 100×200 per Agenda; Rete è un singolo 100×100 con storico a barre e velocità nel grafico, 200×100 per Stream Deck e 200×200 per Dischi & Temp." },
    { title: "3. Orientamento e layout salvati", summary: "In Ingranaggio → 5. Disposizione & Layout trovi sei preset: Verticale 1, 2 o 3 Colonne e Orizzontale 1, 2 o 3 Righe. I due preset singoli ripristinano i sensori della schermata di riferimento; gli altri cambiano solo la disposizione. Orizzontale 1 Riga usa la larghezza utile del monitor e adatta moduli e testi in proporzione senza uscire dallo schermo. Le ultime 10 disposizioni sono salvate con data e ora. Trascina il bordo azzurro per ridimensionare proporzionalmente la finestra." },
    { title: "4. Leggi i tre segnali di STATO", summary: "Attiva Stato Sensori per il riepilogo DISCHI, I/O e TEMPERATURA: verde nei limiti, giallo attenzione, rosso controlla la causa. Leggi qui sotto soglie, azioni consigliate e limiti del campionamento ogni 60 secondi prima di chiudere i riquadri dettagliati." },
    { title: "5. Ora, calendario, rete e scorciatoie", summary: "ORA accoglie quattro fusi in griglia 2×2. Il modulo Calendario mensile separato 100×100 mostra giorno/data, settimana ISO e mesi navigabili; il 19/12/2026 è settimana 51. In fondo ad AGENDA trovi +Calendario per aggiungere o cambiare calendario e modificarne il link; scegli 1, 3 o 7 giorni. RETE mostra traffico in Mb/s o Gb/s, mentre I/O usa MB/s: sono unità diverse. Stream Deck offre volume, media e Esegui; Desktop Virtuali ha nove scorciatoie, simulate nel browser." },
    { title: "6. Aggiornamenti e assistenza", summary: "Nell’ingranaggio trovi Guida iniziale, Chatbot di aiuto e Cerca aggiornamento con la versione attuale tra parentesi. Il controllo legge l’ultima versione pubblicata su GitHub e, se è più recente della tua, Scarica apre la pagina dell’ultima release su GitHub, dove scegli il file per Windows, macOS o Linux. Il download non installa automaticamente: chiudi la vecchia copia e avvia il nuovo pacchetto. La guida è pubblica; per la chat AI accedi e accetta le condizioni richieste." },
  ],
  en: [
    { title: "1. Choose web or desktop", summary: "In a browser, SIM means simulated hardware readings. For native readings use Windows: extract the entire ZIP to a new folder and run TOP-MONITOR.exe. Available readings depend on hardware and permissions; missing readings must not be assumed healthy." },
    { title: "2. Choose and arrange modules", summary: "Open the gear → Sensor settings to enable modules. Minus collapses a tile, not the monitor. Drag its handle to reorder it. Initial sizes: singles 100×100 px, Agenda 100×200; Network is a single 100×100 with history bars and speeds inside the graph, Stream Deck 200×100 and Disks & Temp 200×200." },
    { title: "3. Orientation and saved layouts", summary: "Under Gear → 5. Arrangement & Layout are six presets: Vertical 1, 2 or 3 Columns and Horizontal 1, 2 or 3 Rows. The two single-track presets restore the reference screenshot sensors; the others only rearrange modules. Horizontal 1 Row uses the monitor's available width and scales modules and text proportionally without leaving the screen. The last 10 layouts retain their timestamps. Drag the blue border to resize proportionally." },
    { title: "4. Read the three STATUS signals", summary: "Enable Sensor Status for DISKS, I/O and TEMPERATURE: green within limits, yellow caution, red investigate. Read thresholds, suggested actions and the limits of 60-second sampling below before collapsing detailed tiles." },
    { title: "5. Time, calendar, network and shortcuts", summary: "Time supports four extra time zones in a 2×2 grid. The separate 100×100 monthly Calendar shows day/date, ISO week and month navigation; 19/12/2026 is week 51. Use +Calendar at the bottom of Agenda to add or change the calendar and its link; choose 1, 3 or 7 days. Network uses Mb/s or Gb/s whereas I/O uses MB/s. Stream Deck includes volume, media and Run; Virtual Desktops has nine shortcuts, simulated in a browser." },
    { title: "6. Updates and support", summary: "The gear menu contains Initial guide, Help chatbot and Check for updates with the current version in parentheses. The check reads the latest version published on GitHub and, when it is newer than yours, Download opens the latest GitHub release page, where you pick the file for Windows, macOS or Linux. The download does not install automatically: close the old copy and run the new package. The guide is public; AI chat requires sign-in and acceptance of the requested terms." },
  ],
};

export const SUPPORT_FAQS: Record<Language, FaqEntry[]> = {
  it: [
    ...SENSOR_GUIDE.it.map((step) => ({ question: step.title, answer: step.summary })),
    {
      question: "I dati CPU, GPU e RAM sul web sono reali o simulati?",
      answer:
        "Nel browser i sensori hardware sono simulati per sicurezza del browser, ma puoi personalizzare i modelli esatti del tuo PC da Impostazioni → Profilo hardware simulato. Nel desktop CPU, RAM e Rete si aggiornano ogni secondo, temperature e dischi ogni 5 secondi.",
    },
    {
      question: "Come funzionano gli ultimi 10 layout e il cambio orientamento?",
      answer:
        "Apri Ingranaggio → 5. Disposizione & Layout: trovi sei preset (Verticale 1/2/3 Colonne e Orizzontale 1/2/3 Righe) e la cronologia con data e ora delle ultime 10 disposizioni. Verticale 1 Colonna e Orizzontale 1 Riga ripristinano anche i sensori della schermata di riferimento; gli altri preset mantengono i sensori scelti.",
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
    ...SENSOR_GUIDE.en.map((step) => ({ question: step.title, answer: step.summary })),
    {
      question: "Are CPU, GPU, and RAM metrics on the web live or simulated?",
      answer:
        "In a web browser hardware metrics are simulated due to browser sandboxing, and you can match your exact PC models under Settings → Simulated hardware profile. Native desktop telemetry updates CPU, RAM and Network every second and temperatures and disks every 5 seconds.",
    },
    {
      question: "How do the last 10 layouts and orientation switch work?",
      answer:
        "Open Gear → 5. Arrangement & Layout for six presets (Vertical 1/2/3 Columns and Horizontal 1/2/3 Rows) and the last 10 timestamped layouts. Vertical 1 Column and Horizontal 1 Row also restore the reference screenshot sensors; the other presets keep your chosen sensors.",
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
    "Conoscenza verificata dell'app — usa queste istruzioni senza inventare capacità:",
    ...QUICK_START_GUIDE[lang].map((step) => `${step.title}: ${step.summary}`),
    ...SENSOR_GUIDE[lang].map((step) => `${step.title}: ${step.summary}`),
    ...SUPPORT_FAQS[lang].map((faq) => `${faq.question}: ${faq.answer}`),
    "Non hai accesso diretto ai sensori del PC dell'utente: chiedi valori, durata dell'avviso e se usa web o desktop. Non diagnosticare guasti da un colore. Non promettere letture hardware ogni 60 secondi o aggiornamenti automatici. Per un avviso spiega prima significato e soglia, poi azioni pratiche e come aprire il modulo dettagliato.",
    "- Abbonamento standard: 19,90 €/anno (meno di un cappuccino al mese).",
    "REGOLE OBBLIGATORIE:",
    "1. Quando l'utente chiede informazioni su cancellazione account, rimborsi o abbonamento, dichiara esplicitamente (in italiano o inglese in base alla lingua) che la cancellazione volontaria dell'account è immediata e irreversibile e NON dà diritto ad alcun rimborso, totale o parziale, per il periodo di abbonamento residuo già pagato (distinguendola dalla disattivazione del rinnovo automatico).",
    "2. NON mostrare, inventare o scrivere MAI alcun indirizzo email (né aziendale né personale) nelle risposte. Per assistenza umana invita sempre l'utente a compilare il modulo di richiesta assistenza protetto presente nella scheda Contatto di questa pagina.",
  ].join("\n");
}