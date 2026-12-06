// Run by devicecopy-leave.test.js in its own process. v306 (the audit of 15 Nov 2026, #1): the device copy is written to the browser's database
// 120 ms after a burst of changes (one write for many), and at once when the app is left (the page hidden, or closed: pagehide), so a change
// made just before leaving is never lost to a closed app. A stand-in database counting its writes (devicecopy-probe.mjs's), the document's and
// window's listeners kept, the real sync.js through main.js, real timers.
const store = new Map(), puts = []; const T0 = Date.now();
const request = () => ({ onsuccess: null, onerror: null, result: undefined, error: null });
const db = {
  createObjectStore() {}, close() {},
  transaction() {
    const tx = { oncomplete: null, onerror: null, onabort: null }, end = (ok) => setTimeout(() => (ok ? tx.oncomplete && tx.oncomplete() : tx.onerror && tx.onerror()), 0);
    tx.objectStore = () => ({
      get(k) { const r = request(); setTimeout(() => { r.result = store.has(k) ? structuredClone(store.get(k)) : undefined; if (r.onsuccess) r.onsuccess(); }, 0); return r; },
      put(v, k) { const val = structuredClone(v), r = request(); puts.push({ k, at: Date.now() }); setTimeout(() => { store.set(k, val); if (r.onsuccess) r.onsuccess(); end(true); }, 0); return r; },
      delete(k) { const r = request(); setTimeout(() => { store.delete(k); if (r.onsuccess) r.onsuccess(); end(true); }, 0); return r; },
    });
    return tx;
  },
};
globalThis.indexedDB = { open() { const r = request(); setTimeout(() => { r.result = db; if (r.onupgradeneeded) r.onupgradeneeded(); if (r.onsuccess) r.onsuccess(); }, 0); return r; } };
const { document } = await import("./env.js");
const D = {}, W = {};
document.addEventListener = (t, fn) => { (D[t] ||= []).push(fn); };
globalThis.addEventListener = (t, fn) => { (W[t] ||= []).push(fn); };
const { load } = await import("./load.js");
const app = await load(); const { fns, maps } = app;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const COPY = "fiala.trainings.v1", T = (id) => ({ id, clientId: "c1", title: id, date: "2026-11-15", createdAt: "2026-11-01T10:00:00.000Z", rows: [] });
app.reset(); app.set({ clientMode: false }); maps.clients.set("c1", { id: "c1", name: "Jane Smith" });
fns.localBackend.load(); if (fns.localBackend.loadDb) await fns.localBackend.loadDb(); await wait(300);   /* (before v306 there was no database: nothing to open) */
const writes = () => puts.filter((p) => p.k === COPY).length;
const out = {};
// a burst: five saves, one write 120 ms on
{ const n0 = writes(); maps.trainings.set("A", T("A")); for (let i = 0; i < 5; i++) fns.localBackend.save(); await wait(40); const early = writes() - n0; await wait(250); out.burst = { before120: early, after: writes() - n0, inDb: !!(store.get(COPY) && store.get(COPY).trainings.A) }; }
// a change, then the app hidden at once (the home screen, another app): written now, not 120 ms later
for (const how of ["hidden", "pagehide"]) {
  const n0 = writes(); maps.trainings.set(how, T(how)); fns.localBackend.save();
  if (how === "hidden") { document.visibilityState = "hidden"; for (const fn of D.visibilitychange || []) fn({ type: "visibilitychange" }); document.visibilityState = "visible"; }
  else for (const fn of W.pagehide || []) fn({ type: "pagehide" });
  await wait(15); const soon = { writes: writes() - n0, inDb: !!(store.get(COPY) && store.get(COPY).trainings[how]) };
  await wait(250); out[how] = { soon, after: writes() - n0 };
}
console.log(JSON.stringify(out));
process.exit(0);
