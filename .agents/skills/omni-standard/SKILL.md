---
name: omni-standard
description: >-
  Standard OMNI di Algeri Luca per nuovi progetti e adeguamenti webapp, siti, desktop Windows/macOS/Linux e gusci Capacitor.
  Usare per header con logo, nome e menu a ingranaggio, controlli finestra, login Apple/Google/email/passkey/biometria,
  tutorial, consenso, chatbot e ticket, 50 lingue, temi, abbonamenti ed eliminazione account,
  dashboard admin/manager stile TopTickets/Gemello AGI. Include account cliente di prova,
  revisore Apple e tester Google Play con credenziali dedicate.
  Trigger: OMNI, omni-standard, come i miei progetti, header OMNI, menu ingranaggio, dashboard admin,
  nomina manager, 50 lingue, account revisore Apple, account tester Google Play, account cliente di prova.
metadata:
  lovable-added-by: "Algeri Luca"
  lovable-added-at: "2026-12-13"
  lovable-updated-by: "Algeri Luca"
  lovable-updated-at: "2026-12-15"
---

# OMNI Standard

Integra ed estende la skill `obbligator` senza modificarla. Si applica a ogni progetto del workspace salvo regole del progetto più restrittive (es. privacy clinica di Doctor Home: dati sanitari solo sul dispositivo, nessun accesso admin ai dati clinici).

## Ordine di costruzione
1. Leggi memoria e AGENTS.md del progetto; non sovrascrivere decisioni già prese (prezzi, prova gratuita, privacy).
2. Usa il backend esistente; abilita Lovable Cloud quando serve e non è già attivo. Crea lo schema da `references/database.sql` (adatta, non duplicare tabelle esistenti).
3. Accesso: `references/auth.md`.
4. Header webapp e desktop, menu a ingranaggio, temi e controlli finestra: `references/header.md`.
5. Lingue e bandierine grafiche a colori offline: `references/i18n.md` e `assets/OmniLanguagePicker.tsx`.
6. Primo avvio (sblocco biometrico → consenso bloccante → tutorial): `references/onboarding.md`.
7. Chatbot + FAQ + ticket: `references/support.md`.
8. Abbonamento ed eliminazione account: `references/billing-account.md`.
9. Dashboard `/admin` con admin e manager: `references/admin.md`.
10. Pronto per gli store: `references/platforms.md`.
11. Verifica: `references/checklist.md`. Annota nella roadmap ciò che attende credenziali dell'utente (Apple Developer, pagamenti, store).

## Regole invarianti
- Header con logo e nome a sinistra, poi un solo menu a ingranaggio contenente Profilo, 50 Lingue, Temi e altre impostazioni; nei desktop i controlli Riduci, Allarga/Ripristina e Chiudi seguono l'ingranaggio e devono essere reali.
- Ruoli solo nella tabella `user_roles` controllata con `has_role()` lato server; mai ruoli nel profilo, in localStorage o credenziali scritte nel codice.
- Mai mostrare indirizzi email di supporto o aziendali nell'interfaccia: solo modulo ticket.
- Clausola no-rimborso alla cancellazione account in IT e EN: FAQ, chatbot, consenso, conferma di eliminazione. Prima di eliminare richiedi password e riautenticazione server per email/password; per social/passkey usa riautenticazione provider quando disponibile e conferma `ELIMINA`.
- Non simulare pagamenti, login Apple, controlli finestra o integrazioni non configurate come se funzionassero: mostra lo stato reale e scrivi il passo mancante nella roadmap.
- Non creare account di test permanenti generici né assegnare admin a indirizzi non confermati dall'utente. L'eccezione è il set dedicato cliente/revisori store esplicitamente richiesto e confermato dall'utente.

## Account QA e revisione store
1. Chiedi sempre prima l'email dell'amministratore principale. Verifica che l'account esista, che l'email sia confermata e che il ruolo admin sia presente in `user_roles`; non inventare né modificare l'admin senza conferma.
2. Quando l'utente conferma con `CREA`, crea tre account distinti tramite le API di autenticazione: cliente di prova, revisore Apple App Store e tester Google Play. Usa email approvate e una password casuale diversa per ciascuno.
3. Il cliente parte con il piano gratuito per provare consenso, tutorial, acquisto, funzioni e supporto. Per i revisori configura soltanto l'accesso necessario alle funzioni da esaminare; un piano di prova non è un pagamento e deve essere indicato come tale.
4. Non assegnare ruoli admin o manager ai tre account. Non precompilare consensi, clausole no-rimborso o tutorial come se il revisore li avesse accettati: il primo accesso deve restare reale e verificabile.
5. Prova ogni credenziale con un accesso reale e verifica piano, permessi e schermate previste. Non affermare che Apple o Google abbiano accettato l'account: quella verifica avviene nelle rispettive console.
6. Non salvare password nel codice, nei commit, nei log o nella memoria. Consegnale in un file riservato nei File dell'utente e raccomanda custodia e rotazione se vengono diffuse.

## Modelli di codice inclusi
Leggi `assets/omni-core.ts` e `assets/OmniUi.tsx` per il catalogo delle 50 lingue con lingua di sistema in cima, temi ordinati, header a ingranaggio, traduttore, regole di accesso, consenso, tutorial, passkey e dashboard. Sono modelli con callback: collegali ai servizi verificati del progetto, non copiarli come funzioni già operative. I pulsanti social devono usare l'artwork ufficiale della relativa skill prima della pubblicazione.
Leggi `references/workspace-instructions.md` per il testo da aggiungere alle istruzioni sempre attive del workspace. Non affermare che sia installato senza un aggiornamento verificato delle impostazioni.
