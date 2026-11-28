using System.Diagnostics;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using LibreHardwareMonitor.Hardware;
using NAudio.CoreAudioApi;

namespace XC.Sensors;

internal static class Program
{
    private const int Port = 47821;
    private const string TaskName = "TopMonitorSensors";
    private const byte VkMediaNextTrack = 0xB0;
    private const byte VkMediaPrevTrack = 0xB1;
    private const byte VkMediaPlayPause = 0xB3;
    private const uint KeyEventFKeyUp = 0x0002;

    [DllImport("user32.dll", SetLastError = true)]
    private static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

    private static readonly object HardwareLock = new();
    private static Computer? _computer;
    private static bool _smartEnabled = true;
    private static bool _hardwareEnabled = true;
    private static string _authToken = string.Empty;
    private static readonly CancellationTokenSource Cts = new();

    public static async Task Main()
    {
        _authToken = LoadToken();
        InitComputer();

        using var listener = new HttpListener();
        listener.Prefixes.Add($"http://127.0.0.1:{Port}/");
        listener.Start();

        Console.CancelKeyPress += (_, e) =>
        {
            e.Cancel = true;
            Cts.Cancel();
        };

        try
        {
            while (!Cts.IsCancellationRequested)
            {
                var ctxTask = listener.GetContextAsync();
                var completed = await Task.WhenAny(ctxTask, Task.Delay(Timeout.Infinite, Cts.Token));
                if (completed != ctxTask) break;
                var ctx = await ctxTask;
                _ = Task.Run(() => HandleRequestAsync(ctx));
            }
        }
        catch (OperationCanceledException) { }
        finally
        {
            listener.Stop();
            lock (HardwareLock)
            {
                _computer?.Close();
            }
        }
    }

    private static string LoadToken()
    {
        var appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
        var tokenFile = Path.Combine(appData, "TopMonitor", "sensor.token");
        if (!File.Exists(tokenFile))
        {
            Directory.CreateDirectory(Path.GetDirectoryName(tokenFile)!);
            var generated = Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();
            File.WriteAllText(tokenFile, generated);
            return generated;
        }
        return File.ReadAllText(tokenFile).Trim();
    }

    private static void InitComputer()
    {
        lock (HardwareLock)
        {
            _computer?.Close();
            _computer = new Computer
            {
                IsCpuEnabled = _hardwareEnabled,
                IsGpuEnabled = _hardwareEnabled,
                IsMotherboardEnabled = _hardwareEnabled,
                IsControllerEnabled = _hardwareEnabled,
                IsStorageEnabled = _hardwareEnabled && _smartEnabled,
            };
            _computer.Open();
        }
    }

