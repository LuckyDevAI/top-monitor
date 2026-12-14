# Roadmap TOP MONITOR

- [ ] Ricompilare e verificare Windows 1.0.11, macOS Apple Silicon e Intel (scelta confermata: entrambe) e Linux con le correzioni di sicurezza; pubblicare gli archivi e indicare i download.

- [x] Correzioni sicurezza selezionate: ruoli assistente creabili solo dal server e provenienza verificata nella cronologia; apertura desktop limitata alla finestra attendibile, senza terminale per destinazioni libere. Tre tentativi RLS bloccati, chat reale verificata dopo ricaricamento, 121 test superati; entrambi i finding marcati risolti. Il pacchetto Windows scaricabile non è stato ricompilato.

- [ ] Agenda con autorizzazione Google personale: configurare il client Google, collegarlo al progetto e integrare accesso sicuro online; nessun client disponibile nel workspace e scheda di collegamento non completata dall’utente; integrazione in attesa.
- [x] Riapertura sotto i moduli esistenti in entrambi gli orientamenti: persistenza e assenza di spostamenti verificate a 1280 e 479 px; 109 test superati.
- [x] Validazione iCal in browser e nei due wrapper Windows; cache isolata per sorgente; avviso Google errato e stato di caricamento fallito verificati a schermo.
- [x] Windows 1.0.9 ricompilato, ZIP integro verificato, caricato e scaricato nel browser con SHA-256 corrispondente; attende pubblicazione e prova hardware sul PC Windows.

- [x] Prova onde su GPU, RAM e RETE con attenzione solo giallo/arancio: RETE 1×2 = 100×200 px, download e upload su due righe, scala in alto a sinistra; quadrati 100×100 e 100×200 misurati a 1280 e 479 px, nessun errore di pagina, 98 test superati. Pacchetto Windows non ricompilato.
- [x] Layout SS1 alla prima configurazione (scelte già salvate preservate): ORA, Orologio Rotondo, Meteo e Agenda (1×2) a sinistra; CPU, RAM, GPU, RETE e STATO a destra; pill Temperature & Ventole, I/O Dischi, Dischi & Temp, Controlli Stream Deck e Desktop Virtuali in fondo.

- [x] Prova reversibile onde su GPU, RAM e RETE: scala automatica e direzioni separate, quadrati 100×100 verificati a 1280 e 479 px, nessun errore di pagina, 98 test superati. Pacchetto Windows non ricompilato per questa prova.

- [x] Windows 1.0.5 con Cerca aggiornamento: 86 test, menu e tre esiti verificati nel bundle desktop, ZIP scaricato e integrità confermata.
- [ ] Pubblicare Windows 1.0.5 e confermare il comando sul PC Windows dell’utente; Linux/macOS restano rimandati al 17 dicembre.

- [x] Rilevare CPU, GPU, RAM, rete e dischi prima delle prime impostazioni e letture in entrambi i desktop; test di scansione unica, aggiornamento profilo reale e VRAM non disponibile.
- [x] Preparare Windows 1.0.4, verificare integrità e nuovo download nel browser, aggiornare il collegamento permanente; resta la prova hardware su Windows.

