// v329 (R28-DAT-3, the owner's pick A of 26 Nov 2026, after pictures: "keep it and tell me"): a whole workout deleted on a device that has
// not synced since the client logged a set on it, finished it or skipped it stays, with what she did, and the coach is told. His Delete with a
// signal reads the server's copy first (keepCheck, keptOnTap: the page stays and the message shows); the deletion itself goes only as this
// device last read the workout (the stamp, as a save is guarded), so a Delete sent later (queued with no signal, across a relaunch) is
// checked again when it goes. Delete client takes her workouts whatever she did; a tidying of an empty workout is kept without a word.
// Made-up people only.
import fs from "node:fs";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { byId, el } from "./env.js";
import { ui } from "../app/state.js";
import { fmtDate } from "../app/util.js";
import { TEMPLATES_ID } from "../app/model.js";                                  // (after load.js, whose env.js stand-ins the app needs at import)
const app = await load();
const { fns, maps } = app;
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const C = "6b1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", W = "8c2a1b3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d", T = TEMPLATES_ID;
const AT = "2026-11-18T08:00:00.000Z", DONE = "2026-11-25T18:20:00.000Z";
const row = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const legs = (extra = {}) => ({ id: W, clientId: C, title: "Legs", date: "2026-11-25", createdAt: AT, completedAt: null, skippedAt: null, rows: [row("r1", "1", "Back squat"), row("r2", "2", "Leg curl"), row("r3", "3", "Seated calf raise")], ...extra });
const logged = (n) => ({ weights: Array(n).fill("100"), repsDone: Array(n).fill("10"), setsDone: n, done: n >= 3 });
const finishedLegs = () => legs({ completedAt: DONE, completedBy: "client", rows: [row("r1", "1", "Back squat", logged(3)), row("r2", "2", "Leg curl", logged(3)), row("r3", "3", "Seated calf raise", logged(3))] });
const deletes = (sb) => sb.log.filter((e) => e.op === "delete").length;
let told = [];
const spy = () => { told = []; const was = ui.keptWorkout; ui.keptWorkout = (id, kept, how) => told.push({ id, how, finished: kept.finished, skipped: kept.skipped, sets: kept.sets }); return () => { ui.keptWorkout = was; }; };
const coachOn = async (sb, first = legs()) => {                                       // the coach's Mac, signed in, after a sync that read Ava's Legs as it was then
  stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" }); sb.seed("ft_trainings", W, first, { client_id: C });
  await fns.syncDownNow(); await settle();
};
const herPhone = async (sb, data) => { await sb.from("ft_trainings").update({ data }).eq("id", W); };   // her rule writes the server's copy (its stamp moves)

test("his Delete of a workout the client finished since this device read it: the deletion is refused, the workout stays here with her 9 sets, and he is told (the Delete was his)", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    await herPhone(sb, finishedLegs());                                // Ava finished Legs on her phone; the Mac has not synced since
    fns.deleteRec("trainings", W, "asked"); await settle();
    const t = maps.trainings.get(W);
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), !!t, t && t.completedAt, t && t.rows.reduce((n, r) => n + r.setsDone, 0)], [true, true, DONE, 9], "the server keeps it, and so does this device, as she did it");
    assert.deepStrictEqual(told, [{ id: W, how: "asked", finished: true, skipped: false, sets: 9 }], "he is told once, with what she did");
    assert.deepStrictEqual([maps.deleting.has("trainings/" + W), maps.dirty.has("trainings/" + W), maps.deletedHere.has("trainings/" + W), maps.delHow.has("trainings/" + W)], [false, false, false, false], "nothing left waiting to delete it");
    assert.strictEqual(maps.seenAt.get("trainings/" + W), sb.tables.ft_trainings.get(W).updated_at, "read as the server holds it now: deleted again, it goes");
    told = []; fns.deleteRec("trainings", W, "asked"); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.length], [false, false, 0], "deleted again, knowing what goes with it: gone");
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("a set logged or a skip since: kept the same way; a change of his other device only (a new name): the Delete goes", async () => {
  for (const [what, data, gone] of [
    ["two sets logged", legs({ rows: [row("r1", "1", "Back squat", logged(2)), row("r2", "2", "Leg curl"), row("r3", "3", "Seated calf raise")] }), false],
    ["skipped, with her reason", legs({ skippedAt: DONE, skipReason: "Sick" }), false],
    ["an exercise finished early, nothing logged", legs({ rows: [row("r1", "1", "Back squat", { done: true }), row("r2", "2", "Leg curl"), row("r3", "3", "Seated calf raise")] }), false],
    ["his iPad renamed it", legs({ title: "Legs and core" }), true],
  ]) {
    const sb = makeSupabase(); await coachOn(sb); const undo = spy();
    try {
      await herPhone(sb, data); fns.deleteRec("trainings", W, "asked"); await settle();
      assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.length], gone ? [false, false, 0] : [true, true, 1], what);
    } finally { undo(); stop(); app.reset(); localStorage.clear(); }
  }
});

