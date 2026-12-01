// Round 29 (lens dat3, F7), from queue-full-probe.mjs: Delete client with no signal, a client with a long history (keep-workout-r29-slim.test.js).
// waiting its write failed with no word: the device copy (the database) held the edits, and after a relaunch none of them was waiting, so the next sync put the
// server's older copies back. A stand-in database (devicecopy-probe's), a localStorage that refuses the queue past its room, the real sync.js through main.js and
// its own boot, a stand-in server, real timers.
//   node queue-full-probe.mjs        a browser with the database
//   node queue-full-probe.mjs nodb   a browser with none
const NODB = process.argv[2] === "nodb";
const store = new Map(); let failPut = false, hangPut = false, slowPut = 0;
const request = () => ({ onsuccess: null, onerror: null, result: undefined, error: null });
const db = {
  createObjectStore() {}, close() {},
  transaction() {
    const tx = { oncomplete: null, onerror: null, onabort: null }, end = (ok) => setTimeout(() => (ok ? tx.oncomplete && tx.oncomplete() : tx.onerror && tx.onerror()), 0);
    tx.objectStore = () => ({
      get(k) { const r = request(); setTimeout(() => { r.result = store.has(k) ? structuredClone(store.get(k)) : undefined; if (r.onsuccess) r.onsuccess(); }, 0); return r; },
      put(v, k) { const val = structuredClone(v), r = request(); setTimeout(() => { if (hangPut) return; if (failPut) return end(false); store.set(k, val); if (r.onsuccess) r.onsuccess(); end(true); }, slowPut); return r; },   // cloned at the call, as a database does; hangPut: the app is closed before the write ends
      delete(k) { const r = request(); setTimeout(() => { store.delete(k); if (r.onsuccess) r.onsuccess(); end(true); }, 0); return r; },
    });
    return tx;
  },
};
if (!NODB) globalThis.indexedDB = { open() { const r = request(); setTimeout(() => { r.result = db; if (r.onupgradeneeded) r.onupgradeneeded(); if (r.onsuccess) r.onsuccess(); }, 0); return r; } };
await import("./env.js");
const { load } = await import("./load.js");
const { makeSupabase } = await import("./fake-supabase.js");
const app = await load(); const { fns, maps } = app;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { const until = Date.now() + 60000; do await wait(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const QUEUE = "fiala.pending.v1", COPY = "fiala.trainings.v1", ROOM = 2600000; let refused = 0;
{ const put = localStorage.setItem.bind(localStorage); localStorage.setItem = (k, v) => { if (k === QUEUE && String(v).length > ROOM) { refused++; throw new Error("QuotaExceededError"); } return put(k, v); }; }   // WebKit's room for one key, measured for v306: only the queue is held to it here
const queue = () => { try { return JSON.parse(localStorage.getItem(QUEUE)); } catch (_) { return null; } };
const status = () => { fns.setStatus(); return String(document.getElementById("status").textContent || ""); };
const N = Number(process.env.N || 520), ids = Array.from({ length: N }, (_, i) => "t" + String(i).padStart(3, "0")), K = (id) => "trainings/" + id, LAST = ids[N - 1];
const big = (id) => ({ id, clientId: "c1", title: "Workout", date: "2026-11-20", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
  rows: Array.from({ length: 10 }, (_, j) => ({ id: "r" + j, label: String(j + 1), name: "Squat", sets: 3, reps: "8", note: "x".repeat(500), weights: [], repsDone: [], setsDone: 0, done: false, alts: [] })) });
const signIn = (sb) => app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, offline: false, offlineEntry: null });
const start = async () => {                                            // the coach's device, signed in, everything read from the server
  quiet(); app.reset(); store.clear(); failPut = false; hangPut = false; slowPut = 0; refused = 0; app.set({ slimWait: 0 }); fns.leaveSettings();
  const sb = makeSupabase(); signIn(sb);
  localStorage.setItem("fiala.trainings.role", JSON.stringify({ email: "coach@x.com", role: "trainer" }));
  sb.seed("ft_clients", "c1", { id: "c1", name: "Jane Testperson", unit: "lb", email: "jane@x.com" });
  for (const id of ids) sb.seed("ft_trainings", id, big(id), { client_id: "c1" });
  if (!NODB) await fns.localBackend.loadDb();
  await fns.syncDownNow(); await settle();
  return sb;
};
const editAll = (word, list = ids) => { for (const id of list) { maps.trainings.get(id).title = word; fns.scheduleSave("trainings", id); } quiet(); };   // each change as the app makes it (the queue written at every one); no signal: nothing is sent
const relaunch = async (sb) => {                                       // the app closed and opened again: what the device kept, and main.js's own boot
  const keep = [QUEUE, "fiala.pending.tab", "fiala.trainings.role"].map((k) => [k, localStorage.getItem(k)]);
  quiet(); app.reset(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v);
  await fns.boot(); signIn(sb);
};
const out = {};
{ // Delete client with no signal: every workout of hers goes to the queue as a deletion
  const sb = await start();
  sb.setFail({ times: 1e9, message: "TypeError: Failed to fetch" });
  fns.deleteClient("c1"); quiet(); fns.persistPending(); await wait(400);
  const q = queue() || {}, raw = localStorage.getItem(QUEUE) || "";
  out.deleted = { N, refused: refused > 0, slim: q.slim === true, gone: (q.gone || []).length, goneHowChars: JSON.stringify(q.goneHow || []).length, queueChars: raw.length, queueFull: app.get().queueFull, status: status(), deletingInMemory: maps.deleting.size };
  await relaunch(sb); sb.setFail(null);
  out.relaunched = { deleting: maps.deleting.size, clientBack: maps.clients.has("c1"), workoutsHere: ids.filter((id) => maps.trainings.has(id)).length };
  await fns.syncDownNow(); await settle(); quiet();
  out.afterSync = { clientShown: maps.clients.has("c1"), workoutsShown: ids.filter((id) => maps.trainings.has(id)).length, onServer: sb.tables.ft_trainings.size };
}
console.log(JSON.stringify(out));
process.exit(0);
