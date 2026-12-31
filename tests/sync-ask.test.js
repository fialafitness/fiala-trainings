// v327. The coach's device downloaded every client and every workout once a minute for as long as the app was on a screen (the outside audit of 20 Nov 2026, and the
// audit of 15 Nov, #21): about 450 MB on a day it stayed open, and the free plan's 5 GB a month was exceeded (the owner's Supabase usage, 26 Nov 2026). A routine tick
// (the minute's timer, the window's focus, the page back on screen) now first asks each table how many rows it holds and when the newest one changed, and reads
// everything only when an answer differs, when the last full read left a record untaken, when any code asked for a sync, or 15 minutes after the last full read.
// The stand-in server answers the count only when told to (sb.counts): every older test reads everything, as before.
// v331: when an answer differs, the tick reads which rows changed since (their ids and stamps only), then only the records whose stamp here is not the server's
// (never one this device just saved), and reads everything only when the rows the server holds are not the ids known here plus the new ones (a deletion).
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { scheduleSync, syncDown } from "../app/sync.js";
import { ui } from "../app/state.js";
const app = await load();
const { fns, maps } = app;
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const W = (id, title) => ({ id, clientId: "c1", title: title || "Legs", date: "2026-11-27", createdAt: "2026-11-10T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "sq", label: "1", name: "Back Squat", sets: 4, reps: "8", note: "x".repeat(300), weights: [], repsDone: [], setsDone: 0, done: false, alts: [] }] });
const CATS = ["ft_exercises", "ft_exercise_videos", "ft_exercise_hidden", "ft_exercise_subtitles"], BIG = ["ft_clients", "ft_trainings"];
const start = async (opts = {}) => {                                   // the coach's device, everything read once (opts.n workouts, 30 unless said)
  quiet(); app.reset(); const sb = makeSupabase(); sb.counts = opts.counts !== false;
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" } });
  sb.seed("ft_clients", "c1", { id: "c1", name: "Jane Testperson", unit: "lb", email: "jane@x.com" });
  for (let i = 0; i < (opts.n || 30); i++) sb.seed("ft_trainings", "w" + i, W("w" + i), { client_id: "c1" });
  assert.strictEqual(await fns.syncDownNow(), true); await settle();
  return sb;
};
const elsewhere = async (sb, table, id, data) => { sb.tables[table].get(id).data = data; await sb.from(table).update({}).eq("id", id); };   // a write on another device: the server stamps the row
const one = async (sb, routine) => {                                    // one sync, and what it asked the server
  const at = sb.log.length, sent = sb.bytes, synced = app.get().syncedAt; await tick(3);
  const ok = routine ? await fns.syncDownNow(true) : await fns.syncDownNow(); await settle();
  const reads = sb.log.slice(at).filter((l) => l.op === "select").map((l) => l.table);
  const recs = sb.log.slice(at).filter((l) => l.op === "select" && BIG.includes(l.table) && /\bdata\b/.test(l.cols || ""));   // v331: the reads that brought records: whole tables (whole), or named records (picked)
  return { ok, big: reads.filter((x) => BIG.includes(x)).length, lists: reads.filter((x) => CATS.includes(x)).length, chars: sb.bytes - sent, fresher: app.get().syncedAt > synced,
    whole: recs.filter((l) => !l.filters.some((f) => f[0] === "in")).length, picked: recs.flatMap((l) => (l.filters.find((f) => f[0] === "in") || [0, 0, []])[2]) };
};

test("(v327) a routine tick with nothing changed on the server asks two small questions and downloads nothing: no workouts, no clients, none of the four exercise lists; it still counts as a sync (the copy is as fresh as the answer)", async () => {
  const sb = await start(), first = sb.bytes;
  const r = await one(sb, true);
  assert.deepStrictEqual([r.ok, r.big, r.lists, r.fresher], [true, 2, 0, true], "two reads, one a table");
  assert.ok(r.chars < 200 && first > 10000, "a full read sent " + first + " characters, the tick " + r.chars);
  const again = await one(sb, true); assert.deepStrictEqual([again.ok, again.big, again.lists], [true, 2, 0], "and the next minute's the same");
  assert.strictEqual(maps.trainings.size, 30, "nothing here changed");
  quiet();
});
test("(v327, v331) a change made on another device since the last read: the tick's answer differs (the newest stamp moved), so it reads which rows changed (ids and stamps), then that one workout and no other, and takes the change; the tick after is small again (v327 read all thirty and the four lists)", async () => {
  const sb = await start();
  await elsewhere(sb, "ft_trainings", "w7", W("w7", "Renamed on the iPad"));
  const r = await one(sb, true), row = JSON.stringify(sb.tables.ft_trainings.get("w7")).length;
  assert.deepStrictEqual([r.ok, r.big, r.lists, r.whole, r.picked], [true, 4, 0, 0, ["w7"]], "the two questions, the stamps of what changed, then w7 alone; none of the four lists");
  assert.ok(r.chars < row + 300, "one workout is " + row + " characters, the tick sent " + r.chars);
  assert.strictEqual(maps.trainings.get("w7").title, "Renamed on the iPad");
  const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0], "nothing changed since: small again");
  quiet();
});
test("(v327) a workout deleted on another device (the count drops) and one added there (a new newest stamp) are each found by the next tick", async () => {
  const sb = await start();
  sb.tables.ft_trainings.delete("w3");
  const gone = await one(sb, true); assert.ok(gone.big > 2 && !maps.trainings.has("w3"), "the deletion is taken");
  sb.seed("ft_trainings", "w99", W("w99", "Added on the iPad"), { client_id: "c1" });
  const added = await one(sb, true); assert.ok(added.big > 2 && maps.trainings.has("w99"), "and the new workout");
  sb.tables.ft_trainings.delete("w5"); sb.seed("ft_trainings", "w98", W("w98"), { client_id: "c1" });   // one gone and one new: the count is the same, the newest stamp is not
  const both = await one(sb, true); assert.ok(both.big > 2 && !maps.trainings.has("w5") && maps.trainings.has("w98"), "a deletion and an addition together");
  quiet();
});
test("(v327) every sync that is asked for is a full read, as before: called by name (a rule's answer, a restore, a test), through scheduleSync from the app's own code, and the first one after any of them", async () => {
  const sb = await start();
  const named = await one(sb, false); assert.deepStrictEqual([named.big, named.lists], [2, 4], "by name: both tables and the lists, no questions first");
  const small = await one(sb, true); assert.deepStrictEqual([small.big, small.lists], [2, 0], "a tick after it: small");
  scheduleSync(); quiet();                                           // the app asks for a sync (a refusal, a copy given up); its timer is stopped here
  const asked = await one(sb, true); assert.deepStrictEqual([asked.big, asked.lists], [2, 4], "the next tick is the full read that was asked for");
  const after = await one(sb, true); assert.deepStrictEqual([after.big, after.lists], [2, 0]);
  quiet();
});
test("(v327) a sync asked for by name while a routine tick's two questions are still out is not answered by them: the tick itself goes on to read everything (a restore, a sign-in or a rule's answer waits for a read of the server, never for 'nothing changed'), and that read settles the request", async () => {
  const sb = await start(), at = sb.log.length;
  sb.delayMs = 40;                                                    // the server takes 40 ms over each answer
  const routine = syncDown(true); await tick(10);                     // the minute's tick: its two questions are out
  const asked = syncDown();                                           // the app asks for a sync meanwhile, and is handed the one in flight
  assert.strictEqual(await asked, true); assert.strictEqual(await routine, true); sb.delayMs = 0; await settle();
  const reads = sb.log.slice(at).filter((l) => l.op === "select").map((l) => l.table);
  assert.deepStrictEqual([reads.filter((x) => BIG.includes(x)).length, reads.filter((x) => CATS.includes(x)).length], [4, 4], "the two questions, then both tables and the four lists");
  const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0], "the read began after the request, so nothing more is owed: the next tick is small");
  quiet();
});
test("(v327) a full read whose four exercise lists did not all come in is no measure either: the list that failed is read again at the next tick, as it was every minute before (one that failed at launch would have stayed missing for up to fifteen minutes)", async () => {
  const sb = await start();
  sb.setFail({ table: "ft_exercise_videos", op: "select", times: 1, message: "Failed to fetch" });   // one list meets no signal during a full read
  const full = await one(sb, false); assert.deepStrictEqual([full.ok, full.big, full.lists], [true, 2, 4], "the workouts are in; one list is not");
  const again = await one(sb, true); assert.deepStrictEqual([again.big, again.lists], [2, 4], "the next tick reads everything, with no questions first");
  const small = await one(sb, true); assert.deepStrictEqual([small.big, small.lists], [2, 0], "all four are in now: the ticks are small");
  quiet();
});
test("(v327) a full read that had to pass a record over (it waits to send here while the server's copy is newer) is no measure: the next tick reads everything again with no questions, until nothing is left untaken", async () => {
  const sb = await start();
  sb.tables.ft_trainings.get("w2").data = W("w2", "Changed on the iPad"); await sb.from("ft_trainings").update({}).eq("id", "w2");   // the server's copy moves on
  sb.setFail({ table: "ft_trainings", op: "update", times: 99, message: "Failed to fetch" });      // and this device's own save of it meets no signal
  maps.trainings.get("w2").title = "Typed here, not sent"; fns.markDirty("trainings", "w2");
  const passed = await one(sb, false); quiet();                         // a full read: w2 is passed over (ours waits)
  assert.deepStrictEqual([passed.ok, maps.trainings.get("w2").title, maps.dirty.has("trainings/w2")], [true, "Typed here, not sent", true]);
  const tick1 = await one(sb, true); quiet(); assert.deepStrictEqual([tick1.big, tick1.lists], [2, 4], "the tick after it reads everything, with no questions first: one record's copy here is not the server's");
  const tick2 = await one(sb, true); quiet(); assert.deepStrictEqual([tick2.big, tick2.lists], [2, 4], "and so does the next, for as long as it waits");
  sb.setFail(null); maps.dirty.delete("trainings/w2"); quiet();          // the copy here is given up without a save (as one taken by another page is)
  const taken = await one(sb, true); assert.deepStrictEqual([taken.big, taken.lists, maps.trainings.get("w2").title], [2, 4, "Changed on the iPad"], "the next tick still reads everything, and takes the server's copy");
  const small = await one(sb, true); assert.deepStrictEqual([small.big, small.lists], [2, 0], "nothing is left untaken: the ticks are small");
  quiet();
});
test("(v327, v331) the coach's own save moves the newest stamp; the tick after it reads which rows changed, finds only his own (its stamp here is the server's) and downloads no record; so does his own new workout (v327 read everything once after each)", async () => {
  const sb = await start();
  maps.trainings.get("w1").title = "Renamed here"; fns.scheduleSave("trainings", "w1", 0); await settle();
  assert.strictEqual(sb.tables.ft_trainings.get("w1").data.title, "Renamed here", "saved");
  const r = await one(sb, true); assert.deepStrictEqual([r.big, r.lists, r.whole, r.picked], [3, 0, 0, []], "the two questions and one read of stamps: no record");
  assert.ok(r.chars < 300, "the tick sent " + r.chars + " characters");
  maps.trainings.set("w50", W("w50", "New here")); fns.scheduleSave("trainings", "w50", 0); await settle();
  assert.strictEqual(sb.tables.ft_trainings.get("w50").data.title, "New here", "his new workout is on the server");
  const made = await one(sb, true); assert.deepStrictEqual([made.big, made.lists, made.whole, made.picked], [3, 0, 0, []], "his new workout: one more row, and its id is known here: no record");
  const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0]);
  quiet();
});
test("(v327) fifteen minutes after the last full read a tick reads everything even with the same answers (a write that began before the newest one and ended after the read carries an older stamp: only a full read finds it)", async () => {
  const sb = await start(); const real = performance.now.bind(performance); let ahead = 0;
  try {
    performance.now = () => real() + ahead;
    ahead = 14 * 60 * 1000; const before = await one(sb, true); assert.deepStrictEqual([before.big, before.lists], [2, 0], "at 14 minutes: small");
    sb.tables.ft_trainings.get("w4").data = W("w4", "Landed late");    // on the server with its old stamp: no question can see it
    const blind = await one(sb, true); assert.strictEqual(maps.trainings.get("w4").title, "Legs", "the questions cannot see it");
    ahead = 15 * 60 * 1000 + 1000; const full = await one(sb, true); assert.deepStrictEqual([full.big, full.lists], [2, 4], "past 15 minutes: both tables and the lists, with no questions first");
    assert.strictEqual(maps.trainings.get("w4").title, "Landed late", "found by the full read");
    void blind;
  } finally { performance.now = real; quiet(); }
});
test("(v327, the review of 26 Nov 2026) the fifteen minutes run on either clock: a device that slept (its steady clock stood still) reads everything at its first tick once the wall clock is fifteen minutes on, and so does one whose clock was set back (woken hours later it asked the small questions for hours more)", async () => {
  const sb = await start(); const realNow = Date.now; let ahead = 0;
  try {
    Date.now = () => realNow() + ahead;
    ahead = 14 * 60 * 1000; const before = await one(sb, true); assert.deepStrictEqual([before.big, before.lists], [2, 0], "14 minutes on the wall clock: small");
    ahead = 2 * 60 * 60 * 1000; const woken = await one(sb, true); assert.deepStrictEqual([woken.big, woken.lists], [2, 4], "woken two hours later, the steady clock where it was: both tables and the lists, with no questions first");
    const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0], "small again after it");
    ahead = 60 * 60 * 1000; const back = await one(sb, true); assert.deepStrictEqual([back.big, back.lists], [2, 4], "the clock set back an hour: everything");
  } finally { Date.now = realNow; quiet(); }
});
test("(v327) a client's phone is unchanged: every tick reads her workouts through her rule and the lists, and never asks the two questions", async () => {
  quiet(); app.reset(); const sb = makeSupabase(); sb.counts = true; let calls = 0;
  sb.rpcs.client_my_data = async () => { calls++; return { clients: [{ id: "c1", data: { id: "c1", name: "Jane Testperson", unit: "lb" } }], trainings: [{ id: "w0", data: W("w0") }] }; };
  app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "client", id: "c1" }, zoneSetMissing: true });
  await fns.syncDownNow(); await settle(); const r1 = await one(sb, true), r2 = await one(sb, true);
  assert.deepStrictEqual([calls, r1.big, r2.big, r1.lists, r2.lists], [3, 0, 0, 4, 4], "her rule and the lists at every sync; no table is asked anything");
  quiet();
});
test("(v327) no answer to the questions (no signal), or a server that cannot count: the tick goes on to the full read, which says what it always said", async () => {
  const sb = await start();
  sb.setFail({ times: 99, message: "Failed to fetch" });
  const off = await one(sb, true); assert.deepStrictEqual([off.ok, app.get().offline], [false, true], "no signal: Offline, as before");
  sb.setFail(null); app.set({ offline: false });
  const old = await start({ counts: false }); const r = await one(old, true);
  assert.deepStrictEqual([r.ok, r.lists], [true, 4], "a server with no count: everything is read");
  quiet();
});
test("(v327) a sign-out's wipe forgets the measure: the first tick of the next sign-in reads everything", async () => {
  const sb = await start();
  await fns.localBackend.wipe(); 
  const r = await one(sb, true); assert.deepStrictEqual([r.big, r.lists], [2, 4], "a full read, no questions");
  quiet(); app.reset();
});