test("a Delete made with no signal, the app closed and opened again, then sent once the signal is back: checked as it goes, kept, and he is told (how it was asked travels with the queue)", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    sb.setFail({ times: 1000, message: "TypeError: Failed to fetch" });
    fns.deleteRec("trainings", W, "asked"); await settle();
    const q = JSON.parse(localStorage.getItem("fiala.pending.v1"));
    assert.deepStrictEqual([q.gone, q.goneHow.map((e) => e.slice(0, 2)), JSON.parse(q.goneHow[0][2]).title], [["trainings/" + W], [["trainings/" + W, "asked"]], "Legs"], "the queue on the device holds the Delete, that it was his, and the workout as the Mac held it");
    stop(); app.reset(); localStorage.setItem("fiala.pending.v1", JSON.stringify(q)); sb.setFail(null);   // closed; opened again with signal
    app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" } });
    maps.clients.set(C, { id: C, name: "Ava Example", unit: "lb" }); maps.trainings.set(W, legs());   // the device copy saved before the Delete
    fns.restorePending();
    assert.deepStrictEqual([maps.deleting.has("trainings/" + W), maps.delHow.get("trainings/" + W).how], [true, "asked"], "the Delete is waiting again, still his");
    await herPhone(sb, finishedLegs());                                // she finished it meanwhile
    for (const k of [...maps.dirty.keys()]) { const [kind, id] = k.split("/"); fns.flushOne(kind, id); }
    await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.map((x) => x.how)], [true, true, ["asked"]], "kept, and he is told");
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("a Delete over a copy that already showed her work stands: what she did before this device read it is no news (only what came since keeps it)", async () => {
  const sb = makeSupabase(); await coachOn(sb, finishedLegs()); const undo = spy();   // the Mac read Legs finished, with her 9 sets
  try {
    await herPhone(sb, { ...finishedLegs(), title: "Legs (iPad)" });  // his iPad renamed it since: the stamp moved, nothing of hers did
    fns.deleteRec("trainings", W, "asked"); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.length], [false, false, 0], "deleted, as the question said: with everything logged on it");
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("the workout page's Delete with a signal, the server read and nothing new; she finishes before the deletion goes: the deletion's own check keeps it, and he is told (his own Delete)", async () => {
  const H = {};
  for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
  const answer = (id) => { for (const fn of [...(H[id] || [])]) fn({}); };
  const sb = makeSupabase(); await coachOn(sb, legs({ rows: [] })); const undo = spy();
  const from = sb.from; sb.from = (t) => { const b = from(t); const del = b.delete; b.delete = () => { const r = sb.tables.ft_trainings.get(W); if (r && !r.data.completedAt) { r.data = legs({ rows: [], completedAt: DONE }); r.updated_at = "2026-10-13T00:00:59Z"; } return del(); }; return b; };   // her finish lands just before his deletion
  try {
    app.set({ view: { name: "training", id: W }, renderedTraining: null }); fns.setPreview(false); fns.render();
    const yes = fns.askDelete(W); await tick(400); answer("askYes");
    assert.strictEqual(await yes, true, "nothing new when the server was read: deleted, up to her page");
    await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.map((x) => [x.how, x.finished])], [true, true, [["asked", true]]], "the deletion's own check kept it, and he is told");
  } finally { sb.from = from; undo(); byId.delete("askYes"); byId.delete("askNo"); stop(); app.reset(); localStorage.clear(); }
});

