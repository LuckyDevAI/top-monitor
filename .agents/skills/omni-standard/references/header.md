# Header OMNI per webapp e desktop Windows, macOS e Linux

Questo standard vale per ogni nuovo progetto e per gli adeguamenti esplicitamente richiesti. Non riscrivere retroattivamente gli header delle app esistenti.

## Ordine visivo obbligatorio

Da sinistra a destra:

1. **Logo** dell'applicazione, collegato alla home quando esiste una home.
2. **Nome** dell'applicazione o del programma.
3. Spazio flessibile.
4. **Ingranaggio** con menu a tendina: sostituisce il menu con tre puntini e contiene anche Lingue e Profilo. Non aggiungere una seconda icona separata per bandierina o profilo.
5. Nei desktop Windows/macOS/Linux, dopo l'ingranaggio: **Riduci**, **Allarga/Ripristina** oppure **Full screen**, **Chiudi**.

Nei desktop i controlli devono chiamare le API native reali del wrapper. Allarga/Ripristina alterna lo stato e ripristina le dimensioni precedenti al secondo comando. Nella webapp nascondi Riduci e Chiudi se il browser non li supporta; mostra Full screen solo quando la relativa API è disponibile. Non simulare controlli finestra non disponibili. Su macOS rispetta i controlli nativi a sinistra quando il wrapper li usa: in quel caso non duplicarli a destra.

## Contenuto del menu a ingranaggio

### Profilo e account

- Foto/avatar, se caricata oppure fornita dal profilo Google o Apple; altrimenti iniziali o icona neutra.
- Email dell'account, senza esporla pubblicamente ad altri utenti.
- Abbonamento, soltanto se presente nel progetto: piano, stato, prezzo, rinnovo e gestione/disdetta.
- Cambia password per account email/password; recupero password se la sessione non è recente.
- **Esci dall'account**, con revoca della sessione.
- **Cancella account**, separato da Esci e da Disattiva rinnovo.

La cancellazione apre una finestra di avviso con casella di conferma non preselezionata. Deve ripetere che l'operazione è immediata, definitiva e irreversibile e mostrare la clausola bilingue:

> La cancellazione volontaria dell'account non dà diritto ad alcun rimborso, totale o parziale, dell'abbonamento in corso. / Voluntary account deletion does not entitle you to any full or partial refund of the current subscription.

Per email/password richiedi la **password prima della cancellazione** e verifica nuovamente l'identità sul server; non fidarti di un controllo soltanto nel browser. Per accessi social o passkey, dove non esiste una password dell'app, richiedi una nuova autenticazione del provider quando disponibile e la digitazione esatta di **ELIMINA**. Non salvare, registrare o mostrare la password. Applica la protezione dell'ultimo amministratore e completa revoca di sessioni, passkey e dati secondo `billing-account.md`.

### Lingue

- Voce con **bandierina** che apre il selettore delle **50 lingue** elencate in `i18n.md` e nel catalogo del modello.
- La lingua del sistema operativo/browser, se inclusa nel catalogo, compare **prima in elenco ed è la scelta iniziale predefinita** quando non esiste una preferenza salvata.
- Una scelta esplicita dell'utente prevale sulla lingua di sistema e va conservata; ogni lingua mostra nome nativo e bandierina SVG a colori, anche nella scelta corrente. Usa il selettore personalizzato accessibile descritto in `i18n.md`, senza emoji o opzioni native e senza dipendenze online.
- Aggiorna subito `lang`, direzione LTR/RTL, date e prezzi. Non dichiarare tradotta una lingua che usa soltanto il fallback inglese.

### Temi

Ordine obbligatorio:

1. **Chiaro**
2. **Scuro**
3. **Mobile**
4. Temi colorati SS1: **Scuderia, Royal Gold, Rainbow, Platis Gialos, Maddalena Beach, Green Earth, Emerald, Coffee Break, Blue Topaz, Black & White**.

Il tema Mobile è un tema visivo scuro OLED ad alto contrasto; non cambia da solo il layout o l'ordine dei moduli. Conserva la scelta e usa token semantici, senza colori fissi che impediscano il cambio tema.

### Altre voci

- **Avvio con il sistema: Sì/No**, solo nei wrapper desktop che implementano davvero l'avvio automatico.
- **Versione e aggiornamenti**, con la versione reale e lo stato reale del controllo aggiornamenti.
- **Tutorial iniziale**, riapribile in qualsiasi momento.
- **Aiuto e assistenza**, con chatbot, FAQ e modulo ticket; mai indirizzi email in chiaro.
- Collegamento ad **Apprentice Technology**: https://apprentice.technology.

## Accessibilità e adattamento

- Icona ingranaggio e controlli finestra con nome accessibile, focus da tastiera, stati disabilitati reali e area tocco di almeno 44 px.
- Menu utilizzabile a 390 px senza overflow; sezioni lunghe scorrono dentro il menu senza coprire i contenuti legali.
- Logo e nome restano riconoscibili; su schermi stretti il nome può essere abbreviato visivamente mantenendo il nome completo accessibile.
- Verifica web, Windows, macOS e Linux; se un sistema non è disponibile, dichiara quali controlli non sono stati provati.
