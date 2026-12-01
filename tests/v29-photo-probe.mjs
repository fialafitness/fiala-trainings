// Round 29 verifier (saving, F3): the coach's photo work across a launch that read no device copy. Stages: A (online: sign in, sync; then no signal: Jane's new photo marked, her record's save waiting; Mia's new photo picked, waiting; closed), B <mode> (the next launch, starting with no signal; the signal comes back: the photo pass (photos.js's online listener) then the sync). Built on queue-hold-probe.mjs.
// (was: queue-hold-probe.mjs with read failures of the device copy.) Modes for B: readerr (the first read errors), readerrAll (every read errors), throw (the read throws), plus the original ok/error/late.
// v327 (the review of 26 Nov 2026; tests/queue-full.test.js). A launch whose database does not open, as a browser gives it: each launch here is its own process
// (sync.js keeps the database's handle for a page's life), and what the device keeps travels in a state file the test names.
//   node queue-hold-probe.mjs A <state> [N]      the coach signs in (boot's own entry), syncs, loses signal, changes N workouts, closes the app
//   node queue-hold-probe.mjs B <state> <mode>   the next launch; mode: ok | error (the open fails) | late (the open answers after 2.5 s)
//   node queue-hold-probe.mjs O <state> <mode>   a launch in that mode, then the Sign out button's own function
//   node queue-hold-probe.mjs L <state>          a launch with nobody signed in, the database opening as usual
// Everything from boot on is the app's own: main.js boot, its entry, its sync, its Sign out. Made-up people only.
import fs from "node:fs";
const [STAGE = "A", STATE = "", ARG = ""] = process.argv.slice(2);
const prev = STAGE === "A" ? { ls: {}, idb: {}, n: Number(ARG) || 350 } : JSON.parse(fs.readFileSync(STATE, "utf8"));
const N = prev.n, MODE = STAGE === "B" || STAGE === "O" || STAGE === "E" || STAGE === "R" ? ARG || "error" : "ok";
const store = new Map(Object.entries(prev.idb)); let failedOnce = false, threw = false;                       // the browser's database: one store, answers on the next tick
const request = () => ({ onsuccess: null, onerror: null, result: undefined, error: null });
const db = { createObjectStore() {}, close() {}, transaction() {
  const tx = { oncomplete: null, onerror: null, onabort: null }, end = () => setTimeout(() => tx.oncomplete && tx.oncomplete(), 0);
  tx.objectStore = () => ({
    get(k) { if (MODE === "throw" && !threw) { threw = true; throw new Error("UnknownError"); } const r = request(); const fail = MODE === "readerrAll" || (MODE === "readerr" && !failedOnce); if (fail) failedOnce = true; setTimeout(() => { if (fail) { r.error = new Error("UnknownError: An internal error was encountered in the Indexed Database server"); if (r.onerror) r.onerror(); return; } r.result = store.has(k) ? structuredClone(store.get(k)) : undefined; if (r.onsuccess) r.onsuccess(); }, 0); return r; },
    put(v, k) { const val = structuredClone(v), r = request(); setTimeout(() => { store.set(k, val); if (r.onsuccess) r.onsuccess(); end(); }, 0); return r; },
    delete(k) { const r = request(); setTimeout(() => { store.delete(k); if (r.onsuccess) r.onsuccess(); end(); }, 0); return r; },
  }); return tx; } };
globalThis.indexedDB = { open() { const r = request(), yes = () => { r.result = db; if (r.onupgradeneeded) r.onupgradeneeded(); if (r.onsuccess) r.onsuccess(); };
  if (MODE === "ok" || MODE.startsWith("readerr") || MODE === "throw") setTimeout(yes, 0); else if (MODE === "late") setTimeout(yes, 2500); else setTimeout(() => { r.error = new Error("Internal error opening backing store"); if (r.onerror) r.onerror(); }, 5);
  return r; } };
await import("./env.js");
const ROOM = 2600000;                                                   // localStorage as a browser keeps it: about 2.6 million characters for the whole site, every key counted
{ const put = localStorage.setItem.bind(localStorage); localStorage.setItem = (k, v) => { let used = 0; for (const [kk, vv] of localStorage.map) if (kk !== k) used += kk.length + vv.length; if (used + k.length + String(v).length > ROOM) throw new Error("QuotaExceededError"); return put(k, v); }; }
for (const [k, v] of Object.entries(prev.ls)) localStorage.map.set(k, v);   // what the device kept from the launch before
const { makeSupabase } = await import("./fake-supabase.js");
const QUEUE = "fiala.pending.v1", COPY = "fiala.trainings.v1", WORD = "Changed with no signal";