test("his own set, saved with its answer lost, then his Delete: his own work is never news (the copy he held at the Delete counts), so the Delete goes", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    const from = sb.from; sb.from = (t) => { const b = from(t); const up = b.update; b.update = (...a) => { up(...a); const go = b.then; b.then = (res, rej) => go(() => res({ data: null, error: { message: "network timeout" } }), rej); return b; }; return b; };   // one bar: his save lands, its answer never comes back
    const t = maps.trainings.get(W); t.rows[0].weights = ["135", "135"]; t.rows[0].repsDone = ["10", "10"]; t.rows[0].setsDone = 2; maps.trainerTouched.set(W, new Set(["r1"])); fns.scheduleSave("trainings", W, 0); await settle();
    sb.from = from;
    assert.deepStrictEqual(sb.tables.ft_trainings.get(W).data.rows[0].weights, ["135", "135"], "(his sets reached the server)");
    assert.strictEqual(await fns.keepCheck(W), null, "at his tap too: the sets on his screen are his, no news");
    fns.deleteRec("trainings", W, "asked"); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.length], [false, false, 0], "his own sets are no news: deleted, and nothing said");
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("Restore sends a workout's waiting Delete first (it goes only as this device last read it): landed, the restore goes on; still waiting, there is no restore yet", async () => {
  const sb = makeSupabase(); await coachOn(sb);
  try {
    const backup = { app: "fiala-trainings", format: 1, clients: {}, trainings: { [W]: JSON.parse(JSON.stringify(maps.trainings.get(W))) } };
    sb.setFail({ times: 100000, message: "TypeError: Failed to fetch" }); fns.deleteRec("trainings", W, "asked"); await settle();
    assert.strictEqual(await fns.restoreReady(backup), false, "no signal: the Delete still waits, so no restore");
    sb.setFail(null);
    assert.strictEqual(await fns.restoreReady(backup), true, "with signal: the Delete goes first, then the restore");
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.deleting.size], [false, 0]);
  } finally { stop(); app.reset(); localStorage.clear(); }
});

test("another page's Delete, taken on here with its queue (that page discarded): still his own, so kept and told when she finished it meanwhile", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    const stamp = maps.seenAt.get("trainings/" + W), doc = maps.seenDoc.get("trainings/" + W);
    localStorage.setItem("fiala.pending.tab", "other-tab");
    localStorage.setItem("fiala.pending.v1", JSON.stringify({ tab: "other-tab", owner: "coach@x.com", dirty: ["trainings/" + W], recs: [], gone: ["trainings/" + W], goneHow: [["trainings/" + W, "asked"]], stamps: [["trainings/" + W, stamp]], docs: [["trainings/" + W, doc]] }));
    await herPhone(sb, finishedLegs());
    fns.persistPending(); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.map((x) => x.how)], [true, true, ["asked"]]);
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("a tidying of a workout empty here that she filled since is kept without a word; Delete client takes her workouts whatever she did; a template goes in one request as before", async () => {
  { const sb = makeSupabase(); await coachOn(sb); const undo = spy();
    try { await herPhone(sb, finishedLegs()); fns.deleteRec("trainings", W); await settle();
      assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.map((x) => x.how)], [true, true, [""]], "a tidying: kept, and the screen says nothing (main.js tells only his own Delete)");
    } finally { undo(); stop(); app.reset(); localStorage.clear(); } }
  { const sb = makeSupabase(); await coachOn(sb); const undo = spy();
    try { await herPhone(sb, finishedLegs()); fns.deleteClient(C); await settle();
      assert.deepStrictEqual([sb.tables.ft_trainings.has(W), sb.tables.ft_clients.has(C), maps.trainings.has(W), told.length], [false, false, false, 0], "Delete client: her workouts go with her, finished or not");
    } finally { undo(); stop(); app.reset(); localStorage.clear(); } }
  { const sb = makeSupabase(); await coachOn(sb); const undo = spy();
    try { maps.clients.delete(C); maps.deleting.add("clients/" + C); await herPhone(sb, finishedLegs()); fns.deleteRec("trainings", W, "asked"); await settle();   // (as Delete client leaves it: her record gone from here, its deletion waiting)
      assert.deepStrictEqual([sb.tables.ft_trainings.has(W), told.length], [false, 0], "her client deleted here meanwhile: nothing to keep it for");
    } finally { undo(); stop(); app.reset(); localStorage.clear(); } }
  { const sb = makeSupabase(); await coachOn(sb); const undo = spy();
    try { sb.seed("ft_clients", T, { id: T, name: "Templates" }); sb.seed("ft_trainings", "tp1", { id: "tp1", clientId: T, title: "Push", rows: [] }, { client_id: T }); await fns.syncDownNow(); await settle();
      const before = deletes(sb); fns.deleteRec("trainings", "tp1"); await settle();
      assert.deepStrictEqual([sb.tables.ft_trainings.has("tp1"), deletes(sb) - before, sb.log.filter((e) => e.op === "delete").pop().filters.length], [false, 1, 1], "a template: one request, by its id alone: " + JSON.stringify(sb.log.filter((e) => e.op === "delete")));
    } finally { undo(); stop(); app.reset(); localStorage.clear(); } }
});

