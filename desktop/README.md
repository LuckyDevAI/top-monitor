# TOP MONITOR — Packaging Desktop Windows (Electron + Sidecar .NET 8)

Questa cartella contiene l'integrazione desktop completa per Windows 10/11:

- `package.json`: configurato con Electron 33, `electron-store`, `systeminformation`, `node-ical`, `electron-builder` (NSIS installer + Portable).
- `main.js`: finestra frameless auto-ridimensionabile, System Tray, polling dinamico (1s visibile / 10s nel tray), spegnimento pulito, worker PowerShell per dischi e I/O dischi.
- `preload.js`: bridge sicuro `window.xc` con `contextIsolation: true`.
- `sensors.js`: gestione token in `%APPDATA%\TopMonitor\sensor.token`, avvio elevato UAC o tramite attività pianificata (`TopMonitorSensors`).
- `sidecar/`: progetto C# `.NET 8` (`XC.Sensors.csproj`, `app.manifest`, `Program.cs`) con `LibreHardwareMonitorLib 0.9.6`, `NAudio 2.2.1` e server HTTP loopback protetto da token su `127.0.0.1:47821`.

## Build su Windows 10/11

1. Compila l'interfaccia React nella root del progetto e copia la build in `desktop/renderer/`.
2. Compila il sidecar C# (.NET 8 SDK richiesto):
   ```powershell
   cd desktop
   npm install
   npm run build:sidecar
   ```
3. Genera installer NSIS e versione Portable:
   ```powershell
   npm run dist
   ```