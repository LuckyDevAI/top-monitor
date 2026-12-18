# Roadmap TOP MONITOR

- [x] Menu: temi e layout aperti, una voce per riga; verificati a 1280/501 px, selezione tema persistente e fondo raggiungibile.
- [x] Desktop 1.0.16: quattro archivi ricompilati con il menu aggiornato; contenuto, versioni e SHA-256 dei download verificati, 164 test superati. Download permanenti aggiornati, disponibilità pubblica attende pubblicazione; avvio nativo non verificato.

- [x] Impostazioni in un unico pannello scorrevole: sei sezioni sempre aperte, senza fisarmoniche e separate da linee orizzontali. Verificate a 1280/434 px, con 13 temi, fondo raggiungibile e nessuno scorrimento orizzontale; 11 test OMNI superati. Pacchetti desktop non ricompilati per questa modifica.

- [x] Desktop 1.0.15: quattro pacchetti compilati con barre semaforo CPU/GPU/RAM e barre rosse Rete; 164 test superati, contenuto e download verificati con confronto integrale e SHA-256. Grafici provati anche dal bundle desktop nel browser. Download permanenti attendono pubblicazione; avvio nativo sui sistemi reali non verificato.

- [x] Rete 1×1: storico a barre verticali e misurazioni dentro il grafico. Verificati 100×100 px nel default e nella colonna singola, proporzioni nella riga singola a 1280/501 px; 159 test superati. Pacchetti desktop non ricompilati per questa modifica.

- [x] Desktop 1.0.14: Windows senza pulsante taskbar e avvio automatico alla prima esecuzione, rispettando le scelte salvate. 158 test superati; quattro pacchetti ricompilati, contenuto e SHA-256 verificati dopo il caricamento; download e versione verificati in anteprima. Disponibilità pubblica attende pubblicazione; avvio nativo attende prova sui sistemi reali.
- [ ] Installer Windows .exe con avvio al login: attende un ambiente di packaging Windows compatibile; qui vengono prodotti archivi portabili, non installer.

- [x] Menu «Altri sensori» verso l’alto: apertura, frecce alternate, chiusura, riattivazione e scomparsa verificati a 1280/433 px e nei due preset singoli. 148 test superati. Quattro pacchetti 1.0.13 ricompilati, contenuto e SHA-256 verificati dopo il caricamento; disponibilità pubblica attende pubblicazione, avvio nativo attende prova sui sistemi reali.

- [x] Sei layout fissi: Verticale 1 Colonna e Orizzontale 1 Riga ripristinano i sensori della schermata del 16/12; la riga si adatta allo spazio utile del monitor. Verificati misure, persistenza, prima installazione invariata e viste a 1280/452 px; 146 test superati. Controlli desktop provati con finestre simulate, non su monitor fisici.
- [x] Bandierine SVG: selettore personalizzato delle 50 lingue e aggiornamento della stessa skill OMNI. Verificati SVG locali, lingua di sistema in cima, selezione, tastiera, salvataggio e vista a 390 px; 136 test progetto e 22 test skill superati. Non provato su sistemi desktop reali.

- [x] Header OMNI: ingranaggio con sei sezioni numerate; temi e lingua persistenti; layout SS1 preservato. Verificati menu a 1280 e 390 px, profilo autenticato e rifiuto di password errata. 136 test superati, build OK.
- [x] Controlli finestra: nel browser solo Fullscreen disponibile; nei due wrapper Allarga/Ripristina con controllo del main frame. Azioni testate con finestre simulate, non su sistemi desktop reali.
- [x] Distribuzione 1.0.12: quattro archivi Windows/macOS ARM/macOS Intel/Linux ricompilati con header OMNI, bandierine, sei layout fissi e adattamento al monitor; impronte SHA-256 verificate dopo il caricamento. Avvio non provato su sistemi desktop reali; app non firmate.
- [ ] Pubblicazione dell’header sul sito pubblico: attende il comando di pubblicazione dell’utente.
- [ ] Integrazione nella pagina Apprentice Technology: attende una richiesta nel suo progetto, qui accessibile solo in lettura.
- [ ] Conferma letture hardware e scorciatoie desktop reali: attende prova dell’utente su Windows, macOS e Linux.

## Limiti dichiarati
- Catalogo di 50 lingue selezionabili, lingua di sistema in cima e data principale localizzata; testi completi solo IT/EN, fallback inglese esplicito per le altre lingue.
- Il monitor resta gratuito senza account. Gestione account Cloud tramite Centro Assistenza; nessun nuovo pagamento o ruolo amministrativo introdotto.
- Avatar esistente mostrato nel profilo web; caricamento foto e riautenticazione diretta dei provider social non aggiunti. Per account social senza password si usa il recupero per impostarne una.
- Il recupero password è collegato al relativo evento di autenticazione; consegna email e cambio/eliminazione riusciti non verificati con credenziali reali. Verificato il rifiuto sicuro di password errata.