test("(v331) a client's record changed on another device: the tick reads that one record, and no workout", async () => {
  const sb = await start();
  await elsewhere(sb, "ft_clients", "c1", { ...sb.tables.ft_clients.get("c1").data, phone: "555-0100" });
  const r = await one(sb, true);
  assert.deepStrictEqual([r.big, r.lists, r.whole, r.picked, maps.clients.get("c1").phone], [4, 0, 0, ["c1"], "555-0100"], "the two questions, the clients' stamps, then c1");
  const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0]);
  quiet();
});
test("(v331) a workout deleted on another device: the server holds fewer rows than the ids known here, so the tick reads everything and the deletion is taken; one deleted between the questions and the read of what changed is found by the next tick", async () => {
  const sb = await start();
  sb.tables.ft_trainings.delete("w3");
  const gone = await one(sb, true); assert.deepStrictEqual([gone.whole, gone.lists, maps.trainings.has("w3")], [2, 4, false], "everything is read: w3 is gone here too");
  await elsewhere(sb, "ft_trainings", "w7", W("w7", "Renamed on the iPad"));
  const from = sb.from; let once = true;
  sb.from = (t) => { const b = from(t), gt = b.gt; b.gt = (col, v) => { if (col === "updated_at" && once) { once = false; sb.tables.ft_trainings.delete("w9"); } return gt(col, v); }; return b; };   // w9 goes on another device just after the questions were answered
  try {
    const raced = await one(sb, true);
    assert.deepStrictEqual([raced.whole, raced.picked, maps.trainings.get("w7").title, maps.trainings.has("w9")], [0, ["w7"], "Renamed on the iPad", true], "this tick's count was taken before w9 went: it reads w7 alone");
    const next = await one(sb, true);
    assert.deepStrictEqual([next.whole, next.lists, maps.trainings.has("w9")], [2, 4, false], "the next tick's count is one short: everything is read, and w9 is gone here too");
  } finally { sb.from = from; }
  const small = await one(sb, true); assert.deepStrictEqual([small.big, small.lists], [2, 0]);
  quiet();
});
test("(v331) a workout deleted and another added on other devices in the same minute: the count is the same, but the ids known here and the new one are one more than the server holds, so the tick reads everything", async () => {
  const sb = await start();
  sb.tables.ft_trainings.delete("w5"); sb.seed("ft_trainings", "w98", W("w98", "Added on the iPad"), { client_id: "c1" });
  const r = await one(sb, true);
  assert.deepStrictEqual([r.whole, r.lists, maps.trainings.has("w5"), (maps.trainings.get("w98") || {}).title], [2, 4, false, "Added on the iPad"], "everything is read: the deletion and the new workout are both taken");
  const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0]);
  quiet();
});
test("(v331) a row the read of what changed had to pass over (another device changed it while this device's own change of it waits to send) is no measure: the next tick reads everything with no questions, as after a full read", async () => {
  const sb = await start();
  await elsewhere(sb, "ft_trainings", "w2", W("w2", "Changed on the iPad"));
  sb.setFail({ table: "ft_trainings", op: "update", times: 99, message: "Failed to fetch" });      // this device's own save of it meets no signal
  maps.trainings.get("w2").title = "Typed here, not sent"; fns.markDirty("trainings", "w2");
  const r = await one(sb, true); quiet();
  assert.deepStrictEqual([r.whole, r.picked, maps.trainings.get("w2").title, maps.dirty.has("trainings/w2")], [0, ["w2"], "Typed here, not sent", true], "w2 was read and passed over: the copy here waits to send");
  const t1 = await one(sb, true); quiet(); assert.deepStrictEqual([t1.big, t1.lists, t1.whole], [2, 4, 2], "the tick after it reads everything, with no questions first");
  sb.setFail(null); maps.dirty.delete("trainings/w2"); quiet();
  const taken = await one(sb, true); assert.deepStrictEqual([taken.big, taken.whole, maps.trainings.get("w2").title], [2, 2, "Changed on the iPad"], "given up here: the next tick reads everything and takes the server's copy");
  const small = await one(sb, true); assert.deepStrictEqual([small.big, small.lists], [2, 0]);
  quiet();
});
test("(v331) rows written on other devices while the tick reads the changed records are taken by the next tick: the newest stamp it keeps is the one from its list of what changed, never a newer one met while reading the records", async () => {
  const sb = await start();
  await elsewhere(sb, "ft_trainings", "w7", W("w7", "Renamed on the iPad"));
  const from = sb.from; let once = true;
  sb.from = (t) => { const b = from(t), inn = b.in; b.in = (col, vs) => { if (once) { once = false; sb.seed("ft_trainings", "w8", W("w8", "Late on the iPad"), { client_id: "c1" }); sb.seed("ft_trainings", "w7", W("w7", "Renamed again"), { client_id: "c1" }); } return inn(col, vs); }; return b; };   // after the list of what changed: w8 changes, then w7 again (the newest stamp)
  try {
    const raced = await one(sb, true); assert.deepStrictEqual([raced.picked, maps.trainings.get("w7").title, maps.trainings.get("w8").title], [["w7"], "Renamed again", "Legs"], "w7 as it is now; w8 was not on the list");
  } finally { sb.from = from; }
  const next = await one(sb, true); assert.deepStrictEqual([next.whole, next.picked, maps.trainings.get("w8").title], [0, ["w8"], "Late on the iPad"], "the next tick reads w8 (w7's stamp here is the server's)");
  const small = await one(sb, true); assert.deepStrictEqual([small.big, small.lists], [2, 0]);
  quiet();
});
test("(v331) the newest workout deleted on another device while one written earlier lands late (its stamp older than the newest kept here): the count is the same and nothing is newer to read, so the tick reads everything", async () => {
  const sb = await start();
  sb.tables.ft_trainings.delete("w29");                                // the newest row goes
  sb.seed("ft_trainings", "w97", W("w97", "Landed late"), { client_id: "c1" }); sb.tables.ft_trainings.get("w97").updated_at = sb.tables.ft_trainings.get("w20").updated_at;   // a write begun long before, ended now
  const r = await one(sb, true);
  assert.deepStrictEqual([r.whole, r.lists, maps.trainings.has("w29"), (maps.trainings.get("w97") || {}).title], [2, 4, false, "Landed late"], "everything is read: both are taken");
  const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0]);
  quiet();
});
test("(v331) a read of what changed does not move the fifteen minutes: the first tick past them reads everything, though one at ten minutes read only a changed row", async () => {
  const sb = await start(); const real = performance.now.bind(performance); let ahead = 0;
  try {
    performance.now = () => real() + ahead;
    ahead = 10 * 60 * 1000; await elsewhere(sb, "ft_trainings", "w7", W("w7", "Renamed on the iPad"));
    const d = await one(sb, true); assert.deepStrictEqual([d.whole, d.picked], [0, ["w7"]], "at ten minutes: w7 alone");
    ahead = 15 * 60 * 1000 + 1000; const full = await one(sb, true); assert.deepStrictEqual([full.big, full.lists, full.whole], [2, 4, 2], "past fifteen minutes from the last full read: everything, with no questions first");
  } finally { performance.now = real; quiet(); }
});
test("(v331) a sync asked for by name while the tick's read of what changed is still out is not answered by it: the tick goes on to read everything, and that read settles the request", async () => {
  const sb = await start();
  await elsewhere(sb, "ft_trainings", "w7", W("w7", "Renamed on the iPad"));
  const at = sb.log.length; sb.delayMs = 100;                         // the server takes 100 ms over each answer
  const routine = syncDown(true); await tick(150);                   // the questions are answered (100 ms); the read of what changed is out
  const asked = syncDown();                                           // the app asks for a sync meanwhile, and is handed the tick
  assert.strictEqual(await asked, true); assert.strictEqual(await routine, true); sb.delayMs = 0; await settle();
  const log = sb.log.slice(at).filter((l) => l.op === "select");
  assert.strictEqual(log.filter((l) => BIG.includes(l.table) && /\bdata\b/.test(l.cols || "") && !l.filters.some((f) => f[0] === "in")).length, 2, "both tables were read whole after the read of what changed");
  assert.strictEqual(log.filter((l) => CATS.includes(l.table)).length, 4, "and the four lists");
  const next = await one(sb, true); assert.deepStrictEqual([next.big, next.lists], [2, 0], "the request is settled: the next tick is small");
  quiet();
});
test("(v331) with 200 made-up workouts, a minute in which one changed on another device downloads under 5% of a full read", async () => {
  const sb = await start({ n: 200 });
  const full = await one(sb, false);
  await elsewhere(sb, "ft_trainings", "w150", W("w150", "Renamed on the iPad"));
  const r = await one(sb, true);
  assert.deepStrictEqual([r.whole, r.lists, r.picked, maps.trainings.get("w150").title], [0, 0, ["w150"], "Renamed on the iPad"]);
  assert.ok(r.chars < full.chars * 0.05, "a full read sent " + full.chars + " characters, the changed minute " + r.chars);
  console.log("  measured: a full read " + full.chars + " characters, the changed minute " + r.chars + " (" + (100 * r.chars / full.chars).toFixed(2) + "%)");
  quiet();
});