    private static async Task HandleRequestAsync(HttpListenerContext ctx)
    {
        var req = ctx.Request;
        var res = ctx.Response;
        res.ContentType = "application/json; charset=utf-8";

        var suppliedToken = req.Headers["X-XC-Token"] ?? string.Empty;
        if (!string.Equals(suppliedToken, _authToken, StringComparison.Ordinal))
        {
            await WriteJsonAsync(res, 401, new { ok = false, error = "Unauthorized" });
            return;
        }

        var path = (req.Url?.AbsolutePath ?? "/").TrimEnd('/').ToLowerInvariant();
        try
        {
            switch ($"{req.HttpMethod.ToUpperInvariant()} {path}")
            {
                case "GET /health":
                    await WriteJsonAsync(res, 200, new { ok = true, smartEnabled = _smartEnabled, hardwareEnabled = _hardwareEnabled });
                    break;

                case "GET /sensors":
                    await WriteJsonAsync(res, 200, ReadHardwareSensors());
                    break;

                case "GET /smart":
                    await WriteJsonAsync(res, 200, new { drives = _smartEnabled ? ReadSmartTemps() : Array.Empty<object>() });
                    break;

                case "GET /volume":
                    await WriteJsonAsync(res, 200, ReadMasterVolume());
                    break;

                case "POST /volume":
                {
                    var body = await ReadJsonBodyAsync(req);
                    var vol = body.TryGetProperty("volume", out var vProp) ? vProp.GetInt32() : 50;
                    var muted = body.TryGetProperty("muted", out var mProp) && mProp.GetBoolean();
                    await WriteJsonAsync(res, 200, SetMasterVolume(vol, muted));
                    break;
                }

                case "POST /media":
                {
                    var body = await ReadJsonBodyAsync(req);
                    var action = body.TryGetProperty("action", out var aProp) ? aProp.GetString() : "playPause";
                    SendMediaKey(action ?? "playPause");
                    await WriteJsonAsync(res, 200, new { ok = true, playing = true });
                    break;
                }

                case "POST /task-scheduler":
                {
                    var body = await ReadJsonBodyAsync(req);
                    var action = body.TryGetProperty("action", out var aProp) ? aProp.GetString() : "status";
                    var exePath = body.TryGetProperty("exePath", out var eProp) ? eProp.GetString() : Environment.ProcessPath;
                    var ok = ManageScheduledTask(action ?? "status", exePath ?? string.Empty);
                    await WriteJsonAsync(res, 200, new { ok });
                    break;
                }

                case "POST /config":
                {
                    var body = await ReadJsonBodyAsync(req);
                    if (body.TryGetProperty("smartEnabled", out var sProp)) _smartEnabled = sProp.GetBoolean();
                    if (body.TryGetProperty("hardwareEnabled", out var hProp)) _hardwareEnabled = hProp.GetBoolean();
                    InitComputer();
                    await WriteJsonAsync(res, 200, new { ok = true, smartEnabled = _smartEnabled, hardwareEnabled = _hardwareEnabled });
                    break;
                }

                case "POST /shutdown":
                    await WriteJsonAsync(res, 200, new { ok = true });
                    Cts.Cancel();
                    break;

                default:
                    await WriteJsonAsync(res, 404, new { ok = false, error = "Not found" });
                    break;
            }
        }
        catch (Exception ex)
        {
            await WriteJsonAsync(res, 500, new { ok = false, error = ex.Message });
        }
    }

    private static object ReadHardwareSensors()
    {
        double? cpuTemp = null;
        double? gpuTemp = null;
        double? gpuLoad = null;
        var fans = new List<object>();

        lock (HardwareLock)
        {
            if (_computer == null || !_hardwareEnabled)
            {
                return new { cpuTempC = (int?)null, gpuTempC = (int?)null, gpuLoad = (int?)null, fans };
            }

            foreach (var hw in _computer.Hardware)
            {
                hw.Update();
                foreach (var sub in hw.SubHardware) sub.Update();

                var allSensors = hw.Sensors.Concat(hw.SubHardware.SelectMany(s => s.Sensors));
                foreach (var sensor in allSensors)
                {
                    if (!sensor.Value.HasValue) continue;
                    if (hw.HardwareType == HardwareType.Cpu && sensor.SensorType == SensorType.Temperature && cpuTemp == null)
                    {
                        if (sensor.Name.Contains("Package", StringComparison.OrdinalIgnoreCase) ||
                            sensor.Name.Contains("Tctl", StringComparison.OrdinalIgnoreCase) ||
                            sensor.Name.Contains("Core", StringComparison.OrdinalIgnoreCase))
                        {
                            cpuTemp = sensor.Value.Value;
                        }
                    }
                    else if ((hw.HardwareType == HardwareType.GpuNvidia || hw.HardwareType == HardwareType.GpuAmd || hw.HardwareType == HardwareType.GpuIntel))
                    {
                        if (sensor.SensorType == SensorType.Temperature && gpuTemp == null) gpuTemp = sensor.Value.Value;
                        if (sensor.SensorType == SensorType.Load && sensor.Name.Contains("Core", StringComparison.OrdinalIgnoreCase)) gpuLoad = sensor.Value.Value;
                    }

                    if (sensor.SensorType == SensorType.Fan && sensor.Value.Value > 0)
                    {
                        fans.Add(new { label = sensor.Name, rpm = (int)Math.Round(sensor.Value.Value) });
                    }
                }
            }
        }

