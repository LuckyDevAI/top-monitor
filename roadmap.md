# Roadmap TOP MONITOR

- [x] Fix telemetria nativa Windows 1.0.2 con rilevamento ogni 5 secondi (GPU reale, I/O dischi indipendente dalla lingua, tipo fisico dischi NVMe/SATA/SSD/HDD e temperature quando disponibili)
- [x] Aggiungere test automatici per parsing GPU, I/O dischi e dischi fisici Windows e verificare UI + pacchetto ZIP Windows 1.0.2

- [x] Preparare il pacchetto Windows x64 1.0.1: ZIP integro, interfaccia inclusa e Speed Test verificati; 12 test rete superati; esecuzione Windows e scheda del PC non verificabili qui, limiti delle letture documentati nel pacchetto

- [x] Riprogettare Rete/LAN nel modulo quadrato con grafico più ampio, griglia, DL/UL distinti e nome completo in basso
- [x] Aggiungere Speed Test esterno e distinguere dati simulati web dal rilevamento desktop
- [x] Verificare grafico, Speed Test e ingombri a 320, 514 e 1280 px; 24 test e 10 scenari di traffico controllati superati; pacchetti desktop non rigenerati

- [x] Rimuovere IP e mostrare solo in basso il nome completo della LAN attiva, con rilevamento desktop e anteprima Realtek; prove con contatori simulati, verifica hardware sul PC non disponibile
- [x] Applicare e verificare scala rete con gradini 5, 50 e 500 MB/s e livelli Gb/s; 22 test e 10 scenari browser verificati

- [x] Scelta libera delle città per i fusi orari con ricerca e ultime 8 città memorizzate; scelta e riapertura verificate

- [x] Ridurre tutti i moduli al 33%–50% di ingombro
- [x] Rendere TOP MONITOR ridimensionabile su tutti e 4 i lati (DX, SX, ALTO, BASSO) e 4 angoli con adattamento automatico dei moduli
- [x] Unire Spazio Dischi e Temperature Dischi (SMART) in un solo modulo
- [x] Aggiungere il collegamento al Calendario
- [x] Unire RAM e GPU in un solo modulo
- [x] Mostrare tipo disco e temperatura SMART sulla riga di ogni disco fisso, a sinistra dello spazio libero
- [x] Layout moduli a 2 misure (1 Quadrato e 2 Quadrati / Doppio Quadrato) con griglia adattiva
- [x] Cambiare la scritta del footer in "FREE FOR YOU APPRENTICE.TECHNOLOGY"
- [x] Verificare il layout finale in browser, test automatici e commit finale
- [x] Togliere il titolo dai moduli aperti, lasciando solo la freccia giu
- [x] Ripristinare i titoli nei moduli aperti, escluso Orologio Rotondo
- [x] Allargare l'Orologio Rotondo il più possibile (ora entro il modulo quadrato richiesto)
- [x] Spostamento libero dei moduli con cronologia delle ultime 10 posizioni e comando `< layout >` nel footer
- [x] Orologio Rotondo senza titolo, quadrante massimo dentro un singolo modulo quadrato
- [x] Verificare trascinamento, cronologia persistente e orologio quadrato su desktop e schermo stretto
- [x] Aggiungere il pulsante "Esegui" (`Win+R`) nei Controlli Stream Deck (web + launcher nativo Windows)
- [x] Personalizzare i modelli hardware mostrati nella simulazione web dalle Impostazioni
- [x] Integrare Guida rapida all'avvio, FAQ IT/EN (con clausola cancellazione senza rimborso), modulo contatti protetto su Lovable Cloud (`support_tickets`) e chatbot AI con conversazioni multiple salvate su database Cloud (`/support/$threadId`)
- [x] Rilevare automaticamente l'hardware del dispositivo al primo avvio (desktop Windows nativo + browser WebGL/hardwareConcurrency/deviceMemory con pulsante di rilevamento in Impostazioni)

- [x] Unificare CPU/GPU/RAM in modulo doppio e mostrare GHz riportati dai sensori, senza valori web inventati.
- [x] Verificare migrazione layout, frequenze, modulo adattivo e test: 48 test; browser grande/stretto, riduzione/riapertura e frequenze desktop con letture di prova. Rilevamento sul PC Windows non verificato; pacchetti desktop non rigenerati in questa richiesta.
