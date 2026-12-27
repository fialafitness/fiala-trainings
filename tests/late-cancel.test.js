// v355 Late cancel. His ask, 5 Dec 2026: "if a client is in a package I want an option to skip that workout and it still count as if they did that
// ... just in case client skips last minute and I still have to charge them". His picks after the pictures in .claude/mockups/late-cancel/: in his
// workout's "…" (his app, either view), called Late cancel, in purple, right above Delete workout ("Maybe move it above delete workout"); the client
// sees only "Skipped"; missed workouts too (a no-show); "If client skips, it's always free"; "To make sure missed workouts are always free too unless I
// specifically click on" it; clients never get the option. The taps play in late-cancel-probe.mjs (its own process).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import * as M from "../app/model.js";
const { planProgress, sessionNo, inPersonCount, validateBackup } = M;
const missing = (name) => () => { throw new Error(name + " is not in model.js (before v355)"); };   /* (each test fails on its own on older code, never the whole file) */
const lateCancelled = M.lateCancelled || missing("lateCancelled"), countsAsSession = M.countsAsSession || missing("countsAsSession");
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "late-cancel-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const app = await load();
const { fns, maps } = app;
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };
const PLAN = { id: "pk1", name: "10 sessions", kind: "sessions", size: 10, startedOn: day(-30), adjust: 0 };
const W = (id, d, extra = {}) => ({ id, clientId: "c1", title: "Legs", date: day(d), createdAt: "2026-10-01T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson: true, rows: [], ...extra });
const doneAt = (d) => day(d) + "T18:00:00.000Z";
const MENU = ["Reschedule", "Add Note", "Copy workout", "Save as template", "—", "Weights in lb", "Weights in kg", "—", "purple Late cancel", "red Delete workout"];
const NO_LATE = MENU.filter((x) => x !== "purple Late cancel");

test("v355: only a finished In person workout or his Late cancel counts; a missed workout and the client's own skip are always free (his rule)", () => {
  const list = [W("a", -20, { completedAt: doneAt(-20) }), W("b", -15, { completedAt: doneAt(-15) }),
    W("herSkip", -12, { skippedAt: doneAt(-12) }),                                   /* the client's own skip: free */
    W("overdue", -3),                                                                /* missed, first week: free */
    W("filed", -14, { skippedAt: doneAt(-7), missed: true }),                        /* missed, filed after a week: free */
    W("stray", -2, { lateCancel: true }),                                            /* a mark with no skip (taken back on an old phone): free */
    W("late", -5, { skippedAt: doneAt(-5), lateCancel: doneAt(-5), skipReason: "Sick" }),  /* his Late cancel: counts */
    W("next", 2)];
  assert.deepStrictEqual(list.filter(countsAsSession).map((t) => t.id), ["a", "b", "late"]);
  assert.strictEqual(planProgress(PLAN, list).used, 3, "the package: 3 of 10");
  assert.deepStrictEqual([sessionNo(PLAN, list, list.find((t) => t.id === "late")).n, sessionNo(PLAN, list, list.find((t) => t.id === "next")).n], [3, 4], "the Late cancel takes its number by its day; the next session after it");
  assert.strictEqual(inPersonCount(list, day(0)).n, 3, "Sessions on Progress counts it too");
  assert.strictEqual(planProgress(PLAN, list.filter((t) => t.id !== "late")).used, 2, "without it: 2");
  assert.ok(!lateCancelled(W("x", 0, { lateCancel: doneAt(0), skippedAt: doneAt(0), completedAt: doneAt(0) })), "finished stands over a Late cancel: counted once, as finished");
  assert.strictEqual(planProgress(PLAN, [W("x", -1, { lateCancel: doneAt(-1), completedAt: doneAt(-1) })]).used, 1, "once, never twice (a sync leaves a finished workout with no skip: see below)");
  assert.strictEqual(planProgress(PLAN, [W("old", -40, { lateCancel: doneAt(-40), skippedAt: doneAt(-40) })]).used, 0, "before the package began: not this package's");
  assert.strictEqual(planProgress(PLAN, [W("np", -1, { inPerson: false, lateCancel: doneAt(-1), skippedAt: doneAt(-1) })]).used, 1, "his Late cancel counts whatever the In person mark says");
});

test("v355: his \"…\" (Coach and Client view alike): Late cancel in purple after a line, right above the red Delete workout; never in the client's app", () => {
  assert.deepStrictEqual(P.menuCoach, MENU, "his Coach view");
  assert.deepStrictEqual(P.menuPreview, MENU, "his Client view: the same (v354, one menu)");
  assert.deepStrictEqual(P.menuClient, ["Reschedule", "—", "Weights in lb", "Weights in kg"], "the client's app: as before");
  assert.ok(html.includes("  #whenPop .wopt.brand { color: var(--brand-text); }"), "the purple: the brand's text colour, as Delete takes --danger");
});

test("v355: offered on a workout still to do, a missed one in its first week and one filed as missed; never on the client's own skip, a finished workout, a client with no session package or one dated before the package began", () => {
  assert.deepStrictEqual(P.menuOverdue, MENU, "missed, first week");
  assert.deepStrictEqual(P.menuFiled, MENU.filter((x) => x !== "Reschedule"), "missed, filed after a week (no Reschedule there)");
  for (const k of ["menuHerSkip", "menuDone"]) assert.deepStrictEqual(P[k], NO_LATE.filter((x) => x !== "Reschedule"), k + ": none");
  for (const k of ["menuNoPlan", "menuMonthly", "menuBefore"]) assert.deepStrictEqual(P[k], NO_LATE, k + ": none");
  assert.deepStrictEqual(P.menuAfter, NO_LATE.filter((x) => x !== "Reschedule"), "once done, not offered again (Undo takes it back)");
});

test("v355: it asks first (his picture): the question names the session it counts as and what the client sees; a reason if he likes; Cancel changes nothing and the sheet is Skip's again", () => {
  assert.ok(P.picked, "the row is tapped");
  assert.deepStrictEqual(P.sheet, { up: true, title: "Late cancel?", lead: true, late: "This workout is skipped and still counts as session 4 of 10 in Jane’s package. Jane sees it as Skipped.", go: "Late cancel" });
  assert.deepStrictEqual(P.closed, { up: false, title: "Skip this workout?", lead: false, late: null, go: "Skip workout" }, "closed: Skip's words back");
  assert.deepStrictEqual(P.cancel, { sheet: { up: false, title: "Skip this workout?", lead: false, late: null, go: "Skip workout" }, skipped: false, used: 3 }, "Cancel: nothing changes");
  assert.strictEqual(P.sheetOverdue, "This workout is skipped and still counts as session 4 of 10 in Jane’s package. Jane sees it as Skipped.");
  assert.strictEqual(P.sheetFiled, "This missed workout still counts as session 3 of 10 in Jane’s package. Jane sees it as Missed.", "a filed missed one: by its day");
  const idx = html.indexOf('id="skipSheet"'), sk = html.slice(idx, html.indexOf("</div>\n</div>", idx));
  assert.ok(sk.includes('<p class="lead" id="skLead">') && sk.includes('<p class="lead" id="skLate" hidden></p>'), "the sheet's two leads");
});

test("v355: Late cancel skips it, counts it (3 to 4 of 10), keeps his reason, is saved as his own change; his page says Late cancel and the session; the next session reads 5", () => {
  assert.strictEqual(P.usedBefore, 3);
  assert.deepStrictEqual(P.stored, { skipped: true, late: true, reason: "Sick", missed: false, marked: ["lateCancel", "missed", "skipReason", "skippedAt"], saving: true });
  assert.strictEqual(P.mark, true, "the mark is the time of this very skip (round 45: a later skip, hers, is free)");
  assert.strictEqual(P.filedMark, true, "on a filed missed workout too: the filing's own skip");
  assert.strictEqual(P.usedAfter, 4);
  assert.deepStrictEqual([P.page.line, P.page.undo], ["Late cancel · Session 4 of 10 · Sick", true], "his look: Late cancel, the session, the reason; his Undo");
  assert.strictEqual(P.next.n, 5);
  assert.deepStrictEqual(P.overdue, { skipped: true, missed: false, late: true, used: 4, line: "Late cancel · Session 4 of 10" }, "a missed workout in its first week: counted, his line");
});

test("v355: the client sees only Skipped (his pick), with no Undo and no session pill; his Client view shows it as she does", () => {
  assert.deepStrictEqual(P.pageClient, { line: "Skipped · Sick", undo: false, pill: null }, "the client's app");
  assert.deepStrictEqual(P.pagePreview, { line: "Skipped · Sick", undo: false, pill: null }, "his Client view");
  assert.deepStrictEqual(P.filedClient, { line: "Missed", undo: false, pill: null }, "a filed missed one stays Missed for her");
});

test("v355: his Undo takes back the skip and the count; on a missed workout already filed, only the count (it stays Missed)", () => {
  assert.deepStrictEqual(P.undo, { skipped: false, late: false, reason: null, used: 3, line: null });
  assert.deepStrictEqual(P.filed.missed, true); assert.strictEqual(P.filed.late, true); assert.strictEqual(P.filed.used, 4);
  assert.deepStrictEqual(P.filedUndo, { skippedAt: P.filed.skippedAt, missed: true, late: false, used: 3 });
});

const coach = (sb) => { app.reset(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend }); maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb", plan: { ...PLAN } }); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };

test("v355 syncing: his Late cancel lands over the client's change made meanwhile; his other device's Late cancel is kept by a save that did not touch it; her phone takes it", async () => {
  const sb = makeSupabase(); coach(sb);
  const R = (w) => ({ id: "r1", label: "1", name: "Deadlift", sets: 3, reps: "5", rest: "90 sec", tempo: "", weights: w, repsDone: w.map(() => "5"), setsDone: w.length, done: false, note: "", alts: [] });
  sb.seed("ft_trainings", "T", W("T", 0, { rows: [R(["100"])] }), { client_id: "c1" }); maps.seenAt.set("trainings/T", "S0");   /* she logged a set meanwhile */
  const local = W("T", 0, { skippedAt: doneAt(0), lateCancel: doneAt(0), rows: [R([])] }); maps.trainings.set("T", local); fns.touchState("T", "skippedAt", "missed", "skipReason", "lateCancel");
  await fns.cloudBackend.set("trainings", "T", JSON.parse(JSON.stringify(local))); await settle();
  let saved = sb.tables.ft_trainings.get("T").data;
  assert.deepStrictEqual([lateCancelled(saved), saved.rows[0].weights], [true, ["100"]], "his Late cancel lands; her set stays");
  const sb2 = makeSupabase(); coach(sb2);
  sb2.seed("ft_trainings", "T", W("T", 0, { skippedAt: doneAt(0), lateCancel: doneAt(0) }), { client_id: "c1" }); maps.seenAt.set("trainings/T", "S0");
  const older = W("T", 0, { title: "Renamed" }); maps.trainings.set("T", older);   /* this device's copy from before the iPad's Late cancel, renamed here */
  await fns.cloudBackend.set("trainings", "T", JSON.parse(JSON.stringify(older))); await settle();
  saved = sb2.tables.ft_trainings.get("T").data;
  assert.deepStrictEqual([lateCancelled(saved), saved.title], [true, "Renamed"], "the iPad's Late cancel stays; the rename lands");
  assert.ok(lateCancelled(maps.trainings.get("T")), "and this device learns it");
  app.reset(); app.set({ clientMode: true, myClientId: "c1" }); maps.trainings.set("T", W("T", 0));
  fns.mergeDown(maps.trainings, "trainings", [{ id: "T", data: JSON.parse(JSON.stringify(saved)), updated_at: "S9" }], true, Date.now());
  assert.ok(lateCancelled(maps.trainings.get("T")), "her phone takes it (so her package count goes up)");
});

test("v355 syncing: her finish that reached the server first stands over his Late cancel, counted once, and the mark goes", async () => {
  const sb = makeSupabase(); coach(sb);
  sb.seed("ft_trainings", "T", W("T", 0, { completedAt: doneAt(0), completedBy: "client" }), { client_id: "c1" }); maps.seenAt.set("trainings/T", "S0");
  const local = W("T", 0, { skippedAt: doneAt(0), lateCancel: doneAt(0) }); maps.trainings.set("T", local); fns.touchState("T", "skippedAt", "missed", "skipReason", "lateCancel");
  await fns.cloudBackend.set("trainings", "T", JSON.parse(JSON.stringify(local))); await settle();
  const saved = sb.tables.ft_trainings.get("T").data;
  assert.deepStrictEqual([!!saved.completedAt, "skippedAt" in saved && !!saved.skippedAt, "lateCancel" in saved], [true, false, false], "finished, not skipped, no mark");
  assert.strictEqual(planProgress(PLAN, [saved]).used, 1, "one session, not two");
});

test("v355: a backup carries the mark (round 45: the time of the skip it marks); one that is not a time is refused, as the other workout fields are", () => {
  const U = "1b4e28ba-2fa1-41d2-883f-0016d3cca427", TU = "2c5f39cb-3ab2-42e3-994a-1127e4ddb538";   /* made-up ids */
  const file = (lc) => ({ app: "fiala-trainings", clients: { [U]: { id: U, name: "Jane" } }, trainings: { [TU]: { ...W(TU, 0, { skippedAt: doneAt(0), lateCancel: lc }), clientId: U } } });
  assert.doesNotThrow(() => validateBackup(file(doneAt(0))));
  assert.throws(() => validateBackup(file("yes")));
  const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
  assert.ok(/const WORKOUT_STATE = \[[^\]]*"lateCancel"[,\]]/.test(src), "a restore keeps it as here, with the skip it goes with");
});
