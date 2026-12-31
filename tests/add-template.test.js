// v394, the owner's ask (22 Dec 2026): "if I already have a workout for a client .. either custom or from template .. in the workout in tree dot button
// I want another option add template ... and that would add template to the current workout and if it already has exercises for example 3 ... the added
// template would start with the correct number 4". His picks: "Build 1-A" (back in the workout on the first exercise added, not v333's Added note), "Only
// in clients workout", and "if I have 2a, 2b then the next one would be 3" (the next free number, a superset counting once). main.js addTemplate, addOne,
// markRows; model.js withTemplate. The crossings with her phone and his iPad copy close-up.test.js's harness (four routes each). Made-up people only.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { tidyLabels, cmpLabel, withTemplate, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "5e4d3c2b-1111-4a2b-8c3d-4e5f6a7b8c9e", W = "5e4d3c2b-2222-4a2b-8c3d-4e5f6a7b8c9e", TID = "5e4d3c2b-3333-4a2b-8c3d-4e5f6a7b8c9e", TPL = TEMPLATES_ID;
let n = 0; const bump = (s) => { s.updated_at = "2026-12-22T22:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };   // another device's write
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };   // the app's local day (never UTC)
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); fns.setPreview(false); fns.setPickFor(null); fns.setFillFor(null); fns.setAddFor(null); fns.addedOff(); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); };
const coach = (sb) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", templateDraft: null, offline: false, offlineEntry: null }); };
const sync = async () => { await fns.syncDownNow(); await settle(); };
const relaunch = async (sb) => {                                         // the app closed and opened again with no signal: what the device keeps, main.js's own boot
  const keep = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)]);
  quiet(); app.reset(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v);
  localStorage.setItem("fiala.trainings.role", JSON.stringify({ email: "coach@x.com", role: "trainer" }));
  const lib = globalThis.supabase; delete globalThis.supabase;
  try { await fns.boot(); } finally { if (lib !== undefined) globalThis.supabase = lib; }
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: true, offlineEntry: null });
};
const AVA = () => ({ id: C, name: "Ava Example", unit: "lb", email: "ava@example.com", phone: "3105550111", notes: { log: [] } });
const TPLC = () => ({ id: TPL, name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" });
const ex = (id, label, name, more = {}) => ({ id, label, name, sets: 3, reps: "10", tempo: "", rest: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...more });
const legs = (rows, more = {}) => ({ id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-12-20T16:00:00.000Z", rows, completedAt: null, skippedAt: null, ...more });
const FOUR = () => [ex("bs", "1", "Back Squat"), ex("lu", "2", "Lunge"), ex("lp", "3", "Leg Press"), ex("pk", "4", "Plank")];
const SS = () => [ex("bs", "1", "Back Squat"), ex("lu", "2a", "Lunge"), ex("lp", "2b", "Leg Press")];   // his case: 1, then 2a 2b
const ARMS = (more = {}) => ({ id: TID, clientId: TPL, title: "Arms", date: "2026-01-01", createdAt: "2026-12-01T10:00:00.000Z", completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 7 },
  rows: [ex("tc", "1", "Curl", { weights: ["20"], repsDone: ["10"], setsDone: 1, done: true }), ex("tp", "2a", "Pushdown"), ex("th", "2b", "Hammer Curl"), ex("td", "4", "Dip")], ...more });   // a template: one exercise, a superset, one more after a gap (its 3 deleted)
const labels = (rows) => [...rows].sort((a, b) => cmpLabel(a.label, b.label)).map((r) => r.label + " " + r.name);
const cards = (rows) => { const ys = JSON.parse(JSON.stringify(rows || [])); tidyLabels(ys); ys.sort((a, b) => cmpLabel(a.label, b.label)); return fns.groupsOf(ys).map((g) => g.rows.map((r) => r.label + " " + r.name + (!r.setsDone ? "" : " " + r.setsDone + "/3")).join(" + ")); };
const view = () => { const v = app.get().view; return [v.name, v.id === TPL ? "TPL" : v.id === W ? "W" : v.id || null]; };
const setup = (rows = SS(), more = {}) => {                              // the coach's own device: Ava's workout, the Templates
  quiet(); app.reset(); fns.leaveSettings();
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts", templateDraft: null });
  maps.clients.set(C, AVA()); maps.clients.set(TPL, TPLC());
  maps.trainings.set(W, legs(rows, more)); maps.trainings.set(TID, ARMS());
  app.set({ view: { name: "training", id: W }, renderedTraining: null }); drawn(() => fns.render());
};
const menu = () => fns.moreItems(maps.trainings.get(W)).map((i) => i.label);
const drawn = (f) => { try { return f(); } catch (e) { if (!/querySelector|closest/.test(String(e && e.message))) throw e; } };   // the stand-in page draws no workout's cards (its chips have no box: close-up.test.js's page() too); the page itself is real Chrome's, in add-template-probe.mjs
const drawnA = async (f) => { try { return await f(); } catch (e) { if (!/querySelector|closest/.test(String(e && e.message))) throw e; } };

// ---------- the numbers (model.js) ----------
test("the numbers: after 1, 2a, 2b the template starts at 3 (a superset counts once); after 1, 2, 3 at 4; its superset keeps its letters, its gaps close up, nothing it logged comes with it", () => {
  const T = ARMS();
  const a = withTemplate(SS(), T.rows);
  assert.deepStrictEqual(a.added.map((r) => r.label + " " + r.name), ["3 Curl", "4a Pushdown", "4b Hammer Curl", "5 Dip"], "his rule: 2a, 2b, then 3");
  assert.deepStrictEqual(withTemplate([ex("a", "1", "A"), ex("b", "2", "B"), ex("c", "3", "C")], T.rows).added.map((r) => r.label), ["4", "5a", "5b", "6"], "his first example: three, then 4");
  assert.deepStrictEqual(a.warm, [], "nothing of the workout's own changes");
  const curl = a.added[0]; assert.deepStrictEqual([curl.weights, curl.repsDone, curl.setsDone, curl.done, curl.sets, curl.reps], [[], [], 0, false, 3, "10"], "the plan, nothing logged");
  assert.ok(a.added.every((r) => !T.rows.some((x) => x.id === r.id)) && new Set(a.added.map((r) => r.id)).size === 4, "new ids: the template's own exercises stay its own");
  assert.deepStrictEqual(T.rows.map((r) => r.label), ["1", "2a", "2b", "4"], "the template itself is untouched");
  assert.deepStrictEqual(withTemplate([ex("a", "1", "A"), ex("b", "4", "B")], [ex("x", "1", "X")]).added.map((r) => r.label), ["5"], "a gap an older release left: past the highest, as + Add exercise (nextLabel)");
  assert.deepStrictEqual(withTemplate([], [ex("x", "3", "X"), ex("y", "3", "Y")]).added.map((r) => r.label), ["1a", "1b"], "nothing yet: from 1");
  assert.deepStrictEqual(withTemplate([ex("a", "1", "A")], [ex("x", "2b", "X"), ex("y", "2a", "Y"), ex("z", "1", "Z")]).added.map((r) => r.label + " " + r.name), ["2 Z", "3a Y", "3b X"], "in the template's own order");
});
test("the numbers: a warm-up joins the workout's warm-up card at the top (W, then Wa, Wb with the workout's own first); the coach's own words stay as typed", () => {
  const own = [ex("w0", "W", "Jog"), ex("a", "1", "A")], a = withTemplate(own, [ex("tw", "W", "Skip rope"), ex("x", "1", "X"), ex("f", "Finisher", "Sled Push")]);
  assert.deepStrictEqual(a.added.map((r) => r.label + " " + r.name), ["Wb Skip rope", "2 X", "Finisher Sled Push"]);
  assert.deepStrictEqual(a.warm.map(([r, l]) => r.id + " " + l), ["w0 Wa"], "the workout's own warm-up first: Wa");
  assert.deepStrictEqual(withTemplate([ex("a", "1", "A")], [ex("tw", "W", "Skip rope")]).added.map((r) => r.label), ["W"], "alone: W");
  assert.deepStrictEqual(withTemplate([ex("a", "1", "A")], [ex("t1", "Wa", "Skip"), ex("t2", "Wb", "Jog")]).added.map((r) => r.label), ["Wa", "Wb"]);
});

// ---------- the "…" ----------
test("the workout's …: Add Template under Reorder, in his Coach view and his Client view, on a client's workout still to do with exercises in it", () => {
  try {
    setup(FOUR());
    const m = menu(); assert.ok(m.includes("Add Template"), m.join(", ")); assert.strictEqual(m.indexOf("Add Template"), m.indexOf("Reorder") + 1, "right under Reorder: " + m.join(", "));
    fns.setPreview(true); assert.ok(menu().includes("Add Template"), "his Client view: the same menu (v354)"); fns.setPreview(false);
    assert.ok(fns.moreItems(maps.trainings.get(W)).find((i) => i.label === "Add Template").icon.includes("svg"), "a glyph, as every row");
  } finally { done(); }
});
test("no Add Template: on a template (his pick: client workouts only), in her own app, on a workout finished, skipped or with nothing in it (From template is there), on her gym record, on a child's workout still shut", async () => {
  try {
    setup(FOUR()); const T = maps.trainings.get(TID);
    assert.ok(!fns.moreItems(T).map((i) => i.label).includes("Add Template"), "a template's own …");
    maps.trainings.get(W).completedAt = "2026-12-22T18:00:00.000Z"; assert.ok(!menu().includes("Add Template"), "finished");
    maps.trainings.get(W).completedAt = null; maps.trainings.get(W).skippedAt = "2026-12-22T18:00:00.000Z"; assert.ok(!menu().includes("Add Template"), "skipped");
    maps.trainings.get(W).skippedAt = null; maps.trainings.get(W).rows = []; assert.ok(!menu().includes("Add Template"), "nothing in it yet");
    maps.trainings.get(W).rows = FOUR(); maps.trainings.get(W).kind = "gym"; assert.ok(!fns.canAddTpl(maps.trainings.get(W)), "her gym record"); delete maps.trainings.get(W).kind;
    assert.ok(fns.canAddTpl(maps.trainings.get(W)));
    app.set({ clientMode: true, myClientId: C }); assert.ok(!fns.canAddTpl(maps.trainings.get(W)) && !fns.moreItems(maps.trainings.get(W)).map((i) => i.label).includes("Add Template"), "her app: never"); app.set({ clientMode: false, myClientId: null });
    maps.clients.set(C, { ...AVA(), email: "", phone: "", birthday: (new Date().getFullYear() - 9) + "-05-02", parent: { id: "p1" } }); await Promise.resolve(); assert.ok(!fns.canAddTpl(maps.trainings.get(W)), "a child's record with no parent's agreement yet");
  } finally { done(); }
});

// ---------- choosing ----------
test("Add Template opens the Templates choosing for her: the note says what it is for, each row and the preview say Add, no Use all; Add puts the template after her exercises and goes back to the workout as the coach, saved", async () => {
  try {
    setup(SS());
    fns.addTemplate(maps.trainings.get(W));
    assert.deepStrictEqual(view(), ["client", "TPL"], "the Templates page");
    assert.deepStrictEqual([fns.choosing().pickFor, fns.addForNow().id, fns.addForNow().pv], [C, W, false]);
    assert.ok($("pickNote").innerHTML.startsWith("Choose a workout to add for <b>"), $("pickNote").innerHTML);
    assert.strictEqual($("backLabel").textContent, "Legs", "Back's words: the workout it goes back to");
    assert.ok(fns.backKey().startsWith("training/" + W + "/"), "the swipe back's page underneath: the workout: " + fns.backKey());
    drawn(() => fns.tplUse(TID));
    assert.deepStrictEqual(view(), ["training", "W"], "back in the workout (his pick 1-A)");
    assert.strictEqual(fns.previewOn(), false, "as the coach, as it was");
    assert.deepStrictEqual(labels(maps.trainings.get(W).rows), ["1 Back Squat", "2a Lunge", "2b Leg Press", "3 Curl", "4a Pushdown", "4b Hammer Curl", "5 Dip"]);
    assert.strictEqual(maps.trainings.get(W).title, "Legs", "its name stays");
    assert.strictEqual(fns.addForNow(), null); assert.strictEqual(fns.choosing().pickFor, null, "no longer choosing");
    assert.strictEqual(fns.addedState(), null, "no Added note (1-A)");
    assert.ok(maps.dirty.has("trainings/" + W), "saved");
    assert.deepStrictEqual(ARMS().rows.map((r) => r.label + " " + r.name), maps.trainings.get(TID).rows.map((r) => r.label + " " + r.name), "the template is as it was");
    assert.strictEqual(JSON.parse(localStorage.getItem("fiala.templates.last")).template, TID, "last used");
  } finally { done(); }
});
test("from his Client view: Add goes back to the workout in his Client view; Cancel and Back go back to it as it was, nothing added, in the view it was left in", async () => {
  try {
    setup(SS()); fns.setPreview(true); app.set({ renderedTraining: null }); drawn(() => fns.render());
    fns.addTemplate(maps.trainings.get(W)); assert.strictEqual(fns.addForNow().pv, true);
    assert.ok(fns.lookBack(fns.backKey()).startsWith("client@"), "the swipe back's picture in the Client look: " + fns.lookBack(fns.backKey()));
    drawn(() => fns.tplUse(TID));
    assert.deepStrictEqual([view(), fns.previewOn()], [["training", "W"], true], "his Client view, as he left it");
    assert.strictEqual(maps.trainings.get(W).rows.length, 7);
    setup(SS()); fns.setPreview(true); app.set({ renderedTraining: null }); drawn(() => fns.render());
    fns.addTemplate(maps.trainings.get(W)); drawn(() => fns.cancelPick());
    assert.deepStrictEqual([view(), fns.previewOn(), maps.trainings.get(W).rows.length, fns.choosing().pickFor, fns.addForNow()], [["training", "W"], true, 3, null, null], "Cancel: back, nothing added");
    setup(SS());
    fns.addTemplate(maps.trainings.get(W)); await drawnA(() => fns.goBackNow());
    assert.deepStrictEqual([view(), fns.previewOn(), maps.trainings.get(W).rows.length, fns.addForNow()], [["training", "W"], false, 3, null], "Back: the same");
  } finally { done(); }
});
test("choosing keeps on through the Templates' folders (Back goes up them, then to the workout); From template on an empty workout still Uses, with Use all and its days, as before", async () => {
  try {
    setup(SS()); maps.clients.get(TPL).folders = [{ id: "A", name: "Arm block", parent: null, kind: "folder", at: "2026-12-01T10:00:00.000Z" }]; maps.trainings.get(TID).template.folder = "A";
    fns.addTemplate(maps.trainings.get(W));
    fns.go({ name: "client", id: TPL, folder: "A" });
    assert.deepStrictEqual([view(), fns.choosing().pickFor, !!fns.addForNow()], [["client", "TPL"], C, true], "inside a folder: still choosing for her");
    await drawnA(() => fns.goBackNow()); assert.deepStrictEqual([app.get().view.folder || null, !!fns.addForNow()], [null, true], "Back: up to the Templates page, still choosing");
    fns.go({ name: "client", id: TPL, folder: "A" }); drawn(() => fns.tplUse(TID));
    assert.deepStrictEqual([view(), maps.trainings.get(W).rows.length], [["training", "W"], 7], "Add from inside the folder: back on the workout");
    setup([], {}); maps.trainings.get(W).title = "";
    fns.fromTemplate(maps.trainings.get(W));
    assert.deepStrictEqual([fns.choosing().fillFor, fns.addForNow()], [W, null], "From template: filling, not adding");
    assert.ok($("pickNote").innerHTML.startsWith("Choose a workout for <b>"));
    drawn(() => fns.tplUse(TID)); assert.ok(fns.datePicker(), "Use: the day first, as before");
    fns.closeDatePicker();
  } finally { done(); }
});
test("changed on another device while he chose: finished or skipped there, the template goes in as a workout of its own on its day, with the note (From template's way); her record gone, nothing is added", async () => {
  try {
    setup(SS()); fns.addTemplate(maps.trainings.get(W));
    maps.trainings.get(W).completedAt = "2026-12-22T18:00:00.000Z";
    drawn(() => fns.tplUse(TID));
    const hers = [...maps.trainings.values()].filter((t) => t.clientId === C);
    assert.strictEqual(hers.length, 2, "a workout of its own beside it");
    assert.deepStrictEqual(labels(maps.trainings.get(W).rows), ["1 Back Squat", "2a Lunge", "2b Leg Press"], "the finished one as it was");
    const nw = hers.find((t) => t.id !== W); assert.deepStrictEqual([nw.date, nw.fromTemplate, labels(nw.rows)], [day(0), TID, ["1 Curl", "2a Pushdown", "2b Hammer Curl", "4 Dip"]]);
    assert.strictEqual(fns.addedState().go, "Open", "the note says so");
    assert.deepStrictEqual(view(), ["client", "TPL"]);
    setup(SS()); fns.addTemplate(maps.trainings.get(W)); maps.clients.delete(C);
    drawn(() => fns.tplUse(TID)); assert.strictEqual(fns.choosing().pickFor, null); assert.strictEqual(maps.trainings.get(W).rows.length, 3, "nothing added");
  } finally { done(); }
});

// ---------- syncing: his Add crossing her phone and his iPad ----------
const onServer = (sb, fn) => { const s = sb.tables.ft_trainings.get(W); fn(s.data); bump(s); };
const page = () => { app.set({ view: { name: "training", id: W }, renderedTraining: null }); try { fns.render(); } catch (_) {} app.set({ view: { name: "clients" }, renderedTraining: null }); };
const other = {
  none: () => () => {},
  pick: (rid, to) => (d) => { d.rows.find((x) => x.id === rid).label = String(to); fns.renumber(d, null, false); tidyLabels(d.rows, rid); },   // the iPad's number picker (this release closes up too)
  del: (rid) => (d) => { const g = d.rows.find((x) => x.id === rid); d.rows = d.rows.filter((x) => x.id !== rid); fns.renumber(d, g, false); },   // the iPad's Delete exercise
  start: (rid) => (d) => {                                                // her Start this exercise (main.js's own, on a copy under its own id, in client mode)
    const t = { ...JSON.parse(JSON.stringify(d)), id: "phone-" + W }, key = String(t.rows.find((x) => x.id === rid).label).match(/^\d+/)[0];
    app.set({ clientMode: true }); let res; try { res = fns.startExerciseNow(t, key); } finally { app.set({ clientMode: false }); maps.pendingOrder.delete(t.id); const k = "trainings/" + t.id; clearTimeout(maps.timers.get(k)); maps.timers.delete(k); maps.dirty.delete(k); }
    if (!res || !res.changed) throw new Error("(the setup) her Start This Exercise changed nothing");
    const lab = new Map(t.rows.map((x) => [x.id, x.label])); for (const x of d.rows) if (lab.has(x.id)) x.label = lab.get(x.id);
  },
  set: (rid) => (d) => { const r = d.rows.find((x) => x.id === rid); r.weights = ["30"]; r.repsDone = ["10"]; r.setsDone = 1; r.unit = "lb"; r.logSeq = (r.logSeq || 0) + 1; },   // her set 1 (client_log_set's fields)
  all: (...fs) => (d) => { for (const f of fs) f(d); },
};
const macPick = (...picks) => () => { const t = maps.trainings.get(W); for (const [rid, to] of picks) { const r = t.rows.find((x) => x.id === rid), prev = r.label; r.label = String(to); fns.closeNumbers(t, r, prev); tidyLabels(t.rows, rid); t.rows.sort((a, b) => cmpLabel(a.label, b.label)); } fns.scheduleSave("trainings", W); page(); };
const macTpl = () => () => {                                              // the Mac's … > Add Template, then the template's Add
  app.set({ view: { name: "training", id: W }, renderedTraining: null }); try { fns.render(); } catch (_) {}
  fns.addTemplate(maps.trainings.get(W)); if (!fns.addForNow()) throw new Error("(the setup) Add Template did not open");
  drawn(() => fns.tplUse(TID)); if (fns.addForNow()) throw new Error("(the setup) Add did nothing");
  app.set({ view: { name: "clients" }, renderedTraining: null }); localStorage.setItem("fiala.trainings.view", JSON.stringify({ name: "clients" }));   // (the page a relaunch draws first: the stand-in page draws no workout's cards)
};
const macDel = (rid) => () => { const t = maps.trainings.get(W), r = t.rows.find((x) => x.id === rid); t.rows = t.rows.filter((x) => x.id !== r.id); fns.renumber(t, r); fns.touchState(W, "orderDel"); fns.scheduleSave("trainings", W); page(); };   // the card's "…" > Delete exercise (deleteRow), as close-up.test.js's
const seq = (...fs) => async () => { for (const f of fs) await f(); };
const ROUTES = ["online", "no signal, then his waiting save", "no signal, then a sync first", "no signal, the app closed and opened again, then a sync"];
async function crossed(rows, theirs, mine, tplRows = null) {                              // per route: the server, the Mac after its save's merge, and the Mac after its next sync
  const out = {};
  for (const route of ROUTES) {
    const sb = makeSupabase(); coach(sb); const log = {};
    sb.seed("ft_clients", C, AVA()); sb.seed("ft_clients", TPL, TPLC()); sb.seed("ft_trainings", W, legs(JSON.parse(JSON.stringify(rows))), { client_id: C }); sb.seed("ft_trainings", TID, tplRows ? ARMS({ rows: JSON.parse(JSON.stringify(tplRows)) }) : ARMS(), { client_id: TPL });
    try {
      await sync(); page(); await settle();
      onServer(sb, theirs);
      if (route !== "online") sb.setFail({ times: 1e6, message: "Failed to fetch" });
      await mine(); await settle();
      if (route.includes("closed")) await relaunch(sb);
      if (route !== "online") { sb.setFail(null); app.set({ offline: false }); if (route.includes("sync")) await sync(); else { fns.flushOne("trainings", W); await settle(); } }
      page(); await settle();
      log.server = cards(sb.tables.ft_trainings.get(W).data.rows); log.mac = cards(maps.trainings.get(W).rows);
      await sync(); log.after = cards(maps.trainings.get(W).rows);
      log.tpl = sb.tables.ft_trainings.get(TID).data.rows.map((r) => r.label + " " + r.name); log.tplWas = (tplRows || ARMS().rows).map((r) => r.label + " " + r.name);
    } finally { done(); }
    out[route] = log;
  }
  return out;
}
const each = (out, check) => { for (const [route, l] of Object.entries(out)) { assert.deepStrictEqual(l.mac, l.server, route + ": the Mac after its save shows what the server holds"); assert.deepStrictEqual(l.after, l.server, route + ": and after its next sync"); assert.deepStrictEqual(l.tpl, l.tplWas, route + ": the template as it was"); check(l, route); } };
const TAIL = ["3 Curl", "4a Pushdown + 4b Hammer Curl", "5 Dip"];
test("alone: his Add Template reaches the server after her 1, 2a 2b: 3 Curl, 4a Pushdown + 4b Hammer curl, 5 Dip, by every route", async () => {
  each(await crossed(SS(), other.none(), macTpl()), (l, route) => assert.deepStrictEqual(l.server, ["1 Back Squat", "2a Lunge + 2b Leg Press", ...TAIL], route));
});
test("her set crossing his Add: her set stands, the template's cards after hers, its superset together", async () => {
  each(await crossed(SS(), other.set("bs"), macTpl()), (l, route) => assert.deepStrictEqual(l.server, ["1 Back Squat 1/3", "2a Lunge + 2b Leg Press", ...TAIL], route));
});
test("her Start this exercise (Leg press's card, and Plank with a set) crossing his Add: the card she began stays first, the template's after, its superset together, no gap", async () => {
  each(await crossed(SS(), other.start("lp"), macTpl()), (l, route) => assert.deepStrictEqual(l.server, ["1a Lunge + 1b Leg Press", "2 Back Squat", ...TAIL], route));
  each(await crossed(FOUR(), other.all(other.start("pk"), other.set("pk")), macTpl()), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank 1/3", "2 Back Squat", "3 Lunge", "4 Leg Press", "5 Curl", "6a Pushdown + 6b Hammer Curl", "7 Dip"], route));
});
test("his iPad's change crossing his Add on the Mac: its Delete and its join stand, the template's cards close up after them", async () => {
  each(await crossed(FOUR(), other.del("lu"), macTpl()), (l, route) => assert.deepStrictEqual(l.server, ["1 Back Squat", "2 Leg Press", "3 Plank", "4 Curl", "5a Pushdown + 5b Hammer Curl", "6 Dip"], route));
  each(await crossed(FOUR(), other.pick("pk", 1), macTpl()), (l, route) => assert.deepStrictEqual(l.server, ["1a Back Squat + 1b Plank", "2 Lunge", "3 Leg Press", "4 Curl", "5a Pushdown + 5b Hammer Curl", "6 Dip"], route));
});
test("a save that already has his number marks (a join just picked) then Add Template, crossing her Start this exercise, her set, his iPad's Delete, warm-up or join: the template's superset stays one card, no superset nobody made, no gap (marked one by one, as the test after this shows, Pushdown and Hammer curl took two numbers, and only the merge's guess kept them together)", async () => {
  const together = (cs) => cs.map((c) => c.split(" + ").map((x) => x.replace(/^\S+ /, "").replace(/ \d+\/\d+$/, "")).sort().join(" + ")).sort();
  const tight = (cs) => cs.map((c) => (/^(\d+)/.exec(c) || [])[1]).filter(Boolean).map(Number).every((v, i, a) => v === i + 1);
  for (const [theirs, mine] of [[other.start("pk"), seq(macPick(["lu", 1]), macTpl())], [other.all(other.start("pk"), other.set("pk")), seq(macPick(["lu", 1]), macTpl())], [other.start("lp"), seq(macPick(["lu", 1]), macTpl())], [other.del("bs"), seq(macPick(["lu", 1]), macTpl())], [other.pick("pk", "W"), seq(macPick(["lu", 1]), macTpl())], [other.pick("pk", 2), seq(macPick(["lu", 1]), macTpl())], [other.start("pk"), seq(macPick(["bs", 5]), macTpl())], [other.del("pk"), seq(macPick(["bs", 5]), macTpl())], [other.pick("lp", "W"), seq(macPick(["bs", 5]), macTpl())], [other.set("lp"), seq(macPick(["bs", 5]), macTpl())]]) each(await crossed(FOUR(), theirs, mine), (l, route) => {
    const tg = together(l.server);
    assert.ok(tg.includes("Hammer Curl + Pushdown"), route + ": the template's superset split: " + l.server.join(", "));
    for (const c of tg) assert.ok(!c.includes(" + ") || c === "Hammer Curl + Pushdown" || c === "Back Squat + Lunge" || c === "Leg Press + Plank" || c === "Lunge + Plank", route + ": a superset nobody made: " + l.server.join(", "));
    assert.ok(tight(l.server), route + ": a gap: " + l.server.join(", "));
    const names = l.server.map((c) => c.replace(/^\S+ /, "")), at = (s) => names.findIndex((x) => x.includes(s));
    assert.ok(at("Dip") === names.length - 1 && names.slice(at("Curl")).every((x) => /Curl|Pushdown|Hammer|Dip|Back Squat/.test(x)), route + ": the template after hers: " + l.server.join(", "));
  });
});
test("the marks Add Template leaves in a save that has marks: one number a card, past the last as the release before numbered it; none without marks", () => {
  const st = () => [...(maps.trainerState.get(W) || [])].filter((f) => String(f).startsWith("hand:")).sort();
  try {
    setup(FOUR()); maps.trainerState.delete(W);
    fns.addTemplate(maps.trainings.get(W)); drawn(() => fns.tplUse(TID));
    assert.deepStrictEqual(st(), [], "no marks yet: none (the numbers are the marks)");
    setup(FOUR()); maps.trainerState.delete(W);
    const t = maps.trainings.get(W), r = t.rows.find((x) => x.id === "lu"), prev = r.label; r.label = "1"; fns.closeNumbers(t, r, prev); tidyLabels(t.rows, "lu"); t.rows.sort((a, b) => cmpLabel(a.label, b.label));
    const before = st();
    fns.addTemplate(maps.trainings.get(W)); drawn(() => fns.tplUse(TID));
    const ids = new Map(maps.trainings.get(W).rows.map((x) => [x.name, x.id])), mark = (nm) => (st().find((f) => f.startsWith("hand:" + ids.get(nm) + "=")) || "").split("=")[1];
    assert.deepStrictEqual(st().filter((f) => before.includes(f)), before, "his own marks as they were");
    assert.deepStrictEqual(["Curl", "Pushdown", "Hammer Curl", "Dip"].map(mark), ["5", "6", "6", "7"], "past Plank's 4: one number for the superset");
  } finally { done(); }
});

// ---------- the real page (add-template-probe.mjs): his Mac's window with a mouse, his iPhone's home-screen size with a finger ----------
const probe = path.join(path.dirname(fileURLToPath(import.meta.url)), "add-template-probe.mjs");
const runs = Object.fromEntries(["mac", "phone"].map((m) => [m, JSON.parse(execFileSync(process.execPath, [probe, m], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop())]));
const MENU = ["Reschedule", "Reorder", "Add Template", "Add Note", "Copy Workout", "Save as Template", "Weights in lb", "Weights in kg", "Delete Workout"];
const BEFORE = ["1 Barbell bench press", "2a Lat Pulldown", "2b Seated Row", "3 Face Pull", "4 Plank"];
for (const [m, r] of Object.entries(runs)) {
  test(m + ": the … has Add Template under Reorder in both his views; the Templates pages choose for her (the note, Add on each row, no Use all, Back's words the workout's)", () => {
    assert.strictEqual(r.error, undefined, r.error);
    assert.deepStrictEqual([r.coachMenu.rows, r.clientMenu.rows], [MENU, MENU]);
    const pick = { view: "client/TPL", note: "Choose a workout to add for Jane Smith \u00b7 Cancel", buttons: ["Add", "Add"], useAll: false, back: "Upper body" };
    assert.deepStrictEqual([r.coachPick, r.clientPick], [pick, pick]);
    assert.deepStrictEqual(r.preview, { up: true, go: "Add", edit: false }, "the preview's button: Add, no Edit");
  });
  test(m + ": Add lands back in the workout on the first card added (5 after 4, the superset 6a 6b), in the view it was left in; nothing else changed", () => {
    assert.deepStrictEqual(r.coachLanded, { view: "training", client: false, rows: [...BEFORE, "5 Biceps curl", "6a Tricep Pushdown", "6b Hammer Curl"], logged: 0, focus: null, sheet: false, firstNew: r.coachLanded.firstNew, choosing: null, adding: false, scrolled: r.coachLanded.scrolled }, JSON.stringify(r.coachLanded));
    assert.ok(r.coachLanded.firstNew && r.coachLanded.firstNew.inView && r.coachLanded.firstNew.top >= 0 && r.coachLanded.firstNew.top <= 24, "the first card added just under the header: " + JSON.stringify(r.coachLanded.firstNew));
    assert.deepStrictEqual([r.clientLanded.view, r.clientLanded.client, r.clientLanded.rows, r.clientLanded.choosing], ["training", true, [...BEFORE, "5 Dead Bug"], null], "the preview's Add, from his Client view: back in his Client view");
    assert.ok(r.clientLanded.firstNew && r.clientLanded.firstNew.inView, "in sight: " + JSON.stringify(r.clientLanded.firstNew));
  });
  test(m + ": Cancel and Back go back to the workout as it was, nothing added, each in its view", () => {
    assert.deepStrictEqual([r.cancelled.view, r.cancelled.client, r.cancelled.rows, r.cancelled.choosing, r.cancelled.adding], ["training", true, BEFORE, null, false]);
    assert.deepStrictEqual([r.backed.view, r.backed.client, r.backed.rows, r.backed.choosing, r.backed.adding], ["training", false, BEFORE, null, false]);
  });
  test(m + ": a slow double press on Add: its second, on the spot 500 ms on (past the 350 ms guard), reaches nothing of the workout drawn under it (it did, its cards); a press far from it, or on it a second later, is the page's own", () => {
    assert.deepStrictEqual(r.coachSecond, [], "the second press");
    assert.deepStrictEqual(r.far, ["rows"], "140 points away");
    assert.deepStrictEqual(r.coachLater, ["rows"], "later");
  });
}

// ---------- check round 1 (reviewer B), add-template-r1-probe.mjs: each fails on the build before it ----------
const r1 = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "add-template-r1-probe.mjs"), "mac"], { encoding: "utf8", timeout: 400000 }).trim().split("\n").pop());
test("check round 1, B-1: a workout opened from History or Coaching's Notes comes back from Add, Cancel and Back opened from there, its Back going there again, one step (it went to her page)", () => {
  assert.strictEqual(r1.error, undefined, r1.error); assert.deepStrictEqual(r1.missing, []);
  for (const [from, label, sub] of [["history", "History", "history"], ["cnotes", "Notes", "cnotes"]]) for (const how of ["add", "cancel", "back"]) {
    const r = r1["b1_" + from + "_" + how];
    assert.deepStrictEqual([r.landed.view, r.landed.back, r.landed.rows, r.after.sub], ["training/t1 from " + from, label, how === "add" ? 6 : 5, sub], from + " " + how + ": " + JSON.stringify(r));
  }
});
test("check round 1, B-2: a workout opened from a notification keeps its round home button after Add (the trail ended at the Templates pages)", () => {
  assert.deepStrictEqual(r1.b2.after, { trail: "c1", home: true, rows: 6 });
});
test("check round 1, B-3: the message banner while choosing: Show Conversation, then Back comes back to the Templates pages still choosing for her, and Back again to her workout (they came back as his own, the workout out of reach)", () => {
  assert.deepStrictEqual([r1.b3.back1.sub, r1.b3.back1.view, r1.b3.back2.sub, r1.b3.back2.view], ["cnotes", "client/c2 from banner", null, "client/c2 from banner"], "that client's Notes, then their page (the owner's rule of 30 Dec 2026)");
  assert.deepStrictEqual([r1.b3.back3.view, r1.b3.back3.choosing, r1.b3.back3.adding, r1.b3.back3.back], ["client/TPL", true, true, "Upper body"]);
  assert.deepStrictEqual([r1.b3.back4.view, r1.b3.back4.choosing], ["training/t1", false]);
});
test("check round 1, B-4: Add by the keyboard puts its place on the first card added and Tab goes on inside it, the page staying there (Tab threw it to the top); Cancel by the keyboard: on the …", () => {
  assert.deepStrictEqual(r1.b4add, { y0: r1.b4add.y0, f0: "block 5", f1: r1.b4add.f1, y1: r1.b4add.y0, rows: 8 }, JSON.stringify(r1.b4add));
  assert.ok(r1.b4add.y0 > 1000 && / in block 5$/.test(r1.b4add.f1), JSON.stringify(r1.b4add));
  assert.deepStrictEqual([r1.b4cancel.view, r1.b4cancel.f], ["training/t1", "tMore"]);
});
test("check round 1, B-5: a template with nothing in it: its Add greyed (row and preview), a press adds nothing and the choosing stays (it went back with nothing added, no word); one with exercises as before", () => {
  assert.deepStrictEqual([r1.b5.disabled, r1.b5.otherDisabled, r1.b5.color !== r1.b5.other], [true, false, true], JSON.stringify(r1.b5));
  assert.deepStrictEqual([r1.b5press.view, r1.b5press.adding, r1.b5press.rows], ["client/TPL", true, 5]);
  assert.deepStrictEqual([r1.b5preview, r1.b5previewFull], [{ up: true, go: "Add", disabled: true }, { go: "Add", disabled: false }]);
});
test("check round 1, B-6: Back's words while choosing name where Back goes: the workout; gone meanwhile, her name; From template's empty workout, Workout (they said Clients)", () => {
  assert.deepStrictEqual(r1.b6, { label: "Upper body", labelGone: "Jane Smith", wentTo: "client/c1" });
  assert.strictEqual(r1.b6fill, "Workout");
});
test("check round 1, B-5 in the app's own code: Add on a template with nothing in it does nothing, still choosing", () => {
  try {
    setup(SS()); maps.trainings.get(TID).rows = []; fns.addTemplate(maps.trainings.get(W));
    drawn(() => fns.tplUse(TID));
    assert.deepStrictEqual([view(), !!fns.addForNow(), maps.trainings.get(W).rows.length], [["client", "TPL"], true, 3]);
  } finally { done(); }
});

// ---------- check round 1 (reviewer A) ----------
const WT = () => [ex("tw", "W", "Skip rope"), ex("tc", "1", "Curl"), ex("tp", "2a", "Pushdown"), ex("th", "2b", "Hammer Curl"), ex("td", "4", "Dip")];
const FIVE = () => [ex("bs", "1", "Back Squat"), ex("lp", "2", "Leg Press"), ex("lc", "3", "Leg Curl"), ex("cr", "4", "Calf raise"), ex("pk", "5", "Plank")];
test("check round 1, A-3: a Delete, Add Template of a template with a warm-up and a pick in one save, crossing his iPad's change: no superset nobody made, the iPad's warm-up kept, the template's cards in order (the warm-up, new at the top, sent firstMarks to its fallback: Lunge joined 1a Leg press + 1b Plank + 1c Lunge)", async () => {
  each(await crossed(FOUR(), other.pick("pk", "W"), seq(macDel("bs"), macTpl(), macPick(["pk", 2])), WT()), (l, route) => assert.deepStrictEqual(l.server, ["W Skip rope", "1 Lunge", "2a Leg Press + 2b Plank", "3 Curl", "4a Pushdown + 4b Hammer Curl", "5 Dip"], route));
  each(await crossed(FIVE(), other.pick("pk", "W"), seq(macDel("lc"), macTpl(), macPick(["lp", 1]), macDel("cr")), WT()), (l, route) => assert.deepStrictEqual(l.server, ["Wa Skip rope + Wb Plank", "1a Back Squat + 1b Leg Press", "2 Curl", "3a Pushdown + 3b Hammer Curl", "4 Dip"], route));
  each(await crossed(FIVE(), other.pick("pk", 4), seq(macDel("lc"), macDel("cr"), macTpl(), macPick(["bs", 9])), WT()), (l, route) => assert.deepStrictEqual(l.server, ["W Skip rope", "1 Leg Press", "2 Plank", "3 Curl", "4a Pushdown + 4b Hammer Curl", "5 Dip", "6 Back Squat"], route));
});
test("check rounds 1 to 3, A-2, A-4, C-1, C-3, E-1, E-2: a template's warm-up joins the workout's with its card's sets while nothing is done yet; once the workout is under way it is the template's first card, after hers, numbered on; a card of the workout's own words is never joined (numbered on)", () => {
  const show = (o) => o.added.map((r) => r.label + " " + r.name + " " + r.sets + "/" + (r.setsDone || 0));
  assert.deepStrictEqual(show(withTemplate([ex("w0", "W", "Jog", { sets: 2 }), ex("a", "1", "A")], [ex("tw", "W", "Skip rope", { sets: 4 }), ex("x", "1", "X")])), ["Wb Skip rope 2/0", "2 X 3/0"], "A-4: the card's sets, as a join with the number picker (v313)");
  const begun = withTemplate([ex("w0", "W", "Jog", { setsDone: 1, weights: ["0"], repsDone: ["10"] }), ex("a", "1", "A")], [ex("tw", "W", "Skip rope"), ex("x", "1", "X")]);
  assert.deepStrictEqual([show(begun), begun.warm], [["2 Skip rope 3/0", "3 X 3/0"], []], "round 3, E-1, E-2: the workout under way (her warm-up begun): the template's warm-up is its first card, after hers, numbered on");
  const midway = withTemplate([ex("w0", "W", "Jog", { setsDone: 2, done: true }), ex("a", "1", "Back Squat", { setsDone: 1, weights: ["135"], repsDone: ["8"] }), ex("b", "2", "Lunge")], [ex("tw", "W", "Arm circles"), ex("x", "1", "Curl")]);
  assert.deepStrictEqual([show(midway), midway.warm], [["3 Arm circles 3/0", "4 Curl 3/0"], []], "E-1: her warm-up done and Back squat begun: nothing goes ahead of the card she is on");
  assert.deepStrictEqual(show(withTemplate([ex("a", "1", "A", { done: true })], [ex("tw", "W", "Skip rope"), ex("x", "1", "X")])), ["2 Skip rope 3/0", "3 X 3/0"], "an exercise done or skipped is under way too");
  assert.deepStrictEqual(show(withTemplate([ex("a", "1", "A", { weights: ["135"] })], [ex("tw", "W", "Skip rope"), ex("x", "1", "X")])), ["2 Skip rope 3/0", "3 X 3/0"], "round 4, G-1: a weight typed on set 1, not yet completed, is under way too, as the app reads begun");
  assert.deepStrictEqual(show(withTemplate([ex("a", "1", "A")], [ex("tw", "W", "Skip rope"), ex("x", "1", "X")])), ["W Skip rope 3/0", "2 X 3/0"], "nothing done yet: a warm-up at the top");
  assert.deepStrictEqual(show(withTemplate([ex("a", "1", "A"), ex("f", "Finisher", "Sled Push")], [ex("x", "1", "X"), ex("y", "finisher ", "Battle Rope"), ex("z", "Cooldown", "Walk")])), ["2 X 3/0", "3 Battle Rope 3/0", "Cooldown Walk 3/0"], "A-2: Finisher, the workout's own words: numbered on; Cooldown, new words: as typed");
});
// ---------- check round 2 (reviewer B), add-template-r2-probe.mjs: each fails on the build before it ----------
const r2 = Object.fromEntries(["mac", "phone"].map((m) => [m, JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "add-template-r2-probe.mjs"), m], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop())]));
test("check round 2, D-3: a workout opened from the Added note's Open keeps its way back to the Templates page after Add (it said her name and went to her page)", () => {
  assert.strictEqual(r2.mac.error, undefined, r2.mac.error); assert.deepStrictEqual(r2.mac.missing, []);
  assert.deepStrictEqual([r2.mac.d3.before.back, r2.mac.d3.landed.back, r2.mac.d3.landed.rows, r2.mac.d3.after.view], ["Templates", "Templates", 6, "client/TPL"]);
});
test("check round 2, D-1: Add by the keyboard rings the first card added in the app's purple, not the browser's square ring round the block", () => {
  assert.deepStrictEqual(r2.mac.d1, { block: true, ring: "solid 2px", color: r2.mac.d1.brand, brand: r2.mac.d1.brand, blockRing: "none" });
});
test("check round 2, D-2: the preview's Add with the keyboard's place on it, paged to a template with nothing in it: greyed, the place kept, Enter does nothing (disabled, the place fell to the page)", () => {
  assert.deepStrictEqual([r2.mac.d2.t1.disabled, r2.mac.d2.t1.opacity, r2.mac.d2.f1, r2.mac.d2.after.up, r2.mac.d2.after.adding, r2.mac.d2.after.rows, r2.mac.d2.after.f], ["true", "0.5", "pvGo", true, true, 5, "pvGo"]);
});
test("check round 2, D-4: his iPhone turned sideways (874 x 402): the workout's … scrolls inside the screen, Delete workout within reach (it ran off the foot)", () => {
  assert.strictEqual(r2.phone.error, undefined, r2.phone.error);
  assert.deepStrictEqual([r2.phone.d4.last, r2.phone.d4.scrolls, r2.phone.d4.inView, r2.phone.d4.hit], ["Delete Workout", true, true, true], JSON.stringify(r2.phone.d4));
  assert.ok(r2.phone.d4.popBottom <= r2.phone.d4.vh, JSON.stringify(r2.phone.d4));
});
test("check round 2, D-5: the greyed Add takes no hover fade", () => {
  assert.deepStrictEqual(r2.mac.d5, { hover: true, opacity: "1", disabled: true });
});
test("check round 3, F-1: the Added note's Show, her workout opened from her page, then Add Template's Add, Cancel or Back: her page's Back still goes to the Templates page (it said Clients and went there)", () => {
  for (const how of ["add", "cancel", "back"]) assert.deepStrictEqual(r2.mac["f1_" + how], { shown: "client/c1 Templates", landed: "training/t1", herPage: "client/c1 Templates", then: "client/TPL" }, how + ": " + JSON.stringify(r2.mac["f1_" + how]));
});
test("check round 3, E-1: a template with a warm-up added to her workout under way: her app stays on the card she is on (the warm-up at the top sent her back to it, every later card folded)", () => {
  assert.deepStrictEqual(r2.mac.e1, { labels: ["W Jog", "1 Back Squat", "2 Lunge", "3 Arm circles", "4 Biceps curl", "5 Tricep Pushdown"], her: ["w done", "1 current", "2", "3", "4", "5"] }, JSON.stringify(r2.mac.e1));
});

