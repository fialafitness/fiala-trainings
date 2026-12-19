// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"): clientTrainings read the whole account at every call (a copy
// of every workout, filtered for one client and sorted), and one draw of the Clients page calls it about nine times a client: at the end of
// every sync (each minute), at every Back and swipe back to it. Measured with a made-up account of 60 clients and 10,686 workouts: 360 reads
// of the account for one draw, three quarters of its time (81 ms on a Mac, 354 ms at a phone's speed). The workouts are now kept by client,
// built in one pass and built again only when the map of workouts changes (state.js trainingsVer); each call still filters and sorts its own
// client's on a fresh list, so the answer is the very one the scan gave, whatever changed in place since.
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load(), { fns, maps } = app;
const { trainingsVer } = await import("../app/state.js");
const { effDate } = await import("../app/model.js");
const scan = (cid) => [...maps.trainings.values()].filter((t) => t.clientId === cid && t.kind !== "gym").sort((a, b) => effDate(b).localeCompare(effDate(a)) || (b.createdAt || "").localeCompare(a.createdAt || ""));   // v385's own reading, in the coach's app
const ids = (list) => list.map((t) => t.id);
let seed = 386; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const CLIENTS = ["c1", "c2", "c3", "c4", "c5", "c6"], TPL = "00000000-0000-4000-8000-0000000000f1";
function seedAll() {
  app.reset(); app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" }); let n = 0;
  for (const c of CLIENTS) maps.clients.set(c, { id: c, name: "Client " + c, unit: "lb", notes: { log: [] } });
  maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates" });
  for (const c of CLIENTS) for (let k = 0; k < 20; k++) { const back = Math.floor(rnd() * 40) - 6, done = back > 0 && rnd() < 0.8, at = new Date(Date.now() - back * 864e5).toISOString(); const id = "t" + n++;
    maps.trainings.set(id, { id, clientId: c, title: "Workout " + k, date: day(-back), createdAt: new Date(Date.now() - (back + 2) * 864e5 - k).toISOString(), completedAt: done ? at : null, skippedAt: null, ...(done && rnd() < 0.5 ? { completedZone: { zone: "Asia/Tokyo", at } } : {}), rows: [] }); }
  for (let k = 0; k < 15; k++) maps.trainings.set("tpl" + k, { id: "tpl" + k, clientId: TPL, title: "Template " + k, date: "2026-01-01", createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] });
  maps.trainings.set("gym1", { id: "gym1", clientId: "c1", kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-11-01T10:00:00.000Z", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0 }] });
}
const sameAsScan = (why) => { for (const c of [...CLIENTS, TPL, "nobody"]) assert.deepStrictEqual(ids(fns.clientTrainings(c)), ids(scan(c)), why + ": " + c); };

test("v386: each client's workouts, kept by client, are the very list a scan of the whole account gives (order too), the gym left out", () => {
  seedAll(); sameAsScan("as seeded");
  assert.strictEqual(fns.clientTrainings("c1").length, 20); assert.ok(!ids(fns.clientTrainings("c1")).includes("gym1"), "her gym is in no workout list");
  assert.deepStrictEqual(fns.clientTrainings("nobody"), []);
});

test("v386: the kept lists follow every change of the map with nothing said to them: a workout added, deleted, replaced, the map emptied", () => {
  seedAll(); sameAsScan("first");
  maps.trainings.set("new1", { id: "new1", clientId: "c2", title: "New", date: day(1), createdAt: new Date().toISOString(), completedAt: null, skippedAt: null, rows: [] }); sameAsScan("added");
  assert.ok(ids(fns.clientTrainings("c2")).includes("new1"));
  maps.trainings.delete("t3"); sameAsScan("deleted"); assert.ok(!ids(fns.clientTrainings("c1")).includes("t3"));
  const old = maps.trainings.get("t25"); maps.trainings.set("t25", { ...old, date: day(30), completedAt: null, completedZone: undefined }); sameAsScan("replaced by another object (a merge's way)");
  assert.strictEqual(fns.clientTrainings(old.clientId)[0].id, "t25", "the replaced one, still to do on the latest day, comes first");
  maps.trainings.clear(); sameAsScan("emptied"); assert.deepStrictEqual(fns.clientTrainings("c1"), []);
  seedAll(); sameAsScan("seeded again after a reset");
});

test("v386: a day moved, a finish made or taken back and a zone stamped IN PLACE are read at once: the order is worked out at every call", () => {
  seedAll(); const todo = fns.clientTrainings("c3").filter((x) => !x.completedAt), last = todo[todo.length - 1];   // the earliest one still to do
  last.date = day(60); sameAsScan("a day moved in place"); assert.strictEqual(fns.clientTrainings("c3")[0].id, last.id, "moved to the latest day, it comes first");
  const t = fns.clientTrainings("c3").find((x) => !x.completedAt); t.completedAt = new Date(Date.now() - 20 * 864e5).toISOString(); t.completedZone = { zone: "Pacific/Kiritimati", at: t.completedAt }; sameAsScan("finished in place, in another zone");
  t.completedAt = null; delete t.completedZone; sameAsScan("the finish taken back");
});

test("v386: every call hands back a list of its own (a caller that reverses or empties its list changes no one else's)", () => {
  seedAll(); const a = fns.clientTrainings("c4"), want = ids(a); a.reverse(); a.length = 3;
  assert.deepStrictEqual(ids(fns.clientTrainings("c4")), want); assert.notStrictEqual(fns.clientTrainings("c4"), fns.clientTrainings("c4"));
});

test("v386: the count moves only when the map changes, and the map looks as it did to everything that reads it", () => {
  seedAll(); const v0 = trainingsVer();
  maps.trainings.get("t1"); maps.trainings.has("t1"); [...maps.trainings.values()]; for (const [id] of maps.trainings) if (!id) break; fns.clientTrainings("c1");
  assert.strictEqual(trainingsVer(), v0, "reading moves nothing");
  maps.trainings.set("x", { id: "x", clientId: "c1", date: day(0), createdAt: "", rows: [] }); assert.strictEqual(trainingsVer(), v0 + 1);
  maps.trainings.delete("x"); assert.strictEqual(trainingsVer(), v0 + 2);
  assert.deepStrictEqual(Object.keys(maps.trainings), [], "no key of its own shows"); assert.ok(maps.trainings instanceof Map); assert.strictEqual(maps.trainings.set("y", { id: "y", clientId: "c1", date: day(0), createdAt: "", rows: [] }), maps.trainings, "set still answers the map");
  assert.strictEqual(maps.trainings.delete("y"), true); assert.strictEqual(maps.trainings.delete("y"), false);
});

test("v386: one draw of the Clients page reads the whole account a handful of times, not nine times a client (v385: over a hundred reads for these twelve clients)", () => {
  seedAll(); for (let k = 7; k <= 12; k++) { maps.clients.set("c" + k, { id: "c" + k, name: "Client c" + k, unit: "lb", notes: { log: [] } }); maps.trainings.set("w" + k, { id: "w" + k, clientId: "c" + k, title: "W", date: day(0), createdAt: new Date().toISOString(), completedAt: null, skippedAt: null, rows: [] }); }
  app.set({ view: { name: "clients" } }); fns.render();                                   // (the lists are built)
  let reads = 0; const own = Object.getOwnPropertyDescriptor(maps.trainings, "values");
  maps.trainings.values = function () { reads++; return Map.prototype.values.call(this); };
  try { fns.render(); } finally { if (own) Object.defineProperty(maps.trainings, "values", own); else delete maps.trainings.values; }
  assert.ok(reads <= 6, "whole-account reads in one draw of the Clients page: " + reads);
});