        return new
        {
            cpuTempC = cpuTemp.HasValue ? (int)Math.Round(cpuTemp.Value) : (int?)null,
            gpuTempC = gpuTemp.HasValue ? (int)Math.Round(gpuTemp.Value) : (int?)null,
            gpuLoad = gpuLoad.HasValue ? (int)Math.Round(gpuLoad.Value) : (int?)null,
            fans = fans.Take(6).ToArray(),
        };
    }

    private static object[] ReadSmartTemps()
    {
        var drives = new List<object>();
        lock (HardwareLock)
        {
            if (_computer == null) return Array.Empty<object>();
            int idx = 0;
            foreach (var hw in _computer.Hardware.Where(h => h.HardwareType == HardwareType.Storage))
            {
                hw.Update();
                var tempSensor = hw.Sensors.FirstOrDefault(s => s.SensorType == SensorType.Temperature && s.Value.HasValue);
                if (tempSensor?.Value is null) continue;
                var temp = (int)Math.Round(tempSensor.Value.Value);
                drives.Add(new
                {
                    id = $"disk-{idx++}",
                    name = hw.Name,
                    bus = hw.Name.Contains("NVMe", StringComparison.OrdinalIgnoreCase) ? "NVMe" : "SATA",
                    tempC = temp,
                    health = temp >= 60 ? "WARN" : "OK",
                });
            }
        }
        return drives.ToArray();
    }

    private static object ReadMasterVolume()
    {
        using var enumerator = new MMDeviceEnumerator();
        using var device = enumerator.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
        return new
        {
            volume = (int)Math.Round(device.AudioEndpointVolume.MasterVolumeLevelScalar * 100f),
            muted = device.AudioEndpointVolume.Mute,
        };
    }

    private static object SetMasterVolume(int volume, bool muted)
    {
        var clamped = Math.Clamp(volume, 0, 100);
        using var enumerator = new MMDeviceEnumerator();
        using var device = enumerator.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia);
        device.AudioEndpointVolume.MasterVolumeLevelScalar = clamped / 100f;
        device.AudioEndpointVolume.Mute = muted;
        return new { volume = clamped, muted };
    }

    private static void SendMediaKey(string action)
    {
        var vk = action switch
        {
            "prev" => VkMediaPrevTrack,
            "next" => VkMediaNextTrack,
            _ => VkMediaPlayPause,
        };
        keybd_event(vk, 0, 0, UIntPtr.Zero);
        keybd_event(vk, 0, KeyEventFKeyUp, UIntPtr.Zero);
    }

    private static bool ManageScheduledTask(string action, string exePath)
    {
        var args = action switch
        {
            "install" => $"/Create /F /RL HIGHEST /SC ONLOGON /TN \"{TaskName}\" /TR \"\\\"{exePath}\\\"\"",
            "remove" => $"/Delete /F /TN \"{TaskName}\"",
            _ => $"/Query /TN \"{TaskName}\"",
        };
        using var proc = Process.Start(new ProcessStartInfo("schtasks.exe", args)
        {
            CreateNoWindow = true,
            UseShellExecute = false,
        });
        proc?.WaitForExit(5000);
        return proc?.ExitCode == 0;
    }

    private static async Task<JsonElement> ReadJsonBodyAsync(HttpListenerRequest req)
    {
        using var reader = new StreamReader(req.InputStream, req.ContentEncoding ?? Encoding.UTF8);
        var raw = await reader.ReadToEndAsync();
        if (string.IsNullOrWhiteSpace(raw)) return JsonDocument.Parse("{}").RootElement;
        return JsonDocument.Parse(raw).RootElement;
    }

    private static async Task WriteJsonAsync(HttpListenerResponse res, int statusCode, object payload)
    {
        res.StatusCode = statusCode;
        var json = JsonSerializer.Serialize(payload);
        var bytes = Encoding.UTF8.GetBytes(json);
        res.ContentLength64 = bytes.Length;
        await res.OutputStream.WriteAsync(bytes);
        res.Close();
    }
}