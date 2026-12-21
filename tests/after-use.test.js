// His ask, 2 Dec 2026: "After all week template is used for the whole week … I picked the week, client, date in the calendar -> insert the
// workouts .. return back to the templates the last used template". His pick B after the pictures ("Back + a Show note"), then: "either way I
// want to go back to the template .. just in case I want to insert more then one week ... and the show and open will take me where I need to be
// quickly". Every way of using a template stays on the page it was used from, with a note: "Added to <client>", the week or the workout and its
// day, and Show (the client's page on that week) or Open (the new workout); Back from either goes to the templates page again.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { TEMPLATES_ID } from "../app/model.js";
import { fmtDay } from "../app/util.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const TPL = TEMPLATES_ID;
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); fns.setPreview(false); fns.setPickFor(null); fns.setFillFor(null); fns.addedOff(); };
const at = (m) => "2026-11-12T10:" + String(m).padStart(2, "0") + ":00.000Z";
const node = (id, name, parent, kind, m) => ({ id, name, parent, kind, at: at(m) });
const T = (id, n, folder) => ({ id, clientId: TPL, title: "", date: "2026-01-01", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r" + id, label: "1", name: "Back squat", sets: 3, reps: "8", rest: "90 sec", tempo: "", note: "", alts: [] }], template: { program: "My templates", phase: 0, stage: 0, n, folder } });
const FOLDERS = [node("A", "Strength block", null, "folder", 5), node("S1", "Week 1", "A", "slide", 7), node("S2", "Week 2", "A", "slide", 8)];
const TPLS = [T("t1", 1, "S1"), T("t2", 2, "S1"), T("t3", 3, "S1"), T("u1", 1, "S2"), T("u2", 2, "S2")];
const WEEK1 = { name: "client", id: TPL, folder: "A", slide: "S1" };
const setup = (view = WEEK1) => {
  quiet(); app.reset();
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "notes" });
  maps.clients.set("c1", { id: "c1", name: "Alex Moreno", unit: "lb", sort: 1 });
  maps.clients.set("c2", { id: "c2", name: "Bob Lee", unit: "lb", sort: 2 });
  maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates", folders: JSON.parse(JSON.stringify(FOLDERS)) });
  for (const t of TPLS) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view, renderedTraining: null }); fns.render();
};
const theirs = (cid) => [...maps.trainings.values()].filter((t) => t.clientId === cid).sort((x, y) => x.date.localeCompare(y.date)).map((t) => [t.date, t.fromTemplate]);
const pickDays = (day) => { const dp = fns.datePicker(), pick = dp.onPick; fns.closeDatePicker(); pick(day); };
const view = () => { const v = app.get().view; return [v.name, v.id === TPL ? "TPL" : v.id || null, v.folder || null, v.slide || null]; };
const note = () => fns.addedState();
const back = async () => { await fns.goBackNow(); };
const pickClient = (id) => { const pl = $("pickList"); for (const f of pl._onClick || []) f({ target: { closest: () => ({ dataset: { id } }) } }); };
function clientsSheet() {                                              // the clients sheet's list, keeping its click listener (the shared stand-in drops them)
  const pl = $("pickList"); pl._onClick = []; pl.replaceChildren = () => {}; pl.addEventListener = (t, f) => { if (t === "click") pl._onClick.push(f); }; pl.removeEventListener = () => {};
}

test("a week from a folder's … (Use for a client): the folder's page stays on that week, with the note; Show opens the client's page on the week the workouts went into, and Back comes back to the week", async () => {
  setup(); clientsSheet();
  const p = fns.tplMoreItems()[0].onPick(); await new Promise((r) => setTimeout(r, 400)); pickClient("c2"); await p;
  assert.strictEqual(fns.datePicker().title, "Add Week 1 to Bob Lee");
  pickDays("2026-12-07");
  assert.deepStrictEqual(theirs("c2"), [["2026-12-07", "t1"], ["2026-12-08", "t2"], ["2026-12-09", "t3"]], "the week, a day each");
  assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "still on Week 1 of the folder (it went to Bob's page until v333)");
  assert.deepStrictEqual(note(), { cid: "c2", id: null, date: "2026-12-07", who: "Added to Bob Lee", what: "Week 1 · from " + fmtDay("2026-12-07"), go: "Show", hidden: false });
  fns.addedGo();
  assert.deepStrictEqual([view(), app.get().tab, fns.weekOffNow()], [["client", "c2", null, null], "workouts", fns.weeksTo("2026-12-07")], "Show: Bob's Workouts, on that week");
  assert.strictEqual(note(), null, "the note goes with the page");
  assert.strictEqual(fns.backKey().split("|")[0], "client/" + TPL + "////A/S1", "the swipe back's page underneath: the week");
  assert.strictEqual($("backLabel").textContent, "Strength block", "Back's label: the folder");
  await back();
  assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "Back: Week 1 again");
  await back();
  assert.deepStrictEqual(view(), ["client", "TPL", null, null], "and up from there as always: the Templates page");
});

