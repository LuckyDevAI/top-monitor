# Top Monitor

NUOVO PROGETTO: "TOP MONITOR" (Mega-widget Windows per parametri e valori di Windows 10/11)

Crea un'applicazione completa con interfaccia React moderna (Tailwind, Lucide icons, componenti rifiniti) che funge da Mega-Widget desktop per il monitoraggio di Windows 10 e 11, predisposta per il packaging Electron e corredata di tutta la struttura file desktop e sidecar .NET.

Caratteristiche e Funzionalità richieste:

1. FINESTRA E DESIGN DEL MEGA-WIDGET:
- Finestra compatta, frameless, trascinabile e ridimensionabile sul desktop.
- Bordino sottile personalizzabile con color picker (colore accento configurabile).
- Pulsanti barra del titolo minimi (pallino di stato sensori verde/arancione/grigio, ingranaggio impostazioni, minimizza, chiudi in tray).
- Auto-ridimensionamento in altezza in base ai moduli attivi: l'utente può rimuovere o aggiungere i singoli tile e la griglia si riadatta fluidamente.
- In fondo alla finestra: footer cliccabile con la dicitura "FREE FROM APPRENTICE.TECHNOLOGY" con link a https://apprentice.technology (apertura nel browser predefinito).

2. MODULI TILE CONFIGURABILI (attivabili/disattivabili singolarmente):
- Orologio & Data: ora esatta, data e fusi orari personalizzabili.
- Meteo: previsioni correnti e temperatura con geo-IP automatico o città configurabile (Open-Meteo, zero API key), con gestione offline e retry automatico.
- CPU: percentuale di carico in tempo reale con sparkline/grafico andamento, frequenza e dettagli.
- GPU: percentuale di carico, barra d'uso, VRAM usata/totale, nome scheda video e temperatura GPU.
- RAM: memoria utilizzata rispetto al totale, percentuale e barra dinamica.
- Rete / LAN: velocità di download e upload live (KB/s, MB/s) con sparkline e IP locale.
- Temperature & Ventole: temperature CPU e GPU in gradi centigradi e velocità ventole in RPM (con indicatore stato elevazione/sensori).
- Spazio Dischi: lista dischi fissi (C:, D:, ecc.) con lettera, etichetta, barra occupazione colorata (arancione >=85%, rosso >=95%), GB usati/totali e spazio libero; click su una riga per aprire l'unità in Explorer, pulsante refresh manuale e toggle per includere/escludere dischi USB/SD.
- Temperature Dischi (SMART): lettura temperatura degli SSD/NVMe ogni 5s con toggle dedicato per disattivare le query SMART.
- I/O Dischi: lettura attività di lettura/scrittura in MB/s per disco o totale (Read/Write MB/s) con toggle che attiva/termina il worker dedicato.
- Calendario: visualizzazione prossimi eventi, wizard di configurazione (Nessuno / File .ics / URL ICS con ricorrenze), gestione offline.
- Controlli Stream Deck: pulsanti personalizzabili per controllo multimediale (play/pause, tracce), slider volume master istantaneo (con livello % e mute), e pulsanti configurabili per lanciare applicazioni o URL.

3. IMPOSTAZIONI E LOCALIZZAZIONE:
- Pannello impostazioni a comparsa o modale:
  - Toggle per ciascun modulo con effetto immediato sul layout.
  - Selettore colore del bordino/accento.
  - Checkbox per Sensori Hardware avanzati (richiede admin/UAC), Avvio sensori senza UAC (attività pianificata), Temperature dischi (SMART), Dischi USB/SD e I/O Dischi.
  - Avvio automatico con Windows e minimizzazione nel System Tray.
  - Selettore lingua multilingua (Italiano / Inglese).
- Wizard al primo avvio per la scelta del calendario e preferenze principali.

4. COMPATIBILITÀ BROWSER & ELECTRON:
- Nel frontend React, includere un adapter `window.xc` trasparente:
  - In ambiente browser/Lovable (dove `window.xc` non è iniettato da Electron), simulare in modo realistico e dinamico tutti i dati hardware (CPU, GPU, RAM, rete, temperature, dischi, meteo, volume) permettendo di testare interattivamente ogni modulo, slider e impostazione.
  - In ambiente Electron reale, collegarsi direttamente alle API fornite da `preload.js` tramite `window.xc`.
- Includere nel repository o nella documentazione/cartella i file completi di integrazione per Electron e sidecar C#:
  - `package.json` configurato con Electron 33, electron-store, systeminformation, node-ical, electron-builder (NSIS installer e portable).
  - `main.js` con gestione finestra frameless, tray icon, polling dinamico (1s visibile, 10s in tray), spegnimento pulito, worker PowerShell per dischi e I/O.
  - `preload.js` con isolamento contesto e canali IPC sicuri.
  - `sensors.js` con gestione token AppData e avvio elevato del sidecar.
  - `sidecar/` con `XC.Sensors.csproj` (.NET 8 Windows x64, LibreHardwareMonitorLib 0.9.6, NAudio 2.2.1), `app.manifest` (requireAdministrator) e `Program.cs` completo con server HTTP loopback protetto da token, endpoint per sensori, volume, tasti, task scheduler e `/config`.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://top-monitor.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e03cf778-f7dd-4016-9c71-7019b40f6101).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
