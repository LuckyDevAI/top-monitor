const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("xc", {
  isElectron: true,
  scanHardwarePrivacy: () => ipcRenderer.invoke("xc:privacy-scan"),
  platform: process.platform,
  toggleMaximize: () => ipcRenderer.invoke("xc:window-maximize"),
  getSettings: () => ipcRenderer.invoke("xc:get-settings"),
  saveSettings: (patch) => ipcRenderer.invoke("xc:save-settings", patch),
  getTelemetry: () => ipcRenderer.invoke("xc:get-telemetry"),
  onTelemetry: (callback) => {
    let active = true;
    const handler = (_event, snapshot) => {
      if (active) callback(snapshot);
    };
    ipcRenderer.on("xc:telemetry", handler);
    ipcRenderer.invoke("xc:get-telemetry").then((snapshot) => {
      if (active && snapshot) callback(snapshot);
    }).catch(() => {});
    return () => {
      active = false;
      ipcRenderer.removeListener("xc:telemetry", handler);
    };
  },
  refreshDisks: () => ipcRenderer.invoke("xc:refresh-disks"),
  openDrive: (letter) => ipcRenderer.invoke("xc:open-drive", letter),
  setVolume: (volume) => ipcRenderer.invoke("xc:set-volume", volume),
  toggleMute: () => ipcRenderer.invoke("xc:toggle-mute"),
  mediaControl: (action) => ipcRenderer.invoke("xc:media-control", action),
  launchTarget: (kind, target) => ipcRenderer.invoke("xc:launch-target", { kind, target }),
  openExternal: (url) => ipcRenderer.invoke("xc:open-external", url),
  minimizeWindow: () => ipcRenderer.invoke("xc:window-minimize"),
  closeToTray: () => ipcRenderer.invoke("xc:window-tray"),
  setAllDesktops: (enabled) => ipcRenderer.invoke("xc:set-all-desktops", enabled === true),
  resizeHeight: (height) => ipcRenderer.invoke("xc:window-resize-height", height),
  resizeWidth: (width, temporary) => ipcRenderer.invoke("xc:window-resize-width", width, temporary),
  requestSensorElevation: () => ipcRenderer.invoke("xc:sensors-elevate"),
  setTaskScheduler: (enabled) => ipcRenderer.invoke("xc:sensors-task-scheduler", enabled),
  fetchCalendarUrl: (url) => ipcRenderer.invoke("xc:calendar-fetch-url", url),
});