test("Show's client page keeps its way back while he looks around it: a workout of hers opened and Back lands on her page, then Back on the week; another page on the way and it is the usual Back again", async () => {
  setup(); clientsSheet();
  const p = fns.tplMoreItems()[0].onPick(); await new Promise((r) => setTimeout(r, 400)); pickClient("c1"); await p; pickDays("2026-12-07");
  fns.addedGo();
  const w = theirs("c1")[0], t = [...maps.trainings.values()].find((x) => x.clientId === "c1" && x.date === w[0]); t.rows = [];   // (drawn without its exercises: the stand-in page draws no exercise rows)
  fns.go({ name: "training", id: t.id });
  await back(); assert.deepStrictEqual(view(), ["client", "c1", null, null], "her workout: Back to her page");
  await back(); assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "then the week");
  fns.addedOn({ cid: "c1", line: "Week 1 · from Mon", date: "2026-12-07" }); fns.addedGo();
  fns.go({ name: "client", id: "c2" });
  await back(); assert.deepStrictEqual(view(), ["clients", null, null, null], "another client's page on the way: Back to Clients, as always");
});

test("Use all while choosing for an empty workout: the empty one takes the first, the week goes in, and the page stays on the week, no longer choosing, with the note", async () => {
  setup({ name: "client", id: "c1" });
  fns.addTraining("c1", null, "2026-12-07"); const empty = app.get().view.id;
  fns.fromTemplate(maps.trainings.get(empty)); app.set({ view: WEEK1 }); fns.render();
  assert.deepStrictEqual([fns.choosing().pickFor, fns.choosing().fillFor], ["c1", empty]);
  fns.useAll("A"); pickDays("2026-12-07");
  assert.deepStrictEqual(theirs("c1"), [["2026-12-07", "t1"], ["2026-12-08", "t2"], ["2026-12-09", "t3"]]);
  assert.strictEqual(maps.trainings.get(empty).fromTemplate, "t1", "the empty workout took Workout 1");
  assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "the week's page (it went to her page until v333)");
  assert.deepStrictEqual([fns.choosing().pickFor, fns.choosing().fillFor], [null, null], "no longer choosing: his own Templates page, its … and +");
  assert.deepStrictEqual([note().who, note().go], ["Added to Alex Moreno", "Show"]);
  await back(); assert.deepStrictEqual(view(), ["client", "TPL", null, null], "Back goes up its folders, as on his own Templates page");
});

test("Use while choosing: the empty workout takes the template on the day picked, the page stays with the note, and Open opens it as the coach; Back from it comes back to the week", async () => {
  setup({ name: "client", id: "c1" });
  fns.addTraining("c1", null, "2026-12-03"); const empty = app.get().view.id;
  fns.fromTemplate(maps.trainings.get(empty)); app.set({ view: WEEK1 }); fns.render();
  fns.tplUse("t3"); pickDays("2026-12-09");
  const t = maps.trainings.get(empty);
  assert.deepStrictEqual([t.fromTemplate, t.date, t.rows.length], ["t3", "2026-12-09", 1], "filled, on the day picked");
  assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "the week stays (it opened the workout until v333)");
  assert.deepStrictEqual(note(), { cid: "c1", id: empty, date: null, who: "Added to Alex Moreno", what: "Workout 3 · " + fmtDay("2026-12-09"), go: "Open", hidden: false });
  t.rows = [];                                                         // (the stand-in page draws no exercise rows)
  fns.setOpenAs("client"); fns.addedGo(); fns.setOpenAs("coach");
  assert.deepStrictEqual([view(), fns.previewOn()], [["training", empty, null, null], false], "Open: the workout, as the coach (a brand-new one), whatever Open workouts in says");
  assert.strictEqual($("backLabel").textContent, "Strength block");
  await back(); assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "Back: the week");
});

test("a template's Use for client (its preview), not choosing: the workout is made on the day, the page stays with the note, Open opens it", async () => {
  setup(); clientsSheet();
  const p = fns.useForClient("t2"); await new Promise((r) => setTimeout(r, 400)); pickClient("c2"); await p;
  pickDays("2026-12-08");
  assert.deepStrictEqual(theirs("c2"), [["2026-12-08", "t2"]]);
  assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "the week stays (the new workout opened until v333)");
  const made = [...maps.trainings.values()].find((t) => t.clientId === "c2").id;
  assert.deepStrictEqual([note().id, note().what, note().go], [made, "Workout 2 · " + fmtDay("2026-12-08"), "Open"]);
  assert.deepStrictEqual(fns.choosing().pickFor, null);
});

test("the note goes: at any page change, after 5 seconds, at the sign-in page; it waits under a mouse or the keyboard's place; it is in the tab bar's glass and place", () => {
  setup();
  fns.addedOn({ cid: "c1", line: "Week 1 · from Mon", date: "2026-12-07" });
  assert.strictEqual($("addedNote").hidden, false);
  fns.go({ name: "clients" });
  assert.deepStrictEqual([note(), $("addedNote").hidden], [null, true], "a page change takes it");
  setup(); fns.addedOn({ cid: "c1", line: "x", date: "2026-12-07" }); fns.showLogin("");
  assert.strictEqual(note(), null, "the sign-in page takes it");
  assert.ok(/const ADDED_MS = 5000;/.test(src) && /addedTimer = setTimeout\(addedOff, ADDED_MS\)/.test(src), "5 seconds");
  for (const s of ['document.addEventListener("pointerdown", (e) => { downT = performance.now();', 'downIn = !!added && an.contains(e.target);', 'if (added && !downIn && !downEaten) addedOff(); }, { capture: true', 'an.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse") return; if (inBox(an, mouseAt)) restAt = mouseAt; else bring(); });', '"focusin", () => { const w = holds(); addedKeys = keysLast || !(downIn && (pressDown || performance.now() - liftT < 200)); settle(w); }', 'const holds = () => addedHover || addedKeys || addedPress.size > 0;']) assert.ok(src.includes(s), s);   /* (v387, check rounds 21 and 22: the note's holds, a mouse brought to it, the keyboard's place, a press on it, one rule) */
  fns.addedOn({ cid: "nobody", line: "x", date: "2026-12-07" }); assert.strictEqual(note(), null, "no client, no note");
  app.set({ clientMode: true }); fns.addedOn({ cid: "c1", line: "x", date: "2026-12-07" }); assert.strictEqual(note(), null, "never in the client's app"); app.set({ clientMode: false });
  assert.ok(/<div id="addedNote" role="status" hidden><span class="an-text"><span id="addedWho"><\/span><span id="addedWhat"><\/span><\/span><button type="button" id="addedGo"><\/button><\/div>/.test(html), "the markup: a status VoiceOver reads, the button (v387, check round 2, C-1: no trainer-only, so his Client view shows it too; addedOn never shows it in her app)");
  const rule = (sel) => { const m = html.match(new RegExp("\\n  " + sel.replace(/[.*+?^${}()|[\]\\#]/g, "\\$&") + " \\{([^}]*)\\}")); return m ? m[1] : ""; };
  for (const d of ["bottom: max(8px, calc(env(safe-area-inset-bottom, 0px) - 13px))", "left: max(21px, calc((100% - 680px) / 2 + 21px))", "right: max(95px, calc((100% - 680px) / 2 + 95px))", "min-height: 60px", "border-radius: 30px", "box-shadow: var(--tab-ring)"]) assert.ok(rule("#addedNote").includes(d), "#addedNote " + d);
  assert.ok(rule("#addedNote::before").includes("backdrop-filter: var(--tab-frost)") && rule("#addedNote::after").includes("background: var(--tab-tone)"), "the tab bar's two glass layers");
  assert.ok(rule("body.draft #addedNote").includes("bottom: calc(var(--draft-h, calc(65px + env(safe-area-inset-bottom, 0px))) + 14px)"), "above Unsaved changes, as the +");
  assert.ok(rule("body.typing #addedNote, body.kb #addedNote, body.ro-on #addedNote").includes("visibility: hidden"), "the keyboard has the bottom");
  assert.ok(rule("#addedGo").includes("color: var(--brand-text)") && rule("#addedGo").includes("min-height: 44px"), "Show/Open: the purple as text, 44 tall");
});

test("Show or Open after the client, the workout or the folder went meanwhile: nothing opens; Back from a page whose templates page went lands on the Templates page", async () => {
  setup();
  fns.addedOn({ cid: "c1", line: "x", date: "2026-12-07" }); maps.clients.delete("c1"); fns.addedGo();
  assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "the client deleted on another device: nothing opens");
  setup(); const id = fns.addTraining("c1", { title: "W", rows: [] }, "2026-12-07", true);
  fns.addedOn({ cid: "c1", line: "x", id }); maps.trainings.delete(id); fns.addedGo();
  assert.deepStrictEqual(view(), ["client", "TPL", "A", "S1"], "the workout deleted meanwhile: nothing opens");
  setup(); fns.addedOn({ cid: "c1", line: "x", date: "2026-12-07" }); fns.addedGo();
  maps.clients.get(TPL).folders = []; fns.render();
  await back(); assert.deepStrictEqual(view(), ["client", "TPL", null, null], "the folder deleted on another device meanwhile: the Templates page");
});