// ---------- check round 4 (reviewer B), add-template-r4-probe.mjs: each fails on the build before it ----------
const r4 = (args, env = {}) => JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "add-template-r4-probe.mjs"), ...args], { encoding: "utf8", timeout: 200000, env: { ...process.env, ...env } }).trim().split("\n").pop());
const r4f = { mac250: r4(["fdbl", "mac:1280x800", "250", "right"], { MANY: "1" }), mac450: r4(["fdbl", "mac:1280x800", "450", "right"], { MANY: "1" }), phone200: r4(["fdbl", "phone:402x812", "200", "right"], { MANY: "1" }) };
const r4p = { phone: r4(["pvrow", "phone:402x812", "500", "last"]), mac: r4(["pvrow", "mac:1280x800", "500", "last"]) };
const r4g = r4(["gone", "mac:1280x800", "cancel"]), r4pic = r4(["pic", "phone:402x812", "open", "add"], { STANDALONE: "1" });
test("check round 4, H-3: while choosing, a double press on a folder's row (a Mac's double click at 250 or 450 ms, a finger's at 200 ms): its second, on the Add of the template drawn there, adds nothing, still choosing in the folder (it went into her workout, unchosen)", () => {
  for (const [k, r] of Object.entries(r4f)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.strictEqual(r.after, "client/TPL f=f1 choosing=true rows=5 pv=false", k + ": " + JSON.stringify(r)); }
});
test("check round 4, H-4: while choosing, a slow double tap (500 ms) on a template's row: the preview stays up, its Add under the second tap adds nothing (it added that template)", () => {
  for (const [k, r] of Object.entries(r4p)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.strictEqual(r.after, "client choosing=true rows=5 pv=true", k + ": " + JSON.stringify(r)); }
});
test("check round 4, H-2: her workout deleted meanwhile: Cancel goes to her page, as Back (it stayed on the Templates page, its Back to Clients)", () => {
  assert.strictEqual(r4g.error, undefined, r4g.error);
  assert.ok(/^cancel: client\/c1 /.test(r4g.s[3]), JSON.stringify(r4g.s));
});
test("check round 4, H-1: after Add, the swipe back to the Templates page (Open's way back) shows no picture of the choosing page (its pick note and an Add on every row)", () => {
  assert.strictEqual(r4pic.error, undefined, r4pic.error);
  assert.deepStrictEqual([r4pic.landed, r4pic.under.pickNote, r4pic.under.adds, r4pic.after], ["training/t1 back='Templates' choosing=false", false, 0, "client/TPL back='Clients' choosing=false"], JSON.stringify(r4pic));
});

// ---------- check round 5 (reviewer B), add-template-r5-probe.mjs: each fails on the build before it ----------
const r5 = (args, env = {}) => JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "add-template-r5-probe.mjs"), ...args], { encoding: "utf8", timeout: 200000, env: { ...process.env, ...env } }).trim().split("\n").pop());
const r5bb = { phone: r5(["backback", "phone:402x812", "400", "add"]), mac: r5(["backback", "mac:1280x800", "500", "add"]) };
const r5pg = r5(["pager", "phone:402x812", "600", "add"]), r5xb = r5(["xback", "phone:402x812", "600", "add"]), r5st = r5(["scrolltap", "mac:1280x800", "250", "50", "add"]);
const r5pic = { root: r5(["pic", "phone:402x812", "open", "cancel"], { STANDALONE: "1" }), folder: r5(["pic", "phone:402x812", "open", "cancel"], { STANDALONE: "1", FOLDER: "1" }) };
test("check round 5, K-1: two quick Backs while choosing, from a folder (a finger at 400 ms, a mouse at 500): one step each, up to the Templates page, then her workout (the second was eaten)", () => {
  for (const [k, r] of Object.entries(r5bb)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.ok(/^training\/t1 choosing=false/.test(r.s2), k + ": " + JSON.stringify(r)); }
});
test("check round 5, K-2: the preview's › twice within a second while choosing turns two pages (the second was eaten)", () => {
  assert.strictEqual(r5pg.error, undefined, r5pg.error);
  assert.deepStrictEqual([r5pg.t0, r5pg.t1, r5pg.t2], ["Workout 7 \u00b7 Arms", "Workout 8 \u00b7 Core", "Workout 9 \u00b7 Legs"]);
});
test("check round 5, K-3: on the phone, the preview's X then Back 41 points away within a second: Back goes (it was eaten)", () => {
  assert.strictEqual(r5xb.error, undefined, r5xb.error); assert.ok(/^training\/t1 /.test(r5xb.s2), JSON.stringify(r5xb));
});
test("check round 5, K-4: on a Mac, a folder clicked, the page scrolled by the wheel, a template under the same spot clicked: its preview opens (it was eaten)", () => {
  assert.strictEqual(r5st.error, undefined, r5st.error); assert.ok(/ pv=true /.test(r5st.s1), JSON.stringify(r5st));
});
test("check round 5, K-5: after Cancel, the swipe back to his own Templates page or folder shows its own picture, not a blank page (every Templates picture went; the ones the choosing replaced now come back)", () => {
  for (const [k, r] of Object.entries(r5pic)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.deepStrictEqual([r.under.has, r.under.pickNote, r.under.adds, r.under.chevs > 0], [true, false, 0, true], k + ": " + JSON.stringify(r.under)); }
});

// ---------- check round 6 (reviewer B), add-template-r6-probe.mjs: each fails on the build before it ----------
const r6 = (args, env = {}) => JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "add-template-r6-probe.mjs"), ...args], { encoding: "utf8", timeout: 200000, env: { ...process.env, ...env } }).trim().split("\n").pop());
const r6a = { row150: r6(["adddbl", "mac:1280x800", "500", "row"], { WHEEL: "2", WHEELAT: "150" }), row60: r6(["adddbl", "mac:1280x800", "500", "row"], { WHEEL: "2", WHEELAT: "60" }), pv: r6(["adddbl", "mac:1280x800", "300", "pv"], { WHEEL: "2", WHEELAT: "150" }) };
const r6d = { tiny: r6(["dbl", "mac:1280x800", "350", "folder", "right"], { INSIDE: "4", WHEEL: "2", WHEELAT: "150" }), inertia: r6(["dbl", "mac:1280x800", "350", "folder", "right"], { WHEEL: "8", WHEELN: "12", WHEELAT: "0" }) };
const r6bn = { top: r6(["picbn", "phone:402x812", "open", "add"], { SWIPEBN: "1", STANDALONE: "1" }), folder: r6(["picbn", "phone:402x812", "open", "add"], { FOLDER: "1", OWNFOLDER: "1", SWIPEBN: "1", STANDALONE: "1" }) }, r6wk = r6(["picwk", "phone:402x812"], { BANNER: "1", STANDALONE: "1" });
const r6sl = r6(["slides", "phone:402x812", "10", "3", "4", "300"]), r6dr = r6(["slowdrag", "phone:402x812", "200", "80", "340"]);
test("check round 6, L-1: a Mac's double click on Add with a wheel event between: its second lands on nothing of the workout (it logged a set, opened the Sets menu or a name box: round 5's wheel let the hold go)", () => {
  for (const [k, r] of Object.entries(r6a)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.ok(/rows=8 done=0,0,0,0,0,0,0,0 .*focus=body menu=false/.test(r.after), k + ": " + r.after); }
});
test("check round 6, L-1: a Mac's double click on a folder's row with a wheel between (a tiny one, or a trackpad's inertia carrying the folder's page 96 points): no template added, still choosing in the folder", () => {
  for (const [k, r] of Object.entries(r6d)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.ok(/^client\/TPL f=f1 choosing=true rows=5/.test(r.after), k + ": " + r.after); }
});
test("check round 6, L-2: the banner's conversation while choosing, then the swipe back to the choosing page: its own picture (the pick note, Add on every row), and the workout's own as it is now (round 5 put his own pictures back there)", () => {
  for (const [k, r] of Object.entries(r6bn)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.deepStrictEqual([r.underBn.pickNote, r.underBn.adds > 0, / choosing=true /.test(r.afterBn)], [true, true, true], k + ": " + JSON.stringify(r.underBn) + " " + r.afterBn); }
  assert.strictEqual(r6wk.error, undefined, r6wk.error); assert.deepStrictEqual([r6wk.under.old, r6wk.under.now, r6wk.under.y], [false, true, "700"], JSON.stringify(r6wk.under));
});
test("check round 6, L-3: a folder's week tabs 37 points apart: the next week within the second is taken (it was eaten)", () => {
  assert.strictEqual(r6sl.error, undefined, r6sl.error); assert.ok(/on=Week 4/.test(r6sl.s2), r6sl.s2);
});
test("check round 6, L-4: on the phone, a folder tapped, the list dragged 145 points, the Add now under the spot tapped: it adds (it was eaten)", () => {
  assert.strictEqual(r6dr.error, undefined, r6dr.error); assert.ok(r6dr.yAfterDrag > 45 && /^training\/t1 choosing=false rows=6/.test(r6dr.s1), JSON.stringify(r6dr));
});
const r7f = r6(["focus", "mac:1280x800", "370"]);
test("check round 7, M-1: a Mac's double click on a folder's row: the held second press leaves no keyboard place on the Add under it, and a Space later adds nothing (in Chrome it focused that Add, and Space added a template never chosen)", () => {
  assert.strictEqual(r7f.error, undefined, r7f.error); assert.deepStrictEqual([r7f.focus, r7f.after], ["body", "client f=f1 choosing=true rows=5"], JSON.stringify(r7f));
});

// ---------- check round 8 (reviewer B), add-template-r8-probe.mjs: each fails on the build before it ----------
const r8 = (args, env = {}) => JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "add-template-r8-probe.mjs"), ...args], { encoding: "utf8", timeout: 200000, env: { ...process.env, ...env } }).trim().split("\n").pop());
const r8dim = r8(["seq", "mac:1280x800", JSON.stringify([{ tap: '[...document.querySelectorAll("#tplList li")].find(li=>li.dataset.tid==="tp1").querySelector("button")', pos: "left" }, { sleep: 1500 }, { tap: { x: 931, y: 471 } }, { sleep: 120 }, { tap: { x: 931, y: 471 }, cc: 2 }, { sleep: 1200 }, { where: "after" }])]);
const r8bn = r8(["bn", "phone:402x812", '$("mbSend")', "450"], { SCROLL: "300", OPEN: "1", TYPE: "On my way" });
const r8ate = r8(["seq", "phone:402x812", JSON.stringify([{ tap: '[...document.querySelectorAll("#tplList li")].find(li=>/Strength/.test(li.textContent))', pos: "right" }, { sleep: 250 }, { tap: "last" }, { sleep: 1500 }, { js: 'const b = document.querySelector("#tplList .tpl-use.pk-ate"); return b ? getComputedStyle(b).opacity + " hover=" + b.matches(":hover") : "none"', name: "ate" }, { where: "after" }])]);
test("check round 8, N-2: a double click on the dim beside the preview (a Mac's window): the first closes it, the second, on the Add under the dim, adds nothing (it added a template never chosen)", () => {
  assert.strictEqual(r8dim.error, undefined, r8dim.error); const a = r8dim.log[r8dim.log.length - 1].at; assert.ok(/^client\/TPL choosing=true rows=5 /.test(a), a);
});
test("check round 8, N-3: on his iPhone, a slow double tap (450 ms) on the message banner's Send while choosing: the second, on the Add under Send, adds nothing (it added that template)", () => {
  assert.strictEqual(r8bn.error, undefined, r8bn.error); assert.ok(/^client\/TPL choosing=true t1=1 Barbell bench press \| 2a Lat Pulldown \| 2b Seated Row \| 3 Face Pull \| 4 Plank$/.test(r8bn.after), r8bn.after);
});
test("check round 8, N-1: on a phone, an Add whose tap the hold ate keeps no faded look (a touch screen keeps the tap's hover: it stayed at 85%)", () => {
  assert.strictEqual(r8ate.error, undefined, r8ate.error); const v = r8ate.log.find((l) => l.js === "ate"); assert.strictEqual(v && v.v, "1 hover=true", JSON.stringify(v));
});

