/** Non-blocking periodic cache. Failed scans keep the last verified reading. */
function createSlowSensorCache(read, interval = 5000, now = Date.now) {
 let value;
 let pending = null;
 let lastStart = -Infinity;
 const refresh = () => {
  if (pending) return pending;
  lastStart = now();
  pending = Promise.resolve().then(read).then(next => { value = next; return value; }).finally(() => { pending = null; });
  return pending;
 };
 return {
  async get() {
   if (value === undefined) return refresh();
   if (now() - lastStart >= interval) void refresh().catch(() => {});
   return value;
  },
 };
}
module.exports = { createSlowSensorCache };