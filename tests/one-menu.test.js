// v354. His ask, 5 Dec 2026, with screenshots of the workout page's "…" in his Coach view and his Client view: "when I am on my coach profile,
// no matter what view I am on .. in the ... button can I always have all of the options so I don't have to keep switching between views".
// "Yes build" after the picture One-menu-both-views.jpg: one menu in both views of his app, in this order: Reschedule, Reorder, Copy workout,
// Save as template, Weights in lb / kg, and, last and red after a line, Delete workout. Reschedule takes his rule (any day) in both views.
// The client's own app keeps her menu (Reschedule from today on, Weights in); templates keep theirs.
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
import { byId, el } from "./env.js";
import { TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };   // the app's local day (never UTC)
const R = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] });
const DONE = "2026-11-02T18:00:00.000Z";
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); fns.setPreview(false); };   // no save left to run into a later test
const page = (extra = {}, opts = {}) => {
  quiet(); app.reset(); fns.setPreview(!!opts.preview);
  app.set({ signedIn: true, clientMode: !!opts.client, myClientId: opts.client ? "c1" : null, tab: "workouts", templateDraft: null });
  maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" }); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates" });
  maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Legs", date: day(1), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [R("a", "1", "Back squat"), R("b", "2", "Leg curl")], ...extra });
  maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Legs A", date: "2026-01-01", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 1 }, rows: [R("c", "1", "Back squat"), R("d", "2", "Leg curl")] });
  const rows = { w1: maps.trainings.get("w1").rows, tp: maps.trainings.get("tp").rows };   /* (the page drawn with no cards: env.js's stand-ins keep no children; the menu reads the exercises as they are) */
  for (const id of ["w1", "tp"]) maps.trainings.get(id).rows = [];
  app.set({ view: { name: "training", id: opts.id || "w1" }, renderedTraining: null }); fns.render();
  for (const id of ["w1", "tp"]) maps.trainings.get(id).rows = rows[id];
};
const items = (id = "w1") => fns.moreItems(maps.trainings.get(id));
const menu = (id) => items(id).map((it) => (it.danger ? "red " : "") + it.label + (it.sep ? " (after a line)" : ""));
const shown = () => !$("tMore").hidden;
const agree = (id = "w1") => assert.strictEqual(fns.barFor("training/" + id).tMore, shown(), "the swipe back's bar agrees with the page");
const FULL = ["Reschedule", "Reorder", "Add Template", "Add Note", "Copy workout", "Save as template", "Weights in lb (after a line)", "Weights in kg", "red Delete workout (after a line)"];
const DONE_MENU = ["Add Note", "Copy workout", "Save as template", "Weights in lb (after a line)", "Weights in kg", "red Delete workout (after a line)"];

test("v354: his \"…\" on a workout is the same in his Coach view and his Client view, in the order of the picture", () => {
  try {
    page(); assert.deepStrictEqual([shown(), menu("w1")], [true, FULL], "his Coach view: Weights in lb / kg too"); agree();
    page({}, { preview: true }); assert.deepStrictEqual([shown(), menu("w1")], [true, FULL], "his Client view: everything, as in his Coach view"); agree();
    for (const preview of [false, true]) { page({}, { preview }); assert.ok(items().every((it) => it.icon || /^Weights in /.test(it.label)), "each with its symbol (the two units with their tick)"); }
  } finally { quiet(); }
});

test("v354: a finished or skipped workout, in either view: Copy workout, Save as template, Weights in and Delete (his Client view showed no \"…\" at all)", () => {
  try {
    for (const stamp of ["completedAt", "skippedAt"]) for (const preview of [false, true]) {
      page({ [stamp]: DONE }, { preview }); assert.deepStrictEqual([shown(), menu("w1")], [true, DONE_MENU], stamp + (preview ? ", his Client view" : ", his Coach view")); agree();
    }
  } finally { quiet(); }
});

test("v354: Reschedule from his Client view takes his own rule (any day, a day gone too), as from his Coach view; the client's app keeps hers (from today on)", () => {
  try {
    for (const [preview, client, any] of [[false, false, true], [true, false, true], [false, true, false]]) {
      page({}, { preview, client }); const it = items().find((x) => x.label === "Reschedule"); it.onPick({});
      const dp = fns.datePicker(); const who = client ? "the client's app" : preview ? "his Client view" : "his Coach view";
      assert.ok(dp && dp.moving === "w1", who + ": the days open for this workout");
      assert.strictEqual(dp.min == null, any, who + (any ? ": any day" : ": from today on"));
      fns.closeDatePicker();
    }
  } finally { quiet(); }
});

test("v354: from his Client view every row does what it does in his Coach view: Reorder, Copy workout, Save as template, Weights in, Delete", async () => {
  const H = {};
  for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
  const answer = (id) => { for (const fn of [...(H[id] || [])]) fn({}); };
  let onRow = null; const pl = $("pickList"); pl.addEventListener = (t, f) => { if (t === "click") onRow = f; };
  const bare = () => { page({}, { preview: true }); maps.trainings.get("w1").rows = []; };   /* (the copy and the template open their page: drawn with no cards here, as coach-more.test.js does) */
  try {
    page({}, { preview: true }); items().find((x) => x.label === "Reorder").onPick({});
    assert.strictEqual(fns.exOrderOn(), true, "Reorder on"); maps.trainings.get("w1").rows = []; fns.doneOrder();   /* (Done draws the cards again: none here, as reorder.test.js ends it) */
    bare(); maps.clients.set("c2", { id: "c2", name: "Bob", unit: "lb" }); $("pickSheet").hidden = true;
    const p = items().find((x) => x.label === "Copy workout").onPick();
    assert.deepStrictEqual([$("pickSheet").hidden, $("pickTitle").textContent], [false, "Copy workout to"], "Copy workout: which client gets it");
    await tick(400); onRow({ target: { closest: () => ({ dataset: { id: "c2" } }) } }); await p;
    const dp = fns.datePicker(); assert.deepStrictEqual([dp && dp.title, dp && dp.clientId], ["Copy to Bob", "c2"], "then the day, in Bob's calendar");
    const pick = dp.onPick; fns.closeDatePicker(); pick(day(4));
    const made = [...maps.trainings.values()].filter((t) => t.clientId === "c2");
    assert.deepStrictEqual([made.length, made[0] && made[0].title, made[0] && made[0].date], [1, "Legs", day(4)], "a copy for Bob on the day picked");
    bare(); items().find((x) => x.label === "Save as template").onPick();
    const tpl = [...maps.trainings.values()].filter((t) => t.clientId === TEMPLATES_ID && t.id !== "tp");
    assert.deepStrictEqual([tpl.length, tpl[0] && tpl[0].title], [1, "Legs"], "Save as template: a new template");
    bare(); items().find((x) => x.label === "Weights in kg").onPick();
    assert.strictEqual(maps.clients.get("c1").unit, "kg", "Weights in kg: the client's unit");
    assert.deepStrictEqual(items().filter((x) => x.checked).map((x) => x.label), ["Weights in kg"], "and ticked");
    bare(); let del = items().pop(); assert.strictEqual(del.label, "Delete workout");
    const no = del.onPick();
    assert.deepStrictEqual([$("askSheet").hidden, $("askTitle").textContent], [false, "Delete this workout?"], "Delete asks first, as in his Coach view");
    await tick(400); answer("askNo"); await no; await tick(0); assert.strictEqual(maps.trainings.has("w1"), true, "Cancel: it stays");
    bare(); del = items().pop(); const yes = del.onPick(); await tick(400); answer("askYes"); await yes; await tick(0);
    assert.strictEqual(maps.trainings.has("w1"), false, "Delete: it goes");
  } finally { quiet(); }
});

test("v354: the client's own app keeps her menu, and a template keeps its own", () => {
  try {
    page({}, { client: true }); assert.deepStrictEqual([shown(), menu("w1")], [true, ["Reschedule", "Weights in lb (after a line)", "Weights in kg"]], "the client: Reschedule and Weights in, never Delete"); agree();
    page({ completedAt: DONE }, { client: true }); assert.deepStrictEqual([shown(), menu("w1")], [false, []], "the client, finished: no \"…\""); agree();
    page({}, { id: "tp" }); assert.deepStrictEqual([shown(), menu("tp")], [true, ["Reorder", "Move to", "red Delete template"]], "a template: as before, no units (a template has no client)"); agree("tp");
  } finally { quiet(); }
});
