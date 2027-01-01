# Roadmap TOP MONITOR

- [x] Calendario mensile: cambio mese/anno automatico, mantenimento del mese sfogliato e aggiornamento al ritorno nella finestra; tre scenari provati nel browser, quattro test dedicati e 216 test complessivi superati. Desktop 1.0.31 non ricompilati per questa modifica.

- [x] Desktop 1.0.31: cinque pacchetti ricompilati con «Cerca aggiornamento» collegato alle release GitHub. Quattro bundle verificati, cinque download riscaricati con SHA-256 identici. Firma e avvio sui computer reali restano da verificare.
- [x] Desktop 1.0.30: cinque pacchetti ricompilati con grafici in stile Windows, area semitrasparente e griglia rossa sottile. Quattro bundle verificati, cinque download riscaricati con SHA-256 identici; grafici 100×100, due tracce Rete, temi e ricaricamento provati nell’interfaccia compilata con meteo controllato. 211 test e due test installer superati; catalogo e cinque redirect aggiornati e verificati. Attendono pubblicazione, firma e avvio su computer reali.

- [x] Desktop 1.0.29: cinque pacchetti ricompilati con grafici a linea e aggiornamento Windows tramite Setup. Quattro bundle verificati, cinque download riscaricati con SHA-256 identici; grafici 100×100, due tracce Rete, temi e ricaricamento provati nel programma compilato. 211 test e due test installer superati. Catalogo aggiornato; attendono pubblicazione, firma e avvio su PC reali.

- [x] CPU/GPU/RAM e Rete: linee a picchi su griglia con semaforo, download continuo e upload tratteggiato, senza modificare letture o dimensioni. 211 test superati; quattro moduli 100×100 e temi chiaro/scuro verificati in anteprima. I pacchetti desktop 1.0.28 attendono ricompilazione.

- [x] Aggiornamento Windows su Setup: il controllo versioni resta sull’host permanente; su Windows il pulsante Scarica della notifica apre direttamente il Setup (.exe), mentre gli altri sistemi continuano ad aprire Apprentice. Guida e chatbot aggiornati; test dedicati aggiunti. I pacchetti desktop 1.0.28 attendono ricompilazione.

- [x] Desktop 1.0.28: Windows installer/ZIP, macOS Apple Silicon/Intel e Linux ricompilati con default SS1, menu dentro il display, PDF privacy e tema chiaro aggiornato. Quattro bundle verificati, cinque download riscaricati con dimensioni e SHA-256 identici; SS1, menu a quattro larghezze, colori e download PDF provati nell’interfaccia compilata. 209 test e due test installer superati. Catalogo aggiornato; attendono pubblicazione, firma e prove sui computer reali.

- [x] Impostazioni dentro la finestra: apertura controllata a 1280/457/200/114 px. Ripristino posizione e larghezza nei due desktop verificato tramite test dei comandi nativi, anche su monitor con coordinate negative; inclusa nei desktop 1.0.28, prova su PC reale ancora necessaria.
- [x] Default SS1: nove moduli in una colonna, fusi UTC/San Francisco/Macao/New York conservati, nessuna sovrascrittura delle scelte salvate. Browser e due desktop allineati; primo avvio e ricaricamento verificati. Preset a traccia singola precedenti conservati.

- [x] Scarica PDF di Controlla Privacy: rapporto locale dopo scansione, data, esiti e limiti, senza identificativi sensibili. Download reale e contenuto PDF verificati nel browser; inclusa nei desktop 1.0.28.
- [x] Tema chiaro: sfondo del grafico Rete bianco come CPU/GPU/RAM e titoli dei sensori neri in grassetto. Colori e peso dei titoli verificati nel browser, area esterna scura preservata. Inclusa nei desktop 1.0.28.

- [x] Tema chiaro con area attorno ai sensori scura e modulo RETE coerente: barre a semaforo come CPU/GPU/RAM, pulsante Speed rimosso e grafico più alto. 203 test superati; anteprima provata nel browser in tema chiaro.