- [x] Separare CPU, GPU e RAM in tre moduli quadrati indipendenti; migrare i layout precedenti senza perdere data e ora.
- [x] Verificare quadrati da 100 px adattivi, chiusura/riapertura indipendente, persistenza, spostamento GPU, orientamenti e schermo stretto; 52 test automatici superati.
- [x] Sostituire il tachimetro LAN con grafico a picchi bianco su fondo rosso scuro e griglia, mantenendo il modulo quadrato adattivo.
- [x] Fondoscala automatico 10 / 50 / 100 Mb/s, 1 / 2,5 / 10 Gb/s, valori DL/UL coerenti in bit/s e Speed Test.
- [x] Verificare sei scale, riduzione dopo uscita dei picchi, Speed Test e schermi 1280, 521 e 320 px; 49 test automatici superati.
- [x] Preparare Windows 1.0.3, verificare ZIP e download reale in anteprima; aggiungere download permanente e integrazione pronta per Apprentice Technology.
- [x] In Verticale i moduli si dispongono di default su 3 colonne (finestra predefinita), con verifica a schermo.
- [x] In Orizzontale i moduli si dispongono di default su 2 righe (prima metà dell'ordine in alto); 58 test superati e verifica a schermo a 1280 e 521 px.
- [x] Pulsante "Default" in mezzo a Verticale e Orizzontale, 3 pulsanti su 1 riga: ripristina moduli, ordine e dimensioni come al primo avvio; 57 test superati e verifica a schermo.
- [ ] Applicare l'integrazione nella pagina Apprentice Technology: richiede il suo progetto, accessibile qui solo in lettura.
- [x] Collegare monitor.apprentice.technology e verificare il monitor pubblico incorporato e interattivo.
- [ ] Pubblicare la pagina download e il collegamento Windows: attende la pubblicazione dell'utente.
- [ ] Conferma delle letture Ethernet reali: richiede esecuzione del nuovo pacchetto su un PC Windows.

- [x] Aggiungere Desktop Virtuali 1x1 con nove pulsanti, scorciatoie Windows e simulazione web.
- [x] Scritta finale gialla RGB 255,255,0 e blu al passaggio del puntatore; verificare a schermo.
- [x] Sfondo del grafico LAN nero come gli altri moduli, con griglia rossa e tracce leggibili; verificare a schermo.
- [ ] Confermare i nove comandi nativi su Windows: inclusi nello ZIP 1.0.4, attende prova su PC reale.

- [x] Correggere e verificare misure esatte: singoli 100×100, Stream Deck 200×100, Dischi & Temp 200×200 in entrambi gli orientamenti.
- [x] Bordo azzurro aderente ai moduli: trascinando la finestra crescono insieme moduli e testi in proporzione (3 colonne in Verticale, 2 righe in Orizzontale), Default riporta a 100×100; 67 test superati e verifica a schermo.
- [x] Nome scheda di rete visibile in massimo 20 caratteri su una riga («Ethernet · PCIe 5GbE»), nome completo nel tooltip; test e verifica a schermo.
- [x] Calendario 1 colonna × 2 righe: avviso Aggiungi calendario senza ICS, agenda di 1, 3 o 7 giorni e soli primi 5 eventi anche su più giorni; 72 test superati e flusso verificato a schermo.
- [x] Scritta finale «FREE FOR YOU • APPRENTICE.TECHNOLOGY» con punto separatore giallo e linee gialle a sinistra e a destra, nel monitor e nella pagina download; verifica a schermo.
- [x] Zero sovrapposizioni e sforamenti: ogni modulo resta confinato nella propria area, Dischi e Stream Deck scorrono internamente; verifica a schermo con cinque/dieci righe disco, da 327 a 800 px, Verticale, Orizzontale e anteprima 521 px; 73 test superati.
- [x] Modulo Dischi ridotto e senza barra laterale: cinque unità intere in 200×200, nomi completi su una riga, scorrimento invisibile; intestazioni di Meteo, I/O e Agenda senza titoli coperti; verifica a schermo 327 e 521 px, 73 test superati.
- [x] Dicitura della scala del grafico LAN (es. «0–50 Mb/s») in alto a sinistra del riquadro, leggibile sul fondo nero; verifica a schermo 327 e 521 px, 73 test superati.
- [x] Voce del menu «Mostra su tutti i desktop virtuali» su due righe con carattere ridotto a 11 px, leggibile per intero in italiano e inglese; verifica a schermo 327 e 521 px.
- [x] Default davvero da 100×100: in anteprima stretta la finestra tiene la sua misura (327 px) invece di allargarsi a tutto lo schermo, trascinamento e Default di nuovo attivi; wrapper desktop aperti a 327 px; 74 test superati e verifica a schermo 521 e 1280 px.
- [x] ORA: quattro fusi aggiuntivi in due righe e due colonne, città sopra l'orario, orario principale più in alto e data gialla; aggiunta e persistenza verificate a 521 e 1280 px nel quadrato 100×100, senza sforamenti; 76 test superati.

- [x] Guida iniziale nel menu; guida, FAQ e istruzioni chatbot condividono spiegazioni dei tre sensori, soglie, azioni e limiti reali. Navigazione e contenuti IT/EN verificati nell’anteprima; 89 test superati.
- [x] 4 layout fissi nel menu (Verticale 2/3 Colonne, Orizzontale 2/3 Righe) sopra i layout salvati: 221 e 327 px in verticale, 2 o 3 righe in orizzontale con finestra più stretta; 92 test superati e verifica a schermo con persistenza.
