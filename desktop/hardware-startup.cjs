// One startup scan per process; settings and the first snapshot share its result.
function createHardwareStartup({ scanHardware, scanDisks, primeNetwork, collectTelemetry }) {
  let ready;
  return () => {
    ready ??= Promise.allSettled([
      Promise.resolve().then(scanHardware),
      Promise.resolve().then(scanDisks),
      Promise.resolve().then(primeNetwork),
    ]).then(() => collectTelemetry());
    return ready;
  };
}

module.exports = { createHardwareStartup };