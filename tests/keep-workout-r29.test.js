// Round 29 (lens dat3) on R28-DAT-3, "keep it and tell me": W1/W2 (F1) a sync landing under his Delete question or while his Delete reads the server made
// her work look seen, and her finish or sets went with no word; F2 the week's filing of a missed workout is nothing she did; F3 a tidying of a workout
// empty here that his other device filled since; F4 a sync read begun before a kept Delete; F5 the kept alert under a finger; F6 the preview's Delete
// dropped when the preview closed during the read. Made-up people only.
import fs from "node:fs";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { byId, el } from "./env.js";
import { ui } from "../app/state.js";
import { today } from "../app/util.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const C = "6b1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c", W = "8c2a1b3d-4e5f-4a6b-9c7d-8e9f0a1b2c3d";
const AT = "2026-11-18T08:00:00.000Z", DONE = "2026-11-25T18:20:00.000Z";
const row = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const legs = (extra = {}) => ({ id: W, clientId: C, title: "Legs", date: "2026-11-25", createdAt: AT, completedAt: null, skippedAt: null, rows: [row("r1", "1", "Back squat"), row("r2", "2", "Leg curl"), row("r3", "3", "Seated calf raise")], ...extra });
const logged = (n) => ({ weights: Array(n).fill("100"), repsDone: Array(n).fill("10"), setsDone: n, done: n >= 3 });
let told = [];
const spy = () => { told = []; const was = ui.keptWorkout; ui.keptWorkout = (id, kept, how) => told.push({ id, how, finished: kept.finished, skipped: kept.skipped, sets: kept.sets }); return () => { ui.keptWorkout = was; }; };
const coachOn = async (sb, first = legs()) => {
  stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: C }, tab: "workouts" });
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" }); sb.seed("ft_trainings", W, first, { client_id: C });
  await fns.syncDownNow(); await settle();
};
const herPhone = async (sb, data) => { await sb.from("ft_trainings").update({ data }).eq("id", W); };
const buttons = () => {
  const H = {};
  for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
  return { answer: (id) => { for (const fn of [...(H[id] || [])]) fn({}); }, drop: () => { byId.delete("askYes"); byId.delete("askNo"); } };
};
// the first read of one workout (keepCheck's) is answered only after a sync of the whole account has landed (the minute's sync arriving while his Delete reads the server)
const syncDuringRead = (sb) => { const from = sb.from; let armed = true; sb.from = (t) => { const b = from(t); const ms = b.maybeSingle; b.maybeSingle = () => { ms(); if (t === "ft_trainings" && armed) { armed = false; const then = b.then; b.then = (res, rej) => fns.syncDownNow().then(() => then.call(b, res, rej)); } return b; }; return b; }; return () => { sb.from = from; }; };

test("W2 (the workout page): her finish lands on the server; he taps Delete; the minute's sync brings it in while his Delete reads the server: is her finished workout kept?", async () => {
  const sb = makeSupabase(); await coachOn(sb, legs({ rows: [] })); const undo = spy(); const q = buttons();
  try {
    app.set({ view: { name: "training", id: W }, renderedTraining: null }); fns.setPreview(false); fns.render();
    await herPhone(sb, legs({ rows: [], completedAt: DONE, completedBy: "client" }));
    const back = syncDuringRead(sb);
    const yes = fns.askDelete(W); await tick(400); q.answer("askYes");
    const r = await yes; back(); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W)], [true], "her finished workout was deleted with no word (the sync landed during keepCheck's read)");
  } finally { q.drop(); undo(); stop(); app.reset(); localStorage.clear(); }
});

test("W1 (a row's Delete on her page): she logs 2 sets; the sync brings them in while his Delete question is up; he taps Delete: are her sets kept?", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy(); const q = buttons();
  try {
    app.set({ view: { name: "client", id: C }, tab: "workouts", renderedTraining: null }); fns.render();
    const del = fns.rowMenu(W).find((it) => it.label === "Delete");
    const p = del.onPick(); await tick(50);
    await herPhone(sb, legs({ rows: [row("r1", "1", "Back squat", logged(2)), row("r2", "2", "Leg curl"), row("r3", "3", "Seated calf raise")] }));
    await fns.syncDownNow(); await tick(400);                          // the minute's sync, under the question
    const shownSets = maps.trainings.get(W).rows.reduce((n, r) => n + (r.setsDone || 0), 0);
    q.answer("askYes"); const r = await p; await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W)], [true], "her 2 sets were deleted with no word (the sync landed under the question)");
  } finally { q.drop(); undo(); stop(); app.reset(); localStorage.clear(); }
});

test("F2: the week's filing on her phone (client_miss_training: skippedAt + missed, nothing logged) is not something she did: his Delete goes, and nobody is told she skipped it", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    await herPhone(sb, legs({ skippedAt: DONE, missed: true }));          // her phone opened the app a week on: the workout filed itself as Missed
    fns.deleteRec("trainings", W, "asked"); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), told.length], [false, 0], "kept, and he was told \"Ava skipped this workout\"");
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("F2b: a skip she made herself on a filed workout's page still keeps it (her reason)", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    await herPhone(sb, legs({ skippedAt: DONE, missed: false, skipReason: "Sick" }));
    fns.deleteRec("trainings", W, "asked"); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), told.map((x) => x.skipped)], [true, [true]]);
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("F3: an empty workout the coach made on his iPad hours ago; he fills it there now; the Mac (synced a moment before) tidies its empty copy: the guarded delete is refused, reads the iPad's exercises, and deletes them anyway?", async () => {
  const OLD = new Date(Date.now() - 5 * 3600e3).toISOString(), DAY = new Date().toISOString().slice(0, 10);
  const sb = makeSupabase(); const undo = spy();
  try {
    stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
    app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts" });
    sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" }); sb.seed("ft_trainings", W, legs({ title: "", rows: [], createdAt: OLD, date: DAY }), { client_id: C });
    await fns.syncDownNow(); await settle();                            // the Mac on its Clients page: synced, the workout empty
    await herPhone(sb, legs({ title: "Push", rows: [row("r9", "1", "Bench press")], createdAt: OLD, date: DAY }));   // his iPad's save, a moment later
    app.set({ view: { name: "client", id: C }, tab: "workouts", renderedTraining: null }); fns.render(); await settle();   // he opens Ava on the Mac
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W)], [true], "the iPad's Push with Bench press went with the Mac's tidying");
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("F6: the preview's Delete workout; he closes the preview while the server is read: the Delete he confirmed is dropped with no word (the page's and the row's Delete go on)", async () => {
  const sb = makeSupabase(); await coachOn(sb, legs({ date: today() })); const undo = spy(); const q = buttons();   // v331: a workout still to do, dated today on this device's clock (25 Nov went to History from 3 Dec, a week past its day, and the preview offers no Delete there)
  try {
    app.set({ view: { name: "client", id: C }, tab: "workouts", renderedTraining: null }); fns.render();
    assert.strictEqual(fns.openPreview(W), true);
    const del = fns.previewItemsRaw(W).find((it) => it.label === "Delete workout");
    const from = sb.from; let armed = true; sb.from = (t) => { const b = from(t); const ms = b.maybeSingle; b.maybeSingle = () => { ms(); if (t === "ft_trainings" && armed) { armed = false; const then = b.then; b.then = (res, rej) => { fns.closePreview(); return then.call(b, res, rej); }; } return b; }; return b; };
    const p = del.onPick(); await tick(400); q.answer("askYes"); await p; sb.from = from; await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), maps.trainings.has(W)], [false, false], "his confirmed Delete did nothing");
  } finally { q.drop(); undo(); stop(); app.reset(); localStorage.clear(); }
});