// ---------- check round 9 (reviewer B): fails on the build before it ----------
const r9ate = r8(["seq", "phone:402x812", JSON.stringify([{"js": "const li = [...document.querySelectorAll('#tplList li')].find((l) => l.dataset.tid === 'tp9'); const r = li.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 771); await __wait(300); return scrollY;", "name": "scroll"}, {"tap": "[...document.querySelectorAll('#tplList li')].find((l) => l.dataset.tid === 'tp9').querySelector('button')", "name": "row"}, {"sleep": 550}, {"tap": "last", "name": "eaten"}, {"sleep": 300}, {"js": "const g = $('pvGo'); return { op: getComputedStyle(g).opacity, hover: g.matches(':hover'), ate: g.classList.contains('pk-ate') };", "name": "after eaten"}, {"drag": [200, 300, 200, 250], "steps": 6}, {"sleep": 300}, {"js": "const g = $('pvGo'); return { op: getComputedStyle(g).opacity, hover: g.matches(':hover'), ate: g.classList.contains('pk-ate') };", "name": "after drag on sheet"}, {"sleep": 1200}, {"tap": {"x": 200, "y": 200}, "name": "tap elsewhere"}, {"sleep": 300}, {"js": "const g = $('pvGo'); return { op: getComputedStyle(g).opacity, hover: g.matches(':hover'), ate: g.classList.contains('pk-ate') };", "name": "after tap elsewhere"}, {"where": "end"}])], { MANY: "10" });
test("check round 9, P-1: on a phone, the Add whose tap the hold ate keeps no faded look after a drag (a finger's next press took rs-ate away, and the hover the drag left showed it at 85%), and goes plain at the next tap elsewhere", () => {
  assert.strictEqual(r9ate.error, undefined, r9ate.error); const v = (n) => (r9ate.log.find((l) => l.js === n) || {}).v;
  const seen = (x) => x && { full: +x.op > 0.95, hover: x.hover, ate: x.ate };   /* (opacity eases back from the tap's own press look: 0.98 at 300 ms) */
  assert.deepStrictEqual([seen(v("after eaten")), seen(v("after drag on sheet")), seen(v("after tap elsewhere"))], [{ full: true, hover: true, ate: true }, { full: true, hover: true, ate: true }, { full: true, hover: false, ate: false }], JSON.stringify(r9ate.log.filter((l) => l.js)));
});

// ---------- check round 10: each fails on the build before it ----------
const r10q1 = r8(["seq", "phone:402x812", JSON.stringify([{"js": "maps.trainings.get('tp9').rows = []; fns.render(); await __wait(300); const li = [...document.querySelectorAll('#tplList li')].find((l) => l.dataset.tid === 'tp9'); const r = li.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 771); await __wait(300); return scrollY;", "name": "scroll"}, {"tap": "[...document.querySelectorAll('#tplList li')].find((l) => l.dataset.tid === 'tp9').querySelector('button')", "name": "row"}, {"sleep": 550}, {"tap": "last", "name": "second"}, {"sleep": 300}, {"js": "const g = $('pvGo'); return { dis: g.getAttribute('aria-disabled'), op: getComputedStyle(g).opacity, ate: g.classList.contains('pk-ate') };", "name": "after second"}, {"where": "end"}])], { MANY: "10" }), r10q2 = r8(["press3", "phone:402x812", "eaten"]);
test("check round 10, Q-1: a slow double tap on a row of a template with nothing in it: the preview's greyed Add, its second eaten, stays greyed (it showed at full strength)", () => {
  assert.strictEqual(r10q1.error, undefined, r10q1.error); const v = (r10q1.log.find((l) => l.js === "after second") || {}).v;
  assert.deepStrictEqual(v, { dis: "true", op: "0.5", ate: true });
});
test("check round 10, Q-2: after an eaten tap, the next real press on that Add dims as any press does, and adds at the lift (it showed no press)", () => {
  assert.strictEqual(r10q2.error, undefined, r10q2.error); const l = Object.fromEntries(r10q2.log.map((x) => [x.n, x]));
  assert.ok(+l["down +100"].op < 0.95, JSON.stringify(l["down +100"])); assert.strictEqual(l["lift +30"].rows, 6);
});