// v378 (the owner's ask, 13 Dec 2026: "if all the fixes are beneficial lets do them"). A client's phone downloaded its workouts (client_my_data) and the
// four exercise lists every minute it was open. A minute's tick now first asks client_my_stamp (client-stamp.sql) for a fingerprint of all of that, and
// downloads only when it differs from the one asked right before the last full read, 15 minutes after that read, or after anything asked for a sync.
// Anything the phone sends forgets the fingerprint, so a change the server refused is replaced by its copy at the next tick, as before.
const soon = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 2); return fns.localIso(d); };   // a workout still to come: one more than 7 days past is filed as missed on the phone, a change of its own that waits to send
const CW = (id, title) => ({ id, data: { ...W(id, title), date: soon() } });
const clientStart = async (opts = {}) => {                             // a client's phone, launched: its first sync is asked for by name, a full read as before
  quiet(); app.reset(); const sb = makeSupabase(); const me = { name: "Jane Testperson", unit: "lb", email: "jane@x.com", ...(opts.me || {}) };
  app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "client", id: "c1" } });
  const srv = { stamp: "fp-1", data: { clients: [{ id: "c1", data: me }], trainings: [CW("w1"), CW("w2")] }, asked: 0, read: 0 };
  sb.rpcs.client_my_data = async () => { srv.read++; return JSON.parse(JSON.stringify(srv.data)); };
  if (opts.rule !== false) sb.rpcs.client_my_stamp = async () => { srv.asked++; return srv.stamp; };
  Object.assign(sb.rpcs, opts.rpcs || {});
  assert.strictEqual(await fns.syncDownNow(), true); await settle();
  return { sb, srv };
};
const tickC = async ({ sb, srv }) => {                                 // one minute's tick on the client's phone, and what it asked the server
  const read = srv.read, asked = srv.asked, at = sb.log.length, synced = app.get().syncedAt; await tick(3);
  const ok = await fns.syncDownNow(true); await settle();
  return { ok, read: srv.read - read, asked: srv.asked - asked, lists: sb.log.slice(at).filter((l) => l.op === "select" && CATS.includes(l.table)).length, fresher: app.get().syncedAt > synced };
};