test("F4: a sync whose read began before her finish lands after his queued Delete was kept: the list shows the copy from before her finish under the alert that says she finished it", async () => {
  const sb = makeSupabase(); await coachOn(sb); const undo = spy();
  try {
    let open, armedAt = null; const gate = new Promise((r) => { open = r; });
    const from = sb.from; let armed = true; sb.from = (t) => { const b = from(t); const rg = b.limit; b.limit = (n) => { rg(n); if (t === "ft_trainings" && armed && n === 1000) { armed = false; const then = b.then; let early = null; b.then = (res, rej) => { if (!early) { early = new Promise((r) => then.call(b, r)); armedAt = Date.now(); } return early.then(async (x) => { await gate; return x; }).then(res, rej); }; } return b; }; return b; };
    const sync = fns.syncDownNow(); const until = Date.now() + 5000; while (!armedAt && Date.now() < until) await tick(5);   // the minute's sync: its read of the workouts answered now, delivered late
    await tick(20);
    await herPhone(sb, legs({ completedAt: DONE, completedBy: "client", rows: [row("r1", "1", "Back squat", logged(3)), row("r2", "2", "Leg curl", logged(3)), row("r3", "3", "Seated calf raise", logged(3))] }));
    fns.deleteRec("trainings", W, "asked"); await settle();
    const kept = maps.trainings.get(W) && maps.trainings.get(W).completedAt;
    open(); await sync; sb.from = from; await tick(20);
    const t = maps.trainings.get(W);
    assert.deepStrictEqual([t && t.completedAt], [DONE], "the late answer put the copy from before her finish back");
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("F2c: her own skip of a workout that had filed itself (Undo, then Skip with a reason) is news: kept, and he is told", async () => {
  const sb = makeSupabase(); await coachOn(sb, legs({ skippedAt: AT, missed: true })); const undo = spy();
  try {
    await herPhone(sb, legs({ skippedAt: DONE, missed: false, skipReason: "Travelling" }));
    fns.deleteRec("trainings", W, "asked"); await settle();
    assert.deepStrictEqual([sb.tables.ft_trainings.has(W), told.map((x) => x.skipped)], [true, [true]]);
  } finally { undo(); stop(); app.reset(); localStorage.clear(); }
});

test("F3b: the same tidying where the iPad changed nothing that fills it (only its day): still deleted; and his own Delete of an empty workout the iPad filled goes, as he asked", async () => {
  const OLD = new Date(Date.now() - 5 * 3600e3).toISOString(), DAY = new Date().toISOString().slice(0, 10);
  for (const [how, data, gone] of [["", legs({ title: "", rows: [], createdAt: OLD, date: DAY, note: "x" }), true], ["asked", legs({ title: "Push", rows: [row("r9", "1", "Bench press")], createdAt: OLD, date: DAY }), true]]) {
    const sb = makeSupabase(); const undo = spy();
    try {
      stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
      app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts" });
      sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" }); sb.seed("ft_trainings", W, legs({ title: "", rows: [], createdAt: OLD, date: DAY }), { client_id: C });
      await fns.syncDownNow(); await settle();
      await herPhone(sb, data); fns.deleteRec("trainings", W, how); await settle();
      assert.deepStrictEqual([sb.tables.ft_trainings.has(W), told.length], [!gone, 0], how || "tidying");
    } finally { undo(); stop(); app.reset(); localStorage.clear(); }
  }
});

test("F5: the alert for a queued Delete that was kept waits for a finger holding a row, and its redraw waits for a swipe, as a sync's does", () => {
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  const hook = src.slice(src.indexOf("keptWorkout: (id, kept, how) => {"), src.indexOf("keptWorkout: (id, kept, how) => {") + 800);
  assert.ok(hook.includes("S.renderedTraining = null; renderUnlessSwiping();"), "redrawn as a sync redraws (renderUnlessSwiping)");
  assert.ok(hook.includes("|| rowHolds()) { setTimeout(say, 400); return; }"), "not under a finger holding a row");
});