// ---------- check round 11: fails on the build before it ----------
// (v404: the card is still sliding up then, its Add under the screen's foot at 200 ms: the slide ended first, the tap on the Add itself; and as a finger does it, where the Add comes to rest)
const [r11, r11up] = [[{ js: "for (const a of document.getAnimations()) if (a.effect && [$('pvBox'), $('pvSheet')].includes(a.effect.target)) a.finish(); return 1;", name: "slid" }, { tap: '$("pvGo")' }], [{ tap: { x: 201, y: 771 } }]].map((first) => r8(["seq", "phone:402x812", JSON.stringify([{ tap: '[...document.querySelectorAll("#tplList li")].find(li=>li.dataset.tid==="tp2").querySelector("button")', pos: "left" }, { sleep: 200 }, ...first, { sleep: 600 }, { tap: "last" }, { sleep: 400 }, { js: 'return { pv: !$("pvSheet").hidden, rows: maps.trainings.get("t1") ? maps.trainings.get("t1").rows.length : null, ate: $("pvGo").classList.contains("pk-ate") }', name: "r1" }, { sleep: 900 }, { where: "end" }])], { MANY: "4" }));
test("check round 11, R-1: a tap on the preview's Add in its first 350 ms (taken no notice of), then a retry 600 ms later: the retry adds (it was eaten as a double press's second, two taps doing nothing)", () => {
  for (const r of [r11, r11up]) { assert.strictEqual(r.error, undefined, r.error); assert.deepStrictEqual((r.log.find((l) => l.js === "r1") || {}).v, { pv: false, rows: 6, ate: false }); }
});

// ---------- check round 12: each fails on the build before it ----------
const s12 = (size, steps, env = {}) => r8(["seq12", size, JSON.stringify(steps)], env);
const r12 = {
  greyKey: s12("mac:1280x800", [{ at: "row:tp3" }, { at: "pvGo", wait: 700 }, { key: "ArrowRight", wait: 150 }, { at: "pvGo", wait: 250 }], { EXTRA: 'maps.trainings.get("tp3").rows = [];' }),
  greySlide: s12("phone:402x812", [{ at: "row:tp3" }, { at: "pvGo", wait: 700 }, { slide: [230, 768, 40, 772], wait: 120 }, { at: "pvGo", wait: 250 }], { EXTRA: 'maps.trainings.get("tp3").rows = [];' }),
  missPreview: s12("mac:1280x800", [{ at: "row:tp2" }, { js: "return null" }, { at: "pvGo+0,-40", wait: 900 }, { at: "pvGo+0,0", wait: 300 }]),
  missList: s12("phone:402x812", [{ at: "395,398", wait: 300 }, { at: "useOf:tp2", wait: 400 }]),
};
test("check round 12, S-1, S-2: a press that does nothing (a greyed Add, then the next template by → or a slide; a miss 40 points above the preview's Add, or beside a row's Add) holds nothing: the Add pressed next within the second adds (it was eaten, two presses doing nothing)", () => {
  for (const [k, r] of Object.entries(r12)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.ok(/^training\/t1 choosing=false pv=false rows=6 /.test(r.end), k + ": " + r.end); }
});

// ---------- check round 13: fails on the build before it ----------
const T1_EXTRA = "const C = maps.clients.get(TPL); C.folders = [{ id: \"f2\", kind: \"folder\", name: \"One week\", parent: null, at: \"2026-12-01\" }, { id: \"w1\", kind: \"slide\", name: \"Week 1\", parent: \"f2\", at: \"2026-12-02\" }]; for (let k = 0; k < 4; k++) maps.trainings.set(\"tw\" + k, { id: \"tw\" + k, clientId: TPL, title: \"In week \" + k, date: \"2026-01-01\", createdAt: \"2026-12-01T10:00:00.000Z\", completedAt: null, skippedAt: null, template: { program: \"My templates\", folder: \"w1\", phase: 0, stage: 0, n: 30 + k }, rows: [R(\"q\" + k, \"1\", \"Goblet Squat\")] });", T1 = {"phone:402x812": [{"js": "fns.go({ name: 'client', id: '00000000-0000-4000-8000-0000000000f1', folder: 'f2' }); await __wait(800); const t = document.querySelector('#tplList .seg button.on'), a = document.querySelector('#tplList .tpl-use'); return [__box(t), __box(a)];", "name": "boxes"}, {"tap": {"x": 352, "y": 268}, "name": "tabtap"}, {"sleep": 500}, {"tap": {"x": 352, "y": 300}, "name": "add"}, {"sleep": 1400}, {"where": "end"}], "mac:1280x800": [{"js": "fns.go({ name: 'client', id: '00000000-0000-4000-8000-0000000000f1', folder: 'f2' }); await __wait(800); const t = document.querySelector('#tplList .seg button.on'), a = document.querySelector('#tplList .tpl-use'); return [__box(t), __box(a)];", "name": "boxes"}, {"tap": {"x": 930, "y": 268}, "name": "tabtap"}, {"sleep": 500}, {"tap": {"x": 930, "y": 300}, "name": "add"}, {"sleep": 1400}, {"where": "end"}]};
const r13 = Object.fromEntries(Object.entries(T1).map(([size, steps]) => [size, r8(["seq", size, JSON.stringify(steps)], { EXTRA: T1_EXTRA })]));
test("check round 13, T-1: a press on the week's tab already chosen (a folder of one week), then the Add just under it within the second: it adds (the tab, which only drew its week again, held the spot and the Add was eaten)", () => {
  for (const [k, r] of Object.entries(r13)) { assert.strictEqual(r.error, undefined, k + ": " + r.error); assert.ok(/^training\/t1 choosing=false rows=6 /.test(r.end), k + ": " + r.end); }
});

// ---------- check round 14: each fails on the build before it (the held routes: still held) ----------
const R14 = [{"name": "u1/mac-dim150-add450", "size": "mac:1280x800", "steps": [{"at": "row:tp2", "wait": 300}, {"at": "372,760", "wait": 150}, {"at": "405,760", "wait": 450}], "env": {}, "want": "add"}, {"name": "u1/mac-dim200-add700", "size": "mac:1280x800", "steps": [{"at": "row:tp2", "wait": 300}, {"at": "370,750", "wait": 200}, {"at": "402,755", "wait": 700}], "env": {}, "want": "add"}, {"name": "p2/up-pull-tap40", "size": "phone:402x812", "steps": [{"at": "row:tp2"}, {"slide": [201, 60, 201, 520], "wait": 800}, {"at": "352,324", "wait": 40}, {"at": "same", "wait": 400}], "env": {}, "want": "add"}, {"name": "p2/up-pull-tap120", "size": "phone:402x812", "steps": [{"at": "row:tp2"}, {"slide": [201, 60, 201, 520], "wait": 800}, {"at": "352,324", "wait": 120}, {"at": "same", "wait": 400}], "env": {}, "want": "add"}, {"name": "bn/bnX-phone-tap60", "size": "phone:402x812", "steps": [{"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(900); fns.bnExpand(); await __wait(800); return !$(\"msgDim\").hidden;"}, {"at": "46,42", "wait": 100}, {"at": "352,324", "wait": 60}, {"at": "same", "wait": 400}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}, "want": "add"}, {"name": "bn/bnDim-phone-150", "size": "phone:402x812", "steps": [{"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(900); fns.bnExpand(); await __wait(800); return !$(\"msgDim\").hidden;"}, {"at": "201,600", "wait": 100}, {"at": "352,324", "wait": 150}, {"at": "same", "wait": 400}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}, "want": "add"}, {"name": "bo3/out+0-y62-h40", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"js": "window.__dn = null; addEventListener(\"pointerdown\", (e) => { if (window.__dn == null) window.__dn = e.target.closest(\"#msgBanner\") ? \"banner\" : \"other\"; }, true); return 1;"}, {"js": "await new Promise((r) => { const t = setInterval(() => { if ($(\"msgBanner\").classList.contains(\"out\")) { clearInterval(t); r(); } }, 4); }); return \"out\";"}, {"at": "352,62", "wait": 0, "hold": 40}, {"js": "await __wait(600); return \"down:\" + window.__dn;"}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}, "want": "held"}, {"name": "c3/dimdbl-mac:1024x768-150", "size": "mac:1024x768", "steps": [{"at": "row:tp4"}, {"at": "800,398", "wait": 700}, {"at": "same", "wait": 150}], "env": {}, "want": "held"}, {"name": "c3/dimdbl-mac:1024x768-300", "size": "mac:1024x768", "steps": [{"at": "row:tp4"}, {"at": "800,398", "wait": 700}, {"at": "same", "wait": 300}], "env": {}, "want": "held"}];
/* (bo3's tap at y 66, the leaving banner's last point, is left out: by a point of its slide it begins on the Add itself, a press that is meant. bo3's own y 62 lies 4 points inside that edge: on a busy Mac the press can reach the page a few frames after the banner began to leave, and so begin on the Add too. So the scene reads where its press began (`__dn`): on the banner it must be held, on the Add it must add, as a meant press; it runs up to three times for a press that begins on the banner, and round 15's V-1 holds the banner's middle, 40 to 450 ms) */
const downOf = (o) => ((o.log || []).map((x) => x.js).find((v) => typeof v === "string" && v.startsWith("down:")) || "down:?").slice(5);
const r14 = R14.map((c) => { if (!c.name.startsWith("bo3")) return { ...c, out: r8(["seq13", c.size, JSON.stringify(c.steps)], c.env) }; let out, down; for (let k = 0; k < 3; k++) { out = r8(["seq13", c.size, JSON.stringify(c.steps)], c.env); down = downOf(out); if (down === "banner") break; } return { ...c, out, want: down === "banner" ? "held" : "add", down }; });
test("check round 14, U-1 to U-4: a press that changed nothing on screen (the dim in the preview's first 350 ms, the dim of a preview sliding away after a pull, the banner's fading dim) holds nothing, its retry on the Add adds; a press begun on the banner as it leaves by itself adds nothing under it; and a dim's double press, which changes the screen, is still held", () => {
  for (const c of r14) { assert.strictEqual(c.out.error, undefined, c.name + ": " + c.out.error); if (c.down) assert.ok(c.down === "banner" || c.down === "other", c.name + ": its press was never heard (" + c.down + ")"); if (c.want === "add") assert.ok(/^training\/t1 choosing=false /.test(c.out.end), c.name + ": " + c.out.end); else assert.ok(/^client\/TPL choosing=true pv=false rows=5 /.test(c.out.end), c.name + ": " + c.out.end); }
});

