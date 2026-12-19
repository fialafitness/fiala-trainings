// v386: two waits that had no end. Run by waits-v386.test.js, each scene in a process of its own (the real app/main.js through env.js's stand-ins).
//   db-hung        the device's database opens, and its read of the device copy never answers (a stand-in): what boot's loadDb does
//   db-ok          the database answers (videos-r1-idb.js's stand-in, a copy stored in it): as before
//   session-hung   an offline start going online again while the sign-in library's getSession never answers: resumeOnline, twice
const SCENE = process.argv[2] || "db-hung";
const { storage } = await import("./env.js");
const out = { scene: SCENE }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (SCENE === "db-hung") {
  const later = (f) => setTimeout(f, 0); out.reads = 0; out.writes = 0;
  globalThis.indexedDB = { open() { const r = { result: null, onsuccess: null, onerror: null, onupgradeneeded: null };
    later(() => { r.result = { createObjectStore() {}, close() {}, onversionchange: null, transaction() { const tx = { oncomplete: null, onerror: null, onabort: null };
      tx.objectStore = () => ({ get: () => { out.reads++; return { result: undefined, onsuccess: null, onerror: null }; }, put: () => { out.writes++; later(() => tx.oncomplete && tx.oncomplete()); return {}; }, delete: () => { later(() => tx.oncomplete && tx.oncomplete()); return {}; }, getAllKeys: () => ({}) });   // a read that never answers
      return tx; } }; if (r.onsuccess) r.onsuccess(); }); return r; } };
} else if (SCENE === "db-ok") {
  const { idbStore } = await import("./videos-r1-idb.js");
  idbStore.set("fiala.trainings.v1", { clients: { c1: { id: "c1", name: "Jane Smith" } }, trainings: { t1: { id: "t1", clientId: "c1", title: "Upper body", date: "2026-12-18", createdAt: "2026-12-01T10:00:00.000Z", rows: [] } }, seen: {}, savedAt: Date.now() });
}
const { load } = await import("./load.js"); const app = await load(), { fns, maps } = app;
const { ui } = await import("../app/state.js");
if (SCENE === "db-hung" || SCENE === "db-ok") {
  app.set({ dbWait: 150 });
  const t0 = Date.now(); const answer = await Promise.race([fns.localBackend.loadDb().then((v) => ({ v })), sleep(2500).then(() => null)]);
  out.answered = !!answer; out.value = answer ? answer.v : null; out.ms = Date.now() - t0; out.clients = maps.clients.size; out.trainings = maps.trainings.size;
  if (answer) { maps.clients.set("c9", { id: "c9", name: "Sam Sample" }); fns.localBackend.save(); await sleep(300); out.inLocalStorage = storage.getItem("fiala.trainings.v1") != null; out.dbWrites = out.writes || 0; }
} else {
  let asked = 0; app.set({ sb: { auth: { getSession: () => { asked++; return new Promise(() => {}); } } }, signedIn: true, sessionEmail: "coach@example.com", offline: true, offlineEntry: "remembered", sessionWait: 150 });
  ui.resumeOnline().catch(() => {}); await sleep(30); out.during = app.get().resuming;
  await sleep(500); out.after = app.get().resuming; out.asked1 = asked;
  ui.resumeOnline().catch(() => {}); await sleep(30); out.asked2 = asked; await sleep(500); out.afterSecond = app.get().resuming;
}
console.log(JSON.stringify(out)); process.exit(0);