const SLIM = STAGE === "A" ? ARG === "slim" : !!prev.slim, ids = SLIM ? Array.from({ length: 350 }, (_, i) => "t" + String(i).padStart(4, "0")) : ["t0000"];   // slim: 350 workouts changed with no signal too (the queue kept short)
const big = (id) => ({ id, clientId: "c1", title: "Workout", date: "2026-11-20", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: SLIM ? Array.from({ length: 10 }, (_, j) => ({ id: "r" + j, label: String(j + 1), name: "Squat", sets: 3, reps: "8", note: "x".repeat(500), weights: [], repsDone: [], setsDone: 0, done: false, alts: [] })) : [] });
const sb = makeSupabase(); let offline = STAGE === "B";                // B starts with no signal
sb.tables.trainers = new Map([["t", { id: "t", email: "coach@x.com" }]]);
sb.seed("ft_clients", "c1", { id: "c1", name: "Jane Example", unit: "lb", email: "jane@x.com", photo: "old1" }); sb.tables.ft_clients.get("c1").updated_at = "2026-11-01T10:00:00.000Z";
sb.seed("ft_clients", "c2", { id: "c2", name: "Mia Example", unit: "lb", email: "mia@x.com", photo: "m0" }); sb.tables.ft_clients.get("c2").updated_at = "2026-11-01T10:00:01.000Z";
ids.forEach((id) => { sb.seed("ft_trainings", id, big(id), { client_id: "c1" }); sb.tables.ft_trainings.get(id).updated_at = "2026-11-01T11:00:00.000Z"; });
const jpeg = (n) => new Blob([new Uint8Array([0xff, 0xd8, n, 2, 3, 0xff, 0xd9])], { type: "image/jpeg" });
for (const [p, n] of [["photos/c1/old1.jpg", 1], ["photos/c1/new1.jpg", 2], ["photos/c2/m0.jpg", 3]]) sb.storage.files.set(p, jpeg(n));   // new1 went up in the launch before; the server's record still names old1
const session = { user: { id: "u1", email: "coach@x.com" } };
sb.auth = { getSession: async () => ({ data: { session }, error: null }), onAuthStateChange() {}, getUser: async () => ({ data: { user: session.user } }), signOut: async () => ({ error: null }) };
{ const from = sb.from, rpc = sb.rpc, sfrom = sb.storage.from.bind(sb.storage); const dead = () => { const p = new Proxy(function () {}, { get: (_, k) => (k === "then" ? (res, rej) => Promise.resolve({ data: null, error: { message: "TypeError: Failed to fetch" } }).then(res, rej) : () => p) }); return p; };
  sb.from = (t) => (offline ? dead() : from(t)); sb.rpc = (...a) => (offline ? Promise.resolve({ data: null, error: { message: "TypeError: Failed to fetch" } }) : rpc(...a));   // the library answers a lost signal with an error, it never throws
  sb.storage.from = (b) => { const s = sfrom(b); return new Proxy(s, { get: (t, k) => (offline && typeof t[k] === "function" ? () => Promise.resolve({ data: null, error: { message: "Failed to fetch" } }) : t[k]) }); }; }
navigator.onLine = !offline;
globalThis.supabase = { createClient: () => sb };
const { load } = await import("./load.js");
const app = await load(); const { fns, maps } = app; const { ui } = await import("../app/state.js");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const calm = async (max) => { const until = Date.now() + max; let still = 0; while (Date.now() < until && still < 40) { await wait(25); still = app.get().inflight > 0 || app.get().syncing ? 0 : still + 1; } };
const out = { stage: STAGE, mode: MODE };
await fns.boot(); await calm(15000);
if (STAGE === "A") {
  offline = true; navigator.onLine = false;
  maps.clients.get("c1").photo = "new1"; fns.scheduleSave("clients", "c1"); await wait(800); await calm(3000);
  if (SLIM) { for (const id of ids) { maps.trainings.get(id).title = "Changed with no signal"; fns.scheduleSave("trainings", id); } await wait(2500); await calm(8000); }   // Jane's new photo is up; the save naming it waits (no signal)
  localStorage.setItem("fiala.photos.pending", JSON.stringify({ owner: "coach@x.com", items: { c2: { v: "m1", data: "data:image/jpeg;base64,/9gBAgP/2Q==", old: "m0", up: false, gone: [] } }, trash: ["c1/old1.jpg"], purge: [] }));   // Mia's pick waits; old1 waits on the trash for Jane's save (as photos.js leaves them)
  { const q = JSON.parse(localStorage.getItem(QUEUE) || "null") || {}; out.closed = { janeWaits: maps.dirty.has("clients/c1"), queueSlim: q.slim === true, waitingInQueue: (q.dirty || []).length, janeInQueue: (q.dirty || []).includes("clients/c1") }; }
} else {
  out.offlineStart = { signedIn: app.get().signedIn, clientsInMemory: maps.clients.size, janeWaits: maps.dirty.has("clients/c1"), photoWork: fns.photoQueue().size };
  offline = false; navigator.onLine = true;
  const pass = fns.flushPhotos(); ui.resumeOnline(); await pass; await calm(15000); await wait(300); await fns.flushPhotos(); await calm(15000);   // the online event: photos.js's listener first, then main.js's
  const files = [...sb.storage.files.keys()];
  out.after = { holds: app.get().queueFull === true, janeOnServerNames: sb.tables.ft_clients.get("c1").data.photo, old1There: files.includes("photos/c1/old1.jpg"), new1There: files.includes("photos/c1/new1.jpg"), miaOnServerNames: sb.tables.ft_clients.get("c2").data.photo, miaNewFileThere: files.includes("photos/c2/m1.jpg"), miaHere: (maps.clients.get("c2") || {}).photo, photosWaiting: fns.photoQueue().size };
}
if (STATE) fs.writeFileSync(STATE, JSON.stringify({ n: 1, slim: SLIM, ls: Object.fromEntries(localStorage.map), idb: Object.fromEntries(store) }));
console.log(JSON.stringify(out));
process.exit(0);