// ---------- check round 15: fails on the build before it ----------
const R15 = [{"name": "vA/vA-out+0-h40", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"js": "await new Promise((r) => { const t = setInterval(() => { if ($(\"msgBanner\").classList.contains(\"out\")) { clearInterval(t); r(); } }, 4); }); return \"out\";"}, {"at": "352,58", "wait": 0, "hold": 40}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}, {"name": "vA/vA-out+0-h300", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"js": "await new Promise((r) => { const t = setInterval(() => { if ($(\"msgBanner\").classList.contains(\"out\")) { clearInterval(t); r(); } }, 4); }); return \"out\";"}, {"at": "352,58", "wait": 0, "hold": 300}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}, {"name": "vA/vA-out+0-h360", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"js": "await new Promise((r) => { const t = setInterval(() => { if ($(\"msgBanner\").classList.contains(\"out\")) { clearInterval(t); r(); } }, 4); }); return \"out\";"}, {"at": "352,58", "wait": 0, "hold": 360}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}, {"name": "vA/vA-out+0-h400", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"js": "await new Promise((r) => { const t = setInterval(() => { if ($(\"msgBanner\").classList.contains(\"out\")) { clearInterval(t); r(); } }, 4); }); return \"out\";"}, {"at": "352,58", "wait": 0, "hold": 400}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}, {"name": "vA/vA-out+0-h450", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"js": "await new Promise((r) => { const t = setInterval(() => { if ($(\"msgBanner\").classList.contains(\"out\")) { clearInterval(t); r(); } }, 4); }); return \"out\";"}, {"at": "352,58", "wait": 0, "hold": 450}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}];
const r15 = R15.map((c) => ({ ...c, out: r8(["seq13", c.size, JSON.stringify(c.steps)], c.env) }));
test("check round 15, V-1: a finger's press begun on the message banner as it leaves by itself, held 40 to 450 ms: its click adds nothing under it (held 360 ms or more, it came after askEat's 350 ms and added the template under it)", () => {
  for (const c of r15) { assert.strictEqual(c.out.error, undefined, c.name + ": " + c.out.error); assert.ok(/^client\/TPL choosing=true pv=false rows=5 /.test(c.out.end), c.name + ": " + c.out.end); }
});

// ---------- check round 16: fails on the build before it ----------
const R16 = [{"name": "R-norel", "size": "mac:1280x800", "steps": [{"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return $(\"msgBanner\").className + \" \" + JSON.stringify($(\"msgBanner\").getBoundingClientRect());"}, {"raw": [{"waitOut": 1}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mouseMoved", "x": 640, "y": 40}}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mousePressed", "x": 640, "y": 40, "button": "right", "buttons": 2, "clickCount": 1, "modifiers": 0}}, {"sleep": 600}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mouseMoved", "x": 640, "y": 300, "buttons": 0}}]}, {"at": "useOf:tp2", "wait": 1200}, {"js": "return maps.trainings.get(\"t1\").rows.map((r) => r.label + \":\" + (r.setsDone || 0)).join(\",\") + \" view=\" + i.get().view.name;"}, {"at": "useOf:tp2", "wait": 1500}, {"js": "return maps.trainings.get(\"t1\").rows.map((r) => r.label + \":\" + (r.setsDone || 0)).join(\",\") + \" view=\" + i.get().view.name;"}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}, {"name": "Ctrl-norel", "size": "mac:1280x800", "steps": [{"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return $(\"msgBanner\").className + \" \" + JSON.stringify($(\"msgBanner\").getBoundingClientRect());"}, {"raw": [{"waitOut": 1}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mouseMoved", "x": 640, "y": 40}}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mousePressed", "x": 640, "y": 40, "button": "left", "buttons": 1, "clickCount": 1, "modifiers": 2}}, {"sleep": 600}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mouseMoved", "x": 640, "y": 300, "buttons": 0}}]}, {"at": "useOf:tp2", "wait": 1200}, {"js": "return maps.trainings.get(\"t1\").rows.map((r) => r.label + \":\" + (r.setsDone || 0)).join(\",\") + \" view=\" + i.get().view.name;"}, {"at": "useOf:tp2", "wait": 1500}, {"js": "return maps.trainings.get(\"t1\").rows.map((r) => r.label + \":\" + (r.setsDone || 0)).join(\",\") + \" view=\" + i.get().view.name;"}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}, {"name": "R-norel-late", "size": "mac:1280x800", "steps": [{"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return $(\"msgBanner\").className + \" \" + JSON.stringify($(\"msgBanner\").getBoundingClientRect());"}, {"raw": [{"waitOut": 1}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mouseMoved", "x": 640, "y": 40}}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mousePressed", "x": 640, "y": 40, "button": "right", "buttons": 2, "clickCount": 1, "modifiers": 0}}, {"sleep": 600}, {"m": "Input.dispatchMouseEvent", "p": {"type": "mouseMoved", "x": 640, "y": 300, "buttons": 0}}]}, {"js": "$(\"pickCancel\").click(); await __wait(1500); return i.get().view.name;"}, {"js": "await __wait(20000); return 1;"}, {"at": "COMPLETE1", "wait": 500}, {"js": "return maps.trainings.get(\"t1\").rows.map((r) => r.label + \":\" + (r.setsDone || 0)).join(\",\") + \" view=\" + i.get().view.name;"}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}];
const r16 = R16.map((c) => ({ ...c, out: r8(["seq16b", c.size, JSON.stringify(c.steps)], c.env) }));
test("check round 16, W-1: a right or Control press on the banner as it leaves (on a Mac its menu takes the release): the next ordinary click is never eaten, the Add's first press adds, and later her Complete set's (it stayed set, eating a click anywhere)", () => {
  for (const c of r16) {
    assert.strictEqual(c.out.error, undefined, c.name + ": " + c.out.error);
    const clk = (c.out.clk || []).filter((x) => x.k === "click" && x.tgt !== "tMore" && !/^wopt( pr)?$/.test(x.tgt)).map((x) => x.tgt || "row");   // (v399: a menu's row still wears its press as its click comes)
    if (c.name === "R-norel-late") assert.strictEqual(clk.slice(0, 2).join(" "), "rows hapticSwitch", c.name + ": " + clk.join(" "));
    else { const after = (c.out.clk || []).filter((x) => x.k === "after").map((x) => x.rows + " " + x.v); assert.strictEqual(after[2], "6 training", c.name + ": " + after.join(", ")); }
  }
});

// ---------- check round 17: fails on the build before it ----------
const R17 = [{"name": "touch-ctrl-h40", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"raw": [{"waitOut": 1}, {"m": "Input.dispatchTouchEvent", "p": {"type": "touchStart", "touchPoints": [{"x": 352, "y": 58, "id": 1}], "modifiers": 2}}, {"sleep": 40}, {"m": "Input.dispatchTouchEvent", "p": {"type": "touchEnd", "touchPoints": [], "modifiers": 2}}]}, {"js": "return maps.trainings.get(\"t1\").rows.length + \" \" + i.get().view.name + \" choosing=\" + !!fns.addForNow();"}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}, {"name": "touch-ctrl-h400", "size": "phone:402x812", "steps": [{"js": "const b = document.querySelector(\"#tplList li[data-tid=\\\"tp1\\\"] .tpl-use\"); const r = b.getBoundingClientRect(); window.scrollBy(0, r.top + r.height / 2 - 40); await __wait(400); return 1;"}, {"js": "const r = maps.trainings.get(\"t2\").rows[0]; r.clientNote = \"Knee note\"; r.clientNoteBy = \"client\"; r.clientNoteAt = new Date().toISOString(); fns.bnNews(); await __wait(800); return 1;"}, {"raw": [{"waitOut": 1}, {"m": "Input.dispatchTouchEvent", "p": {"type": "touchStart", "touchPoints": [{"x": 352, "y": 58, "id": 1}], "modifiers": 2}}, {"sleep": 400}, {"m": "Input.dispatchTouchEvent", "p": {"type": "touchEnd", "touchPoints": [], "modifiers": 2}}]}, {"js": "return maps.trainings.get(\"t1\").rows.length + \" \" + i.get().view.name + \" choosing=\" + !!fns.addForNow();"}], "env": {"EXTRA": "maps.clients.set(\"c2\", { id: \"c2\", name: \"Sam Lee\", email: \"sam@example.com\", unit: \"lb\", notes: { log: [] } }); maps.trainings.set(\"t2\", { id: \"t2\", clientId: \"c2\", title: \"Legs\", date: fns.today(), createdAt: \"2026-11-01T10:00:00.000Z\", completedAt: null, skippedAt: null, rows: [R(\"s1\", \"1\", \"Squat\")] }); i.set({ syncedOnce: true }); fns.bnNews();"}}];
const r17 = R17.map((c) => ({ ...c, out: r8(["seq16b", c.size, JSON.stringify(c.steps)], c.env) }));
test("check round 17, X-1: a finger's tap with Control held (an iPad's keyboard) begun on the banner as it leaves: its click adds nothing under it (round 16 left every Control press out, and it added the template under it)", () => {
  for (const c of r17) { assert.strictEqual(c.out.error, undefined, c.name + ": " + c.out.error); assert.ok(/^client\/TPL choosing=true pv=false rows=5 /.test(c.out.end), c.name + ": " + c.out.end); }
});