- [x] Desktop 1.0.27: cinque pacchetti ricompilati con assistenza sul dominio pubblico e Scarica desktop/Aggiorna verso Apprentice. Quattro archivi verificati; cinque download riscaricati con dimensioni e SHA-256 identici. Comandi provati nel bundle compilato, 202 test e due test installer superati. Attendono pubblicazione, firma e prove sui computer reali.

- [x] «Scarica desktop» apre la stessa pagina Apprentice di Aggiorna e chiude il menu. Modifica inclusa nei pacchetti 1.0.27; la pagina Apprentice attende la correzione del proprio link nel relativo progetto.

- [x] Release automatiche su GitHub: compilazione dei cinque pacchetti a ogni nuova versione o tag vX.Y.Z, senza credenziali salvate. Script di compilazione riprovato qui; la prima esecuzione su GitHub attende il collegamento del repository.
- [x] Assistenza desktop migrata a top-monitor.lovable.app: aggiornati intercettazione dei link, redirect locali e apertura esterna. Il controllo versioni resta sull’host permanente; Aggiorna apre la pagina Apprentice. Modifiche incluse nei pacchetti 1.0.27; le copie installate richiedono un nuovo download.

- [x] Desktop 1.0.26: Windows installer/ZIP, macOS Apple Silicon/Intel e Linux ricompilati con calendario senza «Settimana n°», giorni più grandi, menu Impostazioni a chiusura automatica, tema chiaro bianco e unico interruttore Scuro/Chiaro. Quattro bundle verificati, cinque download riscaricati senza sottodominio con dimensioni e SHA-256 identici; calendario e temi provati nel bundle compilato. 201 test e due test installer superati. Attendono pubblicazione, firma e prove sui computer reali.

- [x] Calendario mensile senza la riga «Settimana n°» e con giorni leggermente più grandi; menu Impostazioni che si chiude dopo ogni scelta (tema, lingua, layout, interruttori); tema chiaro con sfondi tutti bianchi e nessun gradiente grigio; Temi ridotti a un solo interruttore Scuro/Chiaro con ritorno a Scuro per i temi salvati da versioni precedenti. 201 test superati; calendario, chiusura del menu dopo tema/lingua/layout e tema chiaro provati nel browser. Modifiche incluse nei pacchetti desktop 1.0.26.

- [x] Desktop 1.0.25: UTC, San Francisco, Macao e New York predefiniti in ordine 2×2 in browser e nei due wrapper, senza sovrascrivere fusi salvati. Orari della foto, primo avvio e ricaricamento provati anche nell’interfaccia compilata; quattro bundle e cinque download riscaricati con dimensioni e SHA-256 identici, catalogo e redirect verificati. 200 test e due test installer superati. Windows installer/ZIP, macOS Apple Silicon/Intel e Linux pronti; attendono pubblicazione, firma e prove sui computer reali.

- [x] Desktop 1.0.24: Windows installer/ZIP, macOS Apple Silicon/Intel e Linux ricompilati con il nuovo avvio a una colonna e chiusura automatica di Altri sensori. Contenuto dei quattro bundle, primo avvio, ricaricamento e scelte salvate verificati; cinque download riscaricati con dimensioni e SHA-256 identici, catalogo e redirect senza cache provati. 200 test e due test installer superati. Attende pubblicazione e prove sui computer reali; sottodominio conservato.

- [x] Configurazione iniziale foto 26/12: una colonna con Meteo, CPU, GPU, RAM, Rete, Calendario mensile e Ora; altri sensori inattivi. Allineati browser e due wrapper; primo avvio, ricaricamento e scelte salvate provati. Preset a traccia singola precedenti conservati. Inclusa nei pacchetti 1.0.24.