test("no stamp kept for it (a relaunch that lost it): the server's copy is read before anything is deleted; work of hers there keeps it", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    await herPhone(sb, finishedLegs()); maps.seenAt.delete("trainings/" + W); maps.seenDoc.delete("trainings/" + W);
    fns.deleteRec("trainings", W, "asked"); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.length], [true, true, 1]);
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("a Delete the server applied whose answer was lost (cancelled at its deadline): sent again, it finds the workout gone and stops, nothing kept and no failure", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    const was = sb.from; let first = true;
    sb.from = (t) => { const b = was(t); const del = b.delete; b.delete = () => { const d = del(); if (!first) return d; first = false; const then = d.then; d.then = (res, rej) => then.call(d, () => res({ data: null, error: { message: "AbortError: signal is aborted without reason" } }), rej); return d; }; return b; };   // the first deletion lands, its answer never comes back
    fns.deleteRec("trainings", W, "asked"); await settle(); await tick(2500); await settle();
    sb.from = was;
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W), told.length, app.get().failed, maps.deleting.has("trainings/" + W)], [false, false, 0, false, false]);
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("with a signal, his Delete reads the server first (keepCheck): her finish there is news; nothing new, or no answer, is none", async () => {
  const sb = makeSupabase(); await coachOn(sb);
  try {
    assert.strictEqual(await fns.keepCheck(W), null, "nothing new");
    await herPhone(sb, finishedLegs());
    const k = await fns.keepCheck(W);
    assert.deepStrictEqual(k && [k.finished, k.sets, k.doc.completedAt, k.stamp], [true, 9, DONE, sb.tables.ft_trainings.get(W).updated_at], "her finish, her 9 sets, the copy and its stamp");
    sb.setFail({ times: 5, message: "TypeError: Failed to fetch" }); assert.strictEqual(await fns.keepCheck(W), null, "no signal: none (the queue checks again as it sends)"); sb.setFail(null);
    app.set({ clientMode: true }); assert.strictEqual(await fns.keepCheck(W), null, "never on a client's phone"); app.set({ clientMode: false });
  } finally { stop(); app.reset(); localStorage.clear(); }
});