test("(v378) a client's minute tick with nothing changed asks for the fingerprint alone: no workouts, none of the four exercise lists; it still counts as a sync", async () => {
  const c = await clientStart();
  const first = await tickC(c);
  assert.deepStrictEqual([first.ok, first.asked, first.read, first.lists], [true, 1, 1, 4], "the first tick after the launch: the fingerprint, then everything once (the launch's own read asked for none)");
  const r = await tickC(c);
  assert.deepStrictEqual([r.ok, r.asked, r.read, r.lists, r.fresher], [true, 1, 0, 0, true], "then the fingerprint alone, and the copy is as fresh as its answer");
  const again = await tickC(c); assert.deepStrictEqual([again.read, again.lists], [0, 0], "and the next minute's the same");
  assert.strictEqual(maps.trainings.size, 2, "nothing here changed");
  quiet();
});
test("(v378) the coach changed a client's workout: the fingerprint differs, so the tick downloads everything and takes the change; the tick after is small again", async () => {
  const c = await clientStart(); await tickC(c);
  c.srv.data.trainings[0].data.title = "Upper"; c.srv.stamp = "fp-2";
  const r = await tickC(c); assert.deepStrictEqual([r.read, r.lists], [1, 4]); assert.strictEqual(maps.trainings.get("w1").title, "Upper");
  const next = await tickC(c); assert.deepStrictEqual([next.asked, next.read, next.lists], [1, 0, 0]);
  quiet();
});
test("(v378) client-stamp.sql not run yet: every tick downloads everything, as before, and the rule is asked no more until a reload", async () => {
  const c = await clientStart({ rule: false });
  const a = await tickC(c), b = await tickC(c);
  assert.deepStrictEqual([a.read, b.read, a.lists, b.lists], [1, 1, 4, 4]);
  assert.strictEqual(c.sb.log.filter((l) => l.rpc === "client_my_stamp").length, 1, "asked once, then known to be missing");
  assert.strictEqual(app.get().stampMissing, true);
  quiet();
});
test("(v378) fifteen minutes after the last full read, a client's tick downloads everything though the fingerprint matches", async () => {
  const c = await clientStart(); await tickC(c);
  const real = performance.now.bind(performance); let ahead = 0;
  try {
    performance.now = () => real() + ahead;
    assert.strictEqual((await tickC(c)).read, 0);
    ahead = 15 * 60 * 1000 + 1000; const full = await tickC(c); assert.deepStrictEqual([full.read, full.lists], [1, 4], "past 15 minutes: everything");
    assert.strictEqual((await tickC(c)).read, 0, "and small again after it");
  } finally { performance.now = real; quiet(); }
});
test("(v378) a sync asked for by name reads everything, and the tick after it reads everything once more, taking a fingerprint with it", async () => {
  const c = await clientStart(); await tickC(c); await tickC(c);
  const before = c.srv.read; assert.strictEqual(await fns.syncDownNow(), true); await settle(); assert.strictEqual(c.srv.read - before, 1, "asked for: everything");
  const a = await tickC(c); assert.deepStrictEqual([a.asked, a.read], [1, 1], "a read with no fingerprint taken right before it is never matched against one");
  const b = await tickC(c); assert.deepStrictEqual([b.asked, b.read], [1, 0]);
  quiet();
});
test("(v378) anything the phone sends forgets the fingerprint: a set the server refused is replaced by the server's copy at the next tick, as before", async () => {
  const c = await clientStart(); await tickC(c); assert.strictEqual((await tickC(c)).read, 0);
  const refuse = async () => { const e = new Error("row gone"); e.code = "P0001"; throw e; };
  c.sb.rpcs.client_log_set = refuse; c.sb.rpcs.client_set_weights = refuse;
  const w = maps.trainings.get("w1"); w.rows[0].weights = ["135"]; w.rows[0].repsDone = ["8"]; maps.pendingWeightRows.set("w1", new Set(["sq"])); maps.dirty.set("trainings/w1", 1);
  fns.flushOne("trainings", "w1"); await settle();
  assert.ok(c.sb.log.some((l) => l.rpc === "client_log_set" || l.rpc === "client_set_weights"), "the set went to the server, which refused it");
  const r = await tickC(c); assert.strictEqual(r.read, 1, "the tick after a send downloads everything, though the fingerprint is the same");
  assert.deepStrictEqual(maps.trainings.get("w1").rows[0].weights || [], [], "the server's copy came back");
  assert.strictEqual((await tickC(c)).read, 0, "and the tick after that is small again");
  quiet();
});
test("(v418, older since v378) the coach's change to the workout the client has in hand is passed over at that tick (a box on it has the focus, or a finger is down on it): while it stays in hand the ticks download nothing (a new read would only leave it again), and the first one that finds it free downloads everything again and takes it, though the fingerprint is the same; then small again", async () => {
  const rows = document.getElementById("rows"), wasIn = rows.contains, wasEl = document.activeElement, wasHand = ui.handOn, title = () => maps.trainings.get("w1").title;
  try {
    for (const how of ["box", "finger"]) {
      const c = await clientStart(); await tickC(c); assert.strictEqual((await tickC(c)).read, 0); const minute = () => { app.set({ renderedTraining: "w1" }); return tickC(c); };   // (w1 on screen)
      if (how === "box") { rows.contains = () => true; document.activeElement = { tagName: "INPUT", readOnly: false, selectionStart: 0, selectionEnd: 0, blur() {} }; } else ui.handOn = () => true;
      c.srv.data.trainings[0].data.title = "Upper"; c.srv.stamp = "fp-2";
      const over = await minute(); assert.deepStrictEqual([over.read, title()], [1, "Legs"], how + ": left for later");
      for (let n = 0; n < 2; n++) { const still = await minute(); assert.deepStrictEqual([still.asked, still.read, title()], [1, 0, "Legs"], how + ": in hand still"); }
      rows.contains = wasIn; document.activeElement = wasEl; ui.handOn = () => false;
      const next = await minute(); assert.deepStrictEqual([next.read, title()], [1, "Upper"], how + ": taken at the next minute's tick (it waited for the client's next send, or 15 minutes)");
      assert.strictEqual((await minute()).read, 0, "and the tick after that is small again");
    }
  } finally { rows.contains = wasIn; document.activeElement = wasEl; ui.handOn = wasHand; quiet(); }
});
test("(v418, older since v378) a set of the client's on its way as the minute's read comes: the coach's change to that workout is left for later with it, and comes at the first minute's tick after the set's answer (it waited for the client's next send, or 15 minutes), whether that answer comes after the read or while it is out; until it comes the ticks download nothing", async () => {
  const minute = async (c) => { const { read, asked } = c.srv; await fns.syncDownNow(true); return [c.srv.asked - asked, c.srv.read - read, maps.trainings.get("w1").title]; };   // (no waiting for the set: it is out)
  for (const when of ["after the read", "during the read"]) {
    let answer = null; const c = await clientStart(); await tickC(c); assert.strictEqual((await tickC(c)).read, 0);
    c.srv.data.trainings[0].data.title = "Upper"; c.srv.stamp = "fp-2";
    c.sb.rpcs.client_log_set = async (a) => { Object.assign(c.srv.data.trainings[0].data.rows[0], { weights: a.p_weights, repsDone: a.p_reps, setsDone: a.p_sets_done }); c.srv.stamp = "fp-3"; await new Promise((done) => { answer = done; }); return a.p_seq; };   // the server has it at once, its answer takes its time
    if (when === "during the read") { const read = c.sb.rpcs.client_my_data; c.sb.rpcs.client_my_data = async () => { const all = await read(); if (answer) { const go = answer; answer = null; await new Promise((r) => setTimeout(r, 12)); go(); await tick(20); } return all; }; }   // (12 ms: the answer's time and the read's own must differ)
    Object.assign(maps.trainings.get("w1").rows[0], { weights: ["135"], repsDone: ["8"], setsDone: 1 }); maps.pendingWeightRows.set("w1", new Set(["sq"])); maps.dirty.set("trainings/w1", 1); fns.flushOne("trainings", "w1"); await tick(20);
    assert.ok(answer, when + ": the set is out"); assert.deepStrictEqual(await minute(c), [1, 1, "Legs"], when + ": left for later");
    if (when === "after the read") { assert.deepStrictEqual(await minute(c), [1, 0, "Legs"], "no answer yet: a new read would only leave it again"); answer(); await settle(); }
    assert.deepStrictEqual(await minute(c), [1, 1, "Upper"], when + ": and then it comes"); assert.deepStrictEqual(maps.trainings.get("w1").rows[0].weights, ["135"]); assert.deepStrictEqual(await minute(c), [1, 0, "Upper"], when + ": and the tick after that is small again");
  }
  quiet();
});
test("(v418, older since v378) the same with a workout that the coach deleted meanwhile, or that a pause hides with all the others: it leaves the phone at the first minute's tick after the set's answer (the phone kept it until the client's next send, or 15 minutes)", async () => {
  for (const how of ["deleted", "paused"]) {
    let answer = null; const c = await clientStart(); await tickC(c); assert.strictEqual((await tickC(c)).read, 0); const minute = async () => { const read = c.srv.read; await fns.syncDownNow(true); return [c.srv.read - read, [...maps.trainings.keys()].sort().join(" ")]; };
    c.sb.rpcs.client_log_set = async (a) => { await new Promise((done) => { answer = done; }); return a.p_seq; };
    Object.assign(maps.trainings.get("w1").rows[0], { weights: ["135"], repsDone: ["8"], setsDone: 1 }); maps.pendingWeightRows.set("w1", new Set(["sq"])); maps.dirty.set("trainings/w1", 1); fns.flushOne("trainings", "w1"); await tick(20); assert.ok(answer, how + ": the set is out");
    if (how === "deleted") c.srv.data.trainings.shift(); else { c.srv.data.trainings = []; c.srv.data.clients[0].data.paused = true; } c.srv.stamp = "fp-3";
    const read = c.sb.rpcs.client_my_data; c.sb.rpcs.client_my_data = async () => { const all = await read(); if (answer) { const go = answer; answer = null; await new Promise((r) => setTimeout(r, 12)); go(); await tick(20); } return all; };
    assert.deepStrictEqual(await minute(), [1, how === "deleted" ? "w1 w2" : "w1"], how + ": its answer came while the read was out: kept for now");
    assert.deepStrictEqual(await minute(), [1, how === "deleted" ? "w2" : ""], how + ": and then it goes"); assert.strictEqual((await minute())[0], 0, how + ": and the tick after that is small again");
  }
  quiet();
});
test("(v418, older since v378) the same with a workout that the coach deleted while the client's video for it was on its way: it stays as long as the video does, at no cost, and leaves at the first minute's tick after the client took that video back", async () => {
  const c = await clientStart(); await tickC(c); assert.strictEqual((await tickC(c)).read, 0); const minute = async () => { const read = c.srv.read; await fns.syncDownNow(true); return [c.srv.read - read, maps.trainings.has("w1")]; };
  maps.trainings.get("w1").rows[0].posts = [{ id: "p1", at: "2026-10-01T10:00:00.000Z", q: "prep", video: { secs: 5, w: 10, h: 10, type: "mp4" } }];
  c.srv.data.trainings = c.srv.data.trainings.filter((x) => x.id !== "w1"); c.srv.stamp = "fp-del"; assert.deepStrictEqual([await minute(), await minute()], [[1, true], [0, true]], "the video is still being made ready");
  delete maps.trainings.get("w1").rows[0].posts; assert.deepStrictEqual([await minute(), await minute()], [[1, false], [0, false]], "taken back before it was sent"); quiet();
});
test("(v418) that deleted workout with a note of the client's on it, on a server that does not have the notes' rule yet: the note waits on the phone, at no cost (with the workout among those left for later, each minute asked for a send that cannot go, and read everything for it)", async () => {
  const c = await clientStart(); await tickC(c); assert.strictEqual((await tickC(c)).read, 0); const w1 = () => maps.trainings.get("w1"), r = w1().rows[0]; r.posts = [{ id: "p1", at: "2026-10-01T10:00:00.000Z", text: "my words", q: "send" }]; maps.pendingPostRows.set("w1", new Set([r.id]));
  c.srv.data.trainings = c.srv.data.trainings.filter((x) => x.id !== "w1"); c.srv.stamp = "fp-del"; const reads = []; for (let i = 0; i < 6; i++) reads.push((await tickC(c)).read);
  assert.strictEqual(app.get().postMissing, true); assert.deepStrictEqual(reads.slice(2), [0, 0, 0, 0], "its first two ticks read, then none: " + reads); assert.strictEqual(w1().rows[0].posts[0].text, "my words"); quiet();
});
test("(v418, older since v378) the same with the client's own record: the units the client just chose are on their way as the minute's read comes; what the coach changed on the record comes at the first minute's tick after their answer, and the choice stands", async () => {
  let answer = null; const c = await clientStart(); await tickC(c); assert.strictEqual((await tickC(c)).read, 0); const me = () => { const r = maps.clients.get("c1"); return [r.name, r.unit]; };
  const minute = async () => { const read = c.srv.read; await fns.syncDownNow(true); return [c.srv.read - read, ...me()]; };
  c.srv.data.clients[0].data.name = "Janet Testperson"; c.srv.stamp = "fp-2";
  c.sb.rpcs.client_set_profile = async (a) => { c.srv.data.clients[0].data[a.p_key] = a.p_value; c.srv.stamp = "fp-3"; await new Promise((done) => { answer = done; }); return null; };
  maps.clients.get("c1").unit = "kg"; maps.pendingProfile.set("c1", new Set(["unit"])); maps.dirty.set("clients/c1", 1); fns.flushOne("clients", "c1"); await tick(20);
  assert.ok(answer, "the choice is out"); assert.deepStrictEqual(await minute(), [1, "Jane Testperson", "kg"], "left for later"); assert.deepStrictEqual(await minute(), [0, "Jane Testperson", "kg"], "no answer yet: a new read would only leave it again");
  answer(); await settle(); assert.deepStrictEqual(await minute(), [1, "Janet Testperson", "kg"], "and then it comes"); assert.deepStrictEqual(await minute(), [0, "Janet Testperson", "kg"], "and the tick after that is small again");
  quiet();
});
test("(v378) the phone's time zone is still reported on a minute that downloads nothing", async () => {
  const old = new Date(Date.now() - 2 * 3600e3).toISOString();      // Lisbon: none of the nine zones the suite runs in, so the report is always due
  const sent = [], c = await clientStart({ me: { choices: { zone: { state: "allow", at: old, by: "client" } }, zone: { zone: "Europe/Lisbon", at: old } }, rpcs: { client_set_zone: async (a) => { sent.push(a.p_zone); return null; } } });
  await tickC(c);                                                      // a full read: its report, as always
  const n = sent.length, r = await tickC(c);
  assert.strictEqual(r.read, 0, "a minute with nothing to download");
  assert.strictEqual(sent.length, n + 1, "the report still went (before v378 it went from the full read every minute did)");
  quiet();
});
