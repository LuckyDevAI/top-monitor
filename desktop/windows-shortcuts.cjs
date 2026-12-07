const { execFile } = require("node:child_process");

// Fixed allowlist only: renderer input is never interpolated into PowerShell.
const SHORTCUTS = Object.freeze({
  "task-view": [0x5b, 0x09], new: [0x11, 0x5b, 0x44],
  previous: [0x11, 0x5b, 0x25], next: [0x11, 0x5b, 0x27],
  "switch-window": [0x12, 0x09], "snap-left": [0x5b, 0x25],
  "snap-right": [0x5b, 0x27], "snap-layouts": [0x5b, 0x5a], settings: null,
});

function shortcutScript(action) {
  if (!Object.hasOwn(SHORTCUTS, action)) return null;
  if (action === "settings") return "Start-Process 'ms-settings:multitasking'";
  const keys = SHORTCUTS[action];
  return `
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public class XCDesktopKeys {
  [StructLayout(LayoutKind.Sequential)] public struct MOUSEINPUT { public int dx, dy; public uint mouseData, dwFlags, time; public UIntPtr extra; }
  [StructLayout(LayoutKind.Sequential)] public struct KEYBDINPUT { public ushort vk, scan; public uint flags, time; public UIntPtr extra; }
  [StructLayout(LayoutKind.Explicit)] public struct UNION { [FieldOffset(0)] public MOUSEINPUT mouse; [FieldOffset(0)] public KEYBDINPUT key; }
  [StructLayout(LayoutKind.Sequential)] public struct INPUT { public uint type; public UNION data; }
  [DllImport("user32.dll", SetLastError=true)] public static extern uint SendInput(uint count, INPUT[] input, int size);
  public static void Send(ushort[] keys) {
    var inputs = new INPUT[keys.Length * 2];
    for (int i=0; i<keys.Length; i++) {
      inputs[i].type = 1; inputs[i].data.key.vk = keys[i];
      int j = keys.Length + i; inputs[j].type = 1;
      inputs[j].data.key.vk = keys[keys.Length - 1 - i]; inputs[j].data.key.flags = 2;
    }
    if (SendInput((uint)inputs.Length, inputs, Marshal.SizeOf(typeof(INPUT))) != inputs.Length)
      throw new Exception("Windows input unavailable");
  }
}
'@
[XCDesktopKeys]::Send([ushort[]]@(${keys.join(",")}))`;
}

let running = false;
async function runDesktopShortcut(action, { platform, window, execute = execFile }) {
  const script = shortcutScript(action);
  if (platform !== "win32" || !script || running) return { ok: false };
  running = true;
  // Minimize first so snapping/switching applies to the last application, not TOP MONITOR.
  const restore = window && !window.isDestroyed() && !window.isMinimized();
  try {
    if (restore) window.minimize();
    return await new Promise((resolve) => {
      execute("powershell.exe", ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", script],
        { windowsHide: true, timeout: 10000 }, (error) => resolve({ ok: !error }));
    });
  } catch { return { ok: false }; }
  finally {
    running = false;
    // Do not steal focus back from the desktop or application's Snap menu.
    if (restore && !window.isDestroyed()) window.showInactive();
  }
}
module.exports = { SHORTCUTS, shortcutScript, runDesktopShortcut };