- [x] Desktop 1.0.23: quattro simboli ripristinati anche nell’anteprima; azioni provate nel browser e nel bundle compilato, barra verificata a 114/221/327 px. Windows installer/ZIP, macOS Apple Silicon/Intel e Linux ricompilati; contenuto e cinque download riscaricati con SHA-256 identici, catalogo e redirect verificati. 196 test e due test installer superati. Attende pubblicazione e prove sui computer reali.

- [x] Desktop 1.0.22: barra compatta, quattro comandi 18×22 px con tratto spesso; titolo intero e menu provati a 114/221/327 px e dal bundle compilato. 196 test e due test installer superati; quattro bundle e cinque download riscaricati con SHA-256 identici, catalogo e redirect verificati. Attende pubblicazione e prove sui computer reali.

- [x] Desktop 1.0.21: Aggiorna apre Apprentice, controllo versioni su host permanente; 196 test e due test installer superati. Quattro bundle e cinque download verificati e riscaricati con SHA-256 identici senza sottodominio; azione aggiornamento provata dal bundle compilato. Attende pubblicazione per aggiornare il catalogo pubblico.
- [ ] Pagina download Apprentice: modello locale aggiornato a top-monitor.lovable.app per apertura, iframe e download. Attende applicazione e pubblicazione nel progetto Apprentice; questo progetto non può modificarlo direttamente.

- [x] Windows 1.0.20: porta occupata recuperata su loopback senza toccare l’altro processo; Host e IPC seguono la porta reale. 195 test superati, monitor e ricaricamento provati con 25359 occupata. Installer e ZIP verificati, caricati e riscaricati con SHA-256 identici; pagina e redirect verificati.

- [x] Ripristino avvio Windows 1.0.19: pagina locale sulla stessa origine, sensori non bloccanti e recupero letture; 192 test superati. Bundle provato con server SSR guasto e ricaricamento; installer e ZIP caricati, riscaricati e SHA-256 identici; pagina e redirect verificati.
- [ ] Conferma avvio Windows 1.0.20 sul PC dell’utente: attende nuovo pacchetto; pacchetti non firmati.

- [x] Menu Impostazioni e Altri sensori entrambi a 190 px: misure e apertura verso l’alto provate a 1280, 539 e 200 px; allargamento temporaneo desktop a 200 px con ripristino.
- [x] Modulo Controlla Privacy 100×100, attivabile da Altri sensori: rapporto su richiesta, limiti browser e semaforo provati; stati nativi protetti da verifica della finestra e origine, senza invio al cloud o modifica dei permessi.
- [ ] Scansione privacy sui PC reali: attende sistemi Windows/macOS/Linux dell’utente; stati non disponibili restano gialli.

- [x] Last layout con cinque date/ore senza numerazione: selezione della cronologia e temi verificati.
- [x] Temi a tendina compatta con 13 anteprime e persistenza; impostazioni leggibili a colonna singola, allargamento e ripristino provati con finestra nativa simulata.
- [x] Calendario mensile indipendente 100×100 con data, settimana ISO e cambio mese. Attivabile da Altri sensori; Agenda e ordine iniziale preservati.
- [x] Sensori: CPU/RAM/Rete ogni secondo, temperature/dischi ogni 5 secondi; Stato ogni 60 secondi. Scansioni lente e rete non bloccano i campioni successivi; 175 test superati, hardware reale da verificare.
- [x] Desktop 1.0.18: Controlla Privacy e menu a 190 px inclusi e verificati nei quattro bundle; cinque file caricati e riscaricati con SHA-256 identici. Pacchetti: quattro archivi e installer Windows con destinazione, avvio al login, disinstallazione non ricorsiva e ZIP mantenuto. Due test installer, compilazione NSIS, contenuto dei pacchetti e dell’installer, CRC e SHA-256 dei cinque download verificati; interfaccia provata anche dal bundle Linux.
- [ ] Firma e prova d’avvio reale: attendono certificati e sistemi Windows/macOS/Linux, non disponibili qui.
- [ ] Disponibilità pubblica dei nuovi download: attende pubblicazione.
- [ ] Integrazione Apprentice Technology: attende richiesta nel relativo progetto.