test("the workout page's Delete workout with a signal: she finished it since; the page stays, now with her sets, nothing is deleted", async () => {
  const H = {};
  for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
  const answer = (id) => { for (const fn of [...(H[id] || [])]) fn({}); };
  const sb = makeSupabase(); await coachOn(sb, legs({ rows: [] }));   // (no exercises: the tests' stand-in page draws no set boxes)
  try {
    app.set({ view: { name: "training", id: W }, renderedTraining: null }); fns.setPreview(false); fns.render();
    await herPhone(sb, legs({ rows: [], completedAt: DONE, completedBy: "client" }));
    const before = deletes(sb);
    const yes = fns.askDelete(W); await tick(400); answer("askYes");
    assert.strictEqual(await yes, false, "nothing deleted");
    const t = maps.trainings.get(W);
    assert.deepStrictEqual([app.get().view.name, app.get().view.id, t && t.completedAt, deletes(sb) - before, maps.deleting.size], ["training", W, DONE, 0, 0], "still on Legs, as she did it; no deletion sent");
  } finally { byId.delete("askYes"); byId.delete("askNo"); stop(); app.reset(); localStorage.clear(); }
});

test("no answer from the server at his tap, while a sync brought her finish onto this page after he chose Delete: still news to him, kept, nothing deleted (round 29)", async () => {
  const sb = makeSupabase(); await coachOn(sb, legs({ rows: [] }));
  try {
    app.set({ view: { name: "client", id: C } }); fns.render();
    const shown = { doc: maps.seenDoc.get("trainings/" + W), mine: JSON.stringify(maps.trainings.get(W)) };   // what he chose Delete on
    maps.trainings.set(W, legs({ rows: [], completedAt: DONE, completedBy: "client" }));                        // the sync's copy, landed under the question
    sb.setFail({ times: 100000, message: "TypeError: Failed to fetch" });                                       // and then no answer from the server
    assert.strictEqual(await fns.keptOnTap(W, shown), true, "kept");
    sb.setFail(null);
    assert.deepStrictEqual([maps.trainings.has(W), maps.deleting.size, sb.tables.ft_trainings.has(W)], [true, 0, true]);
  } finally { stop(); app.reset(); localStorage.clear(); }
});

test("the words (the owner's pick A, with the app's \"they\" for a client): finished, sets logged, one set, skipped with or without a reason, begun with nothing logged; named with its day when its page is not on screen", () => {
  maps.clients.set(C, { id: C, name: "Ava Example" });
  const t = legs(), w = (kept, here = true) => { const x = fns.keptWords(t, kept, here); return [x.title, x.texts[0], x.yes, x.one]; };
  assert.deepStrictEqual(w({ finished: true, sets: 9 }), ["Ava finished this workout", "It stays, with the 9 sets they logged. To remove it, delete it again.", "OK", true]);
  assert.deepStrictEqual(w({ sets: 2 }).slice(0, 2), ["Ava logged sets on this workout", "It stays, with the 2 sets they logged. To remove it, delete it again."]);
  assert.deepStrictEqual(w({ sets: 1 }).slice(0, 2), ["Ava logged sets on this workout", "It stays, with the set they logged. To remove it, delete it again."]);
  assert.deepStrictEqual(w({ skipped: true, sets: 0, reason: "Sick" }).slice(0, 2), ["Ava skipped this workout", "It stays, with their reason. To remove it, delete it again."]);
  assert.deepStrictEqual(w({ skipped: true, sets: 0, reason: "" }).slice(0, 2), ["Ava skipped this workout", "It stays. To remove it, delete it again."]);
  assert.deepStrictEqual(w({ sets: 0 }).slice(0, 2), ["Ava started this workout", "It stays. To remove it, delete it again."]);
  assert.deepStrictEqual(w({ finished: true, sets: 0 }).slice(0, 2), ["Ava finished this workout", "It stays. To remove it, delete it again."]);
  assert.strictEqual(w({ finished: true, sets: 9 }, false)[0], "Ava finished Legs on " + fmtDate("2026-11-25"), "not on its page: named, with its day");
  maps.clients.clear();
});

test("main.js tells him only for his own Delete, never on a client's phone, and never over another question", () => {
  const hook = src.slice(src.indexOf("keptWorkout: (id, kept, how) => {"), src.indexOf("keptWorkout: (id, kept, how) => {") + 700);
  assert.ok(hook.includes('if (how !== "asked" || S.clientMode) return;'), "his own Delete only");
  assert.ok(hook.includes("if (askOpen || paOpen || S.asking || rowHolds()) { setTimeout(say, 400); return; }"), "after any question that is up, and no finger holding a row (round 29, F5)");
});
