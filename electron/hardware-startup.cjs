// One startup scan per process; settings and the first snapshot share its result.
function createHardwareStartup({ scanHardware, scanDisks, primeNetwork, collectTelemetry, onError }) {
  let ready;
  return () => {
    ready ??= Promise.allSettled([
      Promise.resolve().then(scanHardware),
      Promise.resolve().then(scanDisks),
      Promise.resolve().then(primeNetwork),
    ]).then(() => collectTelemetry()).catch((error) => {
      // A failed final sample must not poison all later settings requests.
      onError?.(error);
      ready = undefined;
      return undefined;
    });
    return ready;
  };
}

module.exports = { createHardwareStartup };