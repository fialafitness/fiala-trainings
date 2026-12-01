// v328, the owner's ask (30 Nov 2026): "if in a coach view of the app I have lets say exercise 1, exercise 2 and exercise 3 ... if I delete exercise 2
// then exercise 3 should be automatically renamed to exercise 2". Delete exercise already closed the numbers up (v276); what he met was a superset made
// with the number picker: exercise 2 joined into 1 left 1a, 1b, 3, with no exercise 2. Now a number picked or typed that leaves a number with no exercise
// closes the numbers up as Delete does (main.js closeNumbers, through renumber). A client workout marks each exercise he numbers by hand; a save's
// merge crossing her phone or his iPad gives his copy the numbers the release before would have had, merges as before, then closes up (sync.js
// mergeServerRows, unclose): read as his own, the close-up's numbers made supersets nobody made and lost the iPad's warm-up (the v328 review, F1 to F7).
// The Mac's pick is main.js's own (the label, closeNumbers, the page's tidy and save); the iPad's and her phone's changes land on the stand-in server
// as main.js writes them. Each crossing runs four ways: online, no signal then his waiting save, no signal then a sync first, and no signal then the app
// closed and opened again (the marks kept with the queue). Made-up people only.
import fs from "node:fs";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { tidyLabels, cmpLabel, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "5e4d3c2b-1111-4a2b-8c3d-4e5f6a7b8c9d", W = "5e4d3c2b-2222-4a2b-8c3d-4e5f6a7b8c9d";
let n = 0; const bump = (s) => { s.updated_at = "2026-11-30T22:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };   // another device's write
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };   // the app's local day (never UTC)
const coach = (sb) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", templateDraft: null, offline: false, offlineEntry: null }); };
const sync = async () => { await fns.syncDownNow(); await settle(); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" }, tab: "workouts" }); app.reset(); localStorage.clear(); };
const relaunch = async (sb) => {                                         // the app closed and opened again with no signal: what the device keeps, main.js's own boot
  const keep = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)]);
  quiet(); app.reset(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v);
  localStorage.setItem("fiala.trainings.role", JSON.stringify({ email: "coach@x.com", role: "trainer" }));
  const lib = globalThis.supabase; delete globalThis.supabase;
  try { await fns.boot(); } finally { if (lib !== undefined) globalThis.supabase = lib; }
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: true, offlineEntry: null });
};
const AVA = () => ({ id: C, name: "Ava Example", unit: "lb", email: "ava@example.com", phone: "3105550111", notes: { log: [] } });
const legs = (rows) => ({ id: W, clientId: C, title: "Legs", date: day(0), createdAt: "2026-11-20T16:00:00.000Z", rows, completedAt: null, skippedAt: null });
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", tempo: "", rest: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const FOUR = () => [ex("bs", "1", "Back squat"), ex("lu", "2", "Lunge"), ex("lp", "3", "Leg press"), ex("pk", "4", "Plank")];
const cards = (rows) => { const ys = JSON.parse(JSON.stringify(rows || [])); tidyLabels(ys); ys.sort((a, b) => cmpLabel(a.label, b.label)); return fns.groupsOf(ys).map((g) => g.rows.map((r) => r.label + " " + r.name + (r.id === "lu" || !r.setsDone ? "" : " " + r.setsDone + "/3")).join(" + ")); };   // the cards as the page draws them (Lunge's sets aside: joined into a begun card it takes the card's round, as before v328)
const page = () => { app.set({ view: { name: "training", id: W }, renderedTraining: null }); try { fns.render(); } catch (_) {} app.set({ view: { name: "clients" }, renderedTraining: null }); };   // the Mac's page drawn (its tidy saved)
const onServer = (sb, fn) => { const s = sb.tables.ft_trainings.get(W); fn(s.data); bump(s); };
const other = {
  none: () => () => {},
  pick: (rid, to, close = false) => (d) => { d.rows.find((x) => x.id === rid).label = String(to); if (close) fns.renumber(d, null, false); tidyLabels(d.rows, rid); },   // the iPad's number picker (close: the iPad on this release closes up too)
  del: (rid) => (d) => { const g = d.rows.find((x) => x.id === rid); d.rows = d.rows.filter((x) => x.id !== rid); fns.renumber(d, g, false); },   // the iPad's Delete exercise
  start: (rid) => (d) => {                                                // her Start this exercise (main.js's own, on a copy under its own id, in client mode)
    const t = { ...JSON.parse(JSON.stringify(d)), id: "phone-" + W }, key = String(t.rows.find((x) => x.id === rid).label).match(/^\d+/)[0];
    app.set({ clientMode: true }); let res; try { res = fns.startExerciseNow(t, key); } finally { app.set({ clientMode: false }); maps.pendingOrder.delete(t.id); const k = "trainings/" + t.id; clearTimeout(maps.timers.get(k)); maps.timers.delete(k); maps.dirty.delete(k); }
    if (!res || !res.changed) throw new Error("(the setup) her Start this exercise changed nothing");
    const lab = new Map(t.rows.map((x) => [x.id, x.label])); for (const x of d.rows) if (lab.has(x.id)) x.label = lab.get(x.id);
  },
  set: (rid) => (d) => { const r = d.rows.find((x) => x.id === rid); r.weights = ["30"]; r.repsDone = ["10"]; r.setsDone = 1; r.unit = "lb"; r.logSeq = (r.logSeq || 0) + 1; },   // her set 1 (client_log_set's fields)
  all: (...fs) => (d) => { for (const f of fs) f(d); },
};
// the Mac's number picker as main.js runs it: the number, the close-up (closeNumbers), the page's tidy with the exercise just numbered, and the save
const macPick = (...picks) => () => { const t = maps.trainings.get(W); for (const [rid, to] of picks) { const r = t.rows.find((x) => x.id === rid), prev = r.label; r.label = String(to); fns.closeNumbers(t, r, prev); tidyLabels(t.rows, rid); t.rows.sort((a, b) => cmpLabel(a.label, b.label)); } fns.scheduleSave("trainings", W); page(); };
const macDel = (rid) => () => { const t = maps.trainings.get(W), r = t.rows.find((x) => x.id === rid); t.rows = t.rows.filter((x) => x.id !== r.id); fns.renumber(t, r); fns.touchState(W, "orderDel"); fns.scheduleSave("trainings", W); page(); };   // the card's "…" > Delete exercise (deleteRow)
const macAdd = (id, name) => () => { app.set({ view: { name: "training", id: W }, renderedTraining: null }); try { fns.addExercise(); } catch (_) {} app.set({ view: { name: "clients" }, renderedTraining: null }); const t = maps.trainings.get(W), r = t.rows[t.rows.length - 1]; r.id = id; r.name = name; fns.scheduleSave("trainings", W); };   // + Add exercise, its name typed
const seq = (...fs) => async () => { for (const f of fs) await f(); };
const hold = () => { const k = "trainings/" + W; clearTimeout(maps.timers.get(k)); maps.timers.delete(k); };   // his next save waits until the test sends it (flushOne): on a loaded machine its timer fired before the other side's change
const landed = async () => { const until = Date.now() + 10000; do await tick(5); while (app.get().inflight > 0 && Date.now() < until); };   // his save that is out has landed (a fixed wait failed under a loaded machine)
const together = (cs) => cs.map((c) => c.split(" + ").map((x) => x.replace(/^\S+ /, "").replace(/ \d+\/\d+$/, "")).sort().join(" + ")).sort();   // which exercises share a card, whatever its number
const tightCards = (cs) => { const ns = cs.map((c) => (/^(\d+)/.exec(c) || [])[1]).filter(Boolean).map(Number); return ns.every((v, i) => v === i + 1); };
const ROUTES = ["online", "no signal, then his waiting save", "no signal, then a sync first", "no signal, the app closed and opened again, then a sync"];
async function crossed(rows, theirs, mine) {                              // per route: the server, the Mac after its save's merge, and the Mac after its next sync
  const out = {};
  for (const route of ROUTES) {
    const sb = makeSupabase(); coach(sb); const log = {};
    sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs(JSON.parse(JSON.stringify(rows))), { client_id: C });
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
    } finally { done(); }
    out[route] = log;
  }
  return out;
}
const each = (out, check) => { for (const [route, l] of Object.entries(out)) { assert.deepStrictEqual(l.mac, l.server, route + ": the Mac after its save shows what the server holds"); assert.deepStrictEqual(l.after, l.server, route + ": and after its next sync"); check(l, route); } };

test("his case: 1, 2, 3 and exercise 2 joined into 1 (the number picker) is 1a, 1b, 2, never 1a, 1b, 3; Delete still closes up as before; moved to the end, to W or typed past the end, the numbers close up too", () => {
  const t = legs([ex("bs", "1", "Back squat"), ex("lu", "2", "Lunge"), ex("lp", "3", "Leg press")]); maps.trainings.set(W, t);
  const pick = (rid, to) => { const r = t.rows.find((x) => x.id === rid), prev = r.label; r.label = String(to); fns.closeNumbers(t, r, prev); tidyLabels(t.rows, rid); t.rows.sort((a, b) => cmpLabel(a.label, b.label)); return t.rows.map((x) => x.label + " " + x.name); };
  try {
    assert.deepStrictEqual(pick("lu", 1), ["1a Back squat", "1b Lunge", "2 Leg press"], "exercise 3 becomes exercise 2");
    assert.deepStrictEqual(pick("bs", 3), ["1 Lunge", "2 Leg press", "3 Back squat"], "the superset's first moved to the end (3): its partner is alone, and nothing is left on 2");
    assert.deepStrictEqual(pick("lu", "W"), ["W Lunge", "1 Leg press", "2 Back squat"], "a warm-up has no number: the others start at 1");
    assert.deepStrictEqual(pick("lp", "12"), ["W Lunge", "1 Back squat", "2 Leg press"], "typed past the end (12): the last place");
    assert.deepStrictEqual(pick("bs", 2), ["W Lunge", "1a Leg press", "1b Back squat"], "joined into the next card: that card takes number 1");
    const before = t.rows.map((x) => x.label); assert.strictEqual(fns.closeNumbers(t, t.rows[1]), false, "no number left empty: nothing changes"); assert.deepStrictEqual(t.rows.map((x) => x.label), before);
  } finally { maps.trainings.delete(W); maps.trainerState.delete(W); done(); }
});
test("the marks a save's merge reads: in a client workout each number he picks is marked with the number the release before would have given it (the card it joined's, one past the last for the end, 0 before them all, none for a warm-up), the first one marking every exercise with its number then; + Add exercise and Delete mark too; a template marks nothing (its draft waits for Save template)", () => {
  const st = () => [...(maps.trainerState.get(W) || [])].sort();
  try {
    const t = legs(FOUR()); maps.trainings.set(W, t); maps.trainerState.delete(W);
    const pick = (rid, to) => { const r = t.rows.find((x) => x.id === rid), prev = r.label; r.label = String(to); const ch = fns.closeNumbers(t, r, prev); tidyLabels(t.rows, rid); t.rows.sort((a, b) => cmpLabel(a.label, b.label)); return ch; };
    assert.strictEqual(pick("lu", 1), true); assert.deepStrictEqual(st(), ["hand:bs=1", "hand:lp=3", "hand:lu=1", "hand:pk=4"], "Lunge joined card 1; the others as they were");
    assert.strictEqual(pick("pk", 2), false, "Plank into Leg press's card from the last place: nothing to close up"); assert.deepStrictEqual(st(), ["hand:bs=1", "hand:lp=3", "hand:lu=1", "hand:pk=3"], "marked all the same, on Leg press's 3 (the v328 review, F1: unmarked, the merge split his superset)");
    assert.deepStrictEqual(t.rows.map((x) => x.label + " " + x.name), ["1a Back squat", "1b Lunge", "2a Leg press", "2b Plank"]);
    pick("bs", 3); assert.deepStrictEqual(st(), ["hand:bs=4", "hand:lp=3", "hand:lu=1", "hand:pk=3"], "Back squat to the end: one past the last (4)");
    pick("pk", 0); assert.deepStrictEqual(st().filter((f) => f.startsWith("hand:pk")), ["hand:pk=0"], "a 0 typed: before them all");
    pick("lu", "W"); assert.deepStrictEqual(st().filter((f) => f.startsWith("hand:lu")), ["hand:lu="], "a warm-up: no number");
    const n = { id: "nw", label: "9", name: "Step-up" }; t.rows.push(n); fns.markAdded(t, n); assert.deepStrictEqual(st().filter((f) => f.startsWith("hand:nw")), ["hand:nw=5"], "+ Add exercise: one past the last (Back squat's 4)");
    const g = t.rows.find((x) => x.id === "lp"); t.rows = t.rows.filter((x) => x !== g); fns.renumber(t, g); assert.deepStrictEqual(st().filter((f) => !f.startsWith("hand:lp")), ["hand:bs=4", "hand:lu=", "hand:nw=5", "hand:pk=0"], "Delete: the marks stay as they were (r29, M29-2: marked with the numbers as they closed up, the numbers a pick earlier in the save had closed read as his own on the merge)");
  } finally { maps.trainings.delete(W); maps.trainerState.delete(W); done(); }
  try {
    const tp = { ...legs(FOUR()), id: "tpl-x", clientId: TEMPLATES_ID }; maps.trainings.set(tp.id, tp); maps.trainerState.delete(tp.id);
    const r = tp.rows.find((x) => x.id === "lu"); r.label = "1"; assert.strictEqual(fns.closeNumbers(tp, r), true); assert.strictEqual(maps.trainerState.has(tp.id), false, "a template: no marks");
    assert.deepStrictEqual(tp.rows.map((x) => x.label + " " + x.name), ["1 Back squat", "1 Lunge", "2 Leg press", "3 Plank"]);
  } finally { maps.trainings.delete("tpl-x"); maps.trainerState.delete("tpl-x"); done(); }
});
test("main.js closes the numbers up after the number picker's pick and after a number typed, once the card the exercise left has been read for its sets (takeCardSets)", () => {
  assert.ok(src.includes("takeCardSets(cur); closeUp(cur); save(); S.renderedTraining = null; render();"), "the number picker");
  assert.ok(src.includes("takeCardSets(labelAtFocus); closeUp(labelAtFocus); S.renderedTraining = null; render();"), "a number typed, as he leaves the box");
  assert.ok(src.includes("const closeUp = (prev) => { closeNumbers(t, r, prev); save(); };"));
});

test("alone: his join (Lunge into Back squat's card) closes up on the server: 1a Back squat + 1b Lunge, 2 Leg press, 3 Plank, by every route", async () => {
  each(await crossed(FOUR(), other.none(), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Lunge", "2 Leg press", "3 Plank"], route));
});
test("her set on Back squat crossing his join: her set stands, his superset stands, the numbers close up", async () => {
  each(await crossed(FOUR(), other.set("bs"), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat 1/3 + 1b Lunge", "2 Leg press", "3 Plank"], route));
});
test("her Start this exercise (Plank, with and without a set; Leg press with a set) crossing his join: the card she began stays first, his superset stays together, nothing joins a card nobody put it in, no gap", async () => {
  each(await crossed(FOUR(), other.start("pk"), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2a Back squat + 2b Lunge", "3 Leg press"], route));
  each(await crossed(FOUR(), other.all(other.start("pk"), other.set("pk")), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank 1/3", "2a Back squat + 2b Lunge", "3 Leg press"], route));
  each(await crossed(FOUR(), other.all(other.start("lp"), other.set("lp")), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1 Leg press 1/3", "2a Back squat + 2b Lunge", "3 Plank"], route));
});
test("his move of Back squat to the end crossing her Start this exercise on Plank: her order stands and Back squat is last on a card of its own (read as his own numbers, the close-up made 3a Leg press + 3b Back squat, a superset nobody made)", async () => {
  each(await crossed(FOUR(), other.start("pk"), macPick(["bs", 5])), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2 Lunge", "3 Leg press", "4 Back squat"], route));
  each(await crossed(FOUR(), other.all(other.start("pk"), other.set("pk")), macPick(["bs", 5])), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank 1/3", "2 Lunge", "3 Leg press", "4 Back squat"], route));
});
test("his iPad's change crossing his join on the Mac: its Delete of Plank, its Delete of Back squat, and its join of Plank into Leg press's card all stand (read as his own numbers, the iPad's join was split: 2 Leg press, 3 Plank)", async () => {
  each(await crossed(FOUR(), other.del("pk"), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Lunge", "2 Leg press"], route));
  each(await crossed(FOUR(), other.del("bs"), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1 Lunge", "2 Leg press", "3 Plank"], route));
  each(await crossed(FOUR(), other.pick("pk", 3), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Lunge", "2a Leg press + 2b Plank"], route));
  each(await crossed(FOUR(), other.pick("pk", 3, true), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Lunge", "2a Leg press + 2b Plank"], route + " (the iPad on this release)"));
});
test("two joins crossing on the same exercise (the Mac puts Lunge with Leg press, the iPad puts Leg press with Back squat): both stand, in one card, and the numbers close up once both devices close up", async () => {
  each(await crossed(FOUR(), other.pick("lp", 1, true), macPick(["lu", 3])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Leg press + 1c Lunge", "2 Plank"], route));
});
test("a warm-up made on the Mac crossing her set on Lunge, and two picks before one save crossing her Start: the numbers start at 1 after the warm-up, her set and order stand", async () => {
  each(await crossed(FOUR(), other.set("lu"), macPick(["bs", "W"])), (l, route) => assert.deepStrictEqual(l.server, ["W Back squat", "1 Lunge", "2 Leg press", "3 Plank"], route));
  each(await crossed(FOUR(), other.start("pk"), macPick(["lu", 1], ["lp", "W"])), (l, route) => assert.deepStrictEqual(l.server, ["W Leg press", "1 Plank", "2a Back squat + 2b Lunge"], route));
});

// ---------- the v328 review (F1 to F7): what the release before kept right, with no gap now ----------
test("F1: two picks before one save (Lunge into Back squat's card, which closes up; then Plank into Leg press's card, which closes nothing) crossing her set on Back squat, or her Start on Leg press: both his supersets stand", async () => {
  each(await crossed(FOUR(), other.set("bs"), macPick(["lu", 1], ["pk", 2])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat 1/3 + 1b Lunge", "2a Leg press + 2b Plank"], route));
  each(await crossed(FOUR(), other.start("lp"), macPick(["lu", 1], ["pk", 2])), (l, route) => assert.deepStrictEqual(l.server, ["1a Leg press + 1b Plank", "2a Back squat + 2b Lunge"], route));
  each(await crossed(FOUR(), other.start("pk"), macPick(["lu", 1], ["pk", 2])), (l, route) => { assert.deepStrictEqual(together(l.server), ["Back squat + Lunge", "Leg press + Plank"], route); assert.ok(tightCards(l.server), route + ": a gap " + l.server); });
});
test("F2: his join crossing the iPad's warm-up or word on an exercise his close-up renumbered: the warm-up and the word stand, nothing joins Leg press", async () => {
  each(await crossed(FOUR(), other.pick("pk", "W"), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["W Plank", "1a Back squat + 1b Lunge", "2 Leg press"], route));
  each(await crossed(FOUR(), (d) => { d.rows.find((x) => x.id === "pk").label = "Finisher"; }, macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Lunge", "2 Leg press", "Finisher Plank"], route));
  each(await crossed(FOUR(), other.pick("lp", "W"), macPick(["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["W Leg press", "1a Back squat + 1b Lunge", "2 Plank"], route));
  each(await crossed(FOUR(), other.pick("pk", "W"), macPick(["bs", "W"])), (l, route) => assert.deepStrictEqual(together(l.server), ["Back squat + Plank", "Leg press", "Lunge"], route));
});
test("F3: the marks a save carried go when it lands, even with another edit made while it was out; so they never undo the iPad's later move of that exercise", async () => {
  for (const [move, want] of [[other.pick("lu", 2, true), ["1 Back squat", "2a Leg press + 2b Lunge", "3 Plank"]], [other.pick("lu", 5, true), ["1 Back squat", "2 Leg press", "3 Plank", "4 Lunge"]]]) {   // the iPad (this release): Lunge into Leg press's card, or to the end
    const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs(FOUR()), { client_id: C });
    try {
      await sync(); page(); await settle();
      macPick(["lu", 1])(); hold(); sb.delayMs = 300; fns.flushOne("trainings", W); await tick(5);   // his save goes out
      maps.trainings.get(W).rows.find((x) => x.id === "bs").reps = "6"; fns.scheduleSave("trainings", W); hold();   // reps typed while it is out
      await landed(); sb.delayMs = 0; sb.setFail({ times: 1e6, message: "Failed to fetch" }); await settle();   // his first save landed; then no signal for the second
      const seen = cards(sb.tables.ft_trainings.get(W).data.rows); assert.deepStrictEqual(seen, ["1a Back squat + 1b Lunge", "2 Leg press", "3 Plank"], "(the setup) his first save landed");
      assert.deepStrictEqual([...(maps.trainerState.get(W) || [])].filter((f) => f.startsWith("hand:")), [], "the marks the landed save carried went with it, the reps typed meanwhile still waiting (they outlived it, and read the numbers as before it)");
      onServer(sb, move); assert.deepStrictEqual(cards(sb.tables.ft_trainings.get(W).data.rows), want, "(the setup) the iPad's move"); sb.setFail(null); app.set({ offline: false }); fns.flushOne("trainings", W); await settle(); page(); await settle();
      assert.deepStrictEqual(cards(sb.tables.ft_trainings.get(W).data.rows), want, "the iPad's move was undone");
    } finally { done(); sb.delayMs = 0; }
  }
});
test("F4: his join then his Delete of Back squat, crossing the iPad's warm-up and her Start on Plank: her Start stands", async () => {
  each(await crossed(FOUR(), other.all(other.pick("lp", "W"), other.start("pk")), seq(macPick(["lu", 1]), macDel("bs"))), (l, route) => assert.deepStrictEqual(l.server, ["W Leg press", "1 Plank", "2 Lunge"], route));
});
test("F5: a save that meets a second change while its merge is out (her second Start, or the iPad's warm-up): her order and the warm-up stand, his cards stand, nothing joins a card nobody put it in", async () => {
  const twice = (later) => async () => { const sb = app.get().sb, orig = sb.from; let armed = true; sb.from = (tb) => { const b = orig(tb); if (tb !== "ft_trainings") return b; let read = true; for (const op of ["update", "upsert", "insert", "delete"]) { const f = b[op]; b[op] = (...a) => { read = false; return f(...a); }; } const th = b.then; b.then = (res, rej) => th.call(b, (out) => { if (armed && read && out && out.data && !Array.isArray(out.data)) { armed = false; onServer(sb, later); } return res(out); }, rej); return b; }; };
  for (const [name, first, later, mine, want] of [
    ["Back squat to the end, her Starts on Plank then Leg press", other.start("pk"), other.start("lp"), macPick(["bs", 5]), ["1 Leg press", "2 Plank", "3 Lunge", "4 Back squat"]],
    ["Lunge into Back squat's card, her Starts on Plank then Leg press", other.start("pk"), other.start("lp"), macPick(["lu", 1]), ["1 Leg press", "2 Plank", "3a Back squat + 3b Lunge"]],
    ["Lunge into Back squat's card, her Start on Plank then the iPad's warm-up", other.start("pk"), other.pick("lp", "W"), macPick(["lu", 1]), ["W Leg press", "1 Plank", "2a Back squat + 2b Lunge"]],
  ]) {
    const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs(FOUR()), { client_id: C });
    try {
      await sync(); page(); await settle(); onServer(sb, first);
      await twice(later)(); await mine(); await settle(); page(); await settle();
      const server = cards(sb.tables.ft_trainings.get(W).data.rows); await sync();
      assert.deepStrictEqual([server, cards(maps.trainings.get(W).rows)], [want, want], name);
    } finally { done(); }
  }
});
test("F6: an exercise joined into a card new on the Mac (Step-up, just added) crossing her set or her Start: no superset nobody made, no gap", async () => {
  for (const theirs of [other.set("bs"), other.start("pk")]) each(await crossed(FOUR(), theirs, seq(macAdd("su", "Step-up"), macPick(["lu", 5]))), (l, route) => {
    for (const c of together(l.server)) assert.ok(!c.includes(" + ") || c === "Lunge + Step-up", route + ": a superset nobody made: " + l.server.join(", "));
    assert.ok(tightCards(l.server), route + ": a gap " + l.server);
  });
});
test("F7: two picks that each close up, making a card of his own at the end, crossing her set: his card and his order stand", async () => {
  each(await crossed(FOUR(), other.set("bs"), macPick(["lu", 5], ["pk", 4])), (l, route) => assert.deepStrictEqual(l.server, ["1 Back squat 1/3", "2 Leg press", "3a Lunge + 3b Plank"], route));
  each(await crossed(FOUR(), other.set("bs"), macPick(["lu", 5], ["lp", 4])), (l, route) => assert.deepStrictEqual(l.server, ["1 Back squat 1/3", "2 Plank", "3a Lunge + 3b Leg press"], route));
  each(await crossed([...FOUR(), ex("cr", "5", "Calf raise")], other.set("cr"), macPick(["lu", 6], ["bs", 5])), (l, route) => assert.deepStrictEqual(l.server, ["1 Leg press", "2 Plank", "3 Calf raise 1/3", "4a Lunge + 4b Back squat"], route));
});
// ---------- the second review (G1): his copy read as cards he made wherever they stood, so the other side's change was lost ----------
test("G1: a superset he made then reordered (Leg press into Lunge's card, then Lunge's own 2 picked to put it last), crossing her Start on Plank, the iPad's warm-up or the iPad's join: each stands", async () => {
  const mine = macPick(["lp", 2], ["lu", 2]);
  each(await crossed(FOUR(), other.start("pk"), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2 Back squat", "3a Leg press + 3b Lunge"], route));
  each(await crossed(FOUR(), other.pick("pk", "W"), mine), (l, route) => assert.deepStrictEqual(l.server, ["W Plank", "1 Back squat", "2a Leg press + 2b Lunge"], route));
  each(await crossed(FOUR(), other.pick("pk", 1), mine), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Plank", "2a Leg press + 2b Lunge"], route));
  each(await crossed([ex("bs", "W", "Back squat"), ex("lu", "1", "Lunge"), ex("lp", "2", "Leg press"), ex("pk", "3", "Plank")], other.start("pk"), macPick(["bs", 1], ["lu", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2a Back squat + 2b Lunge", "3 Leg press"], route + " (a warm-up read)"));
});
test("G1: a superset read, split (Leg press to the end), then Lunge's own number picked again, crossing her Start on Calf raise or the iPad's warm-up: each stands", async () => {
  const rows = () => [ex("bs", "1", "Back squat"), ex("lu", "2a", "Lunge"), ex("lp", "2b", "Leg press"), ex("pk", "3", "Plank"), ex("cr", "4", "Calf raise")], mine = macPick(["lp", 5], ["lu", 2]);
  each(await crossed(rows(), other.start("cr"), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Calf raise", "2 Back squat", "3 Lunge", "4 Plank", "5 Leg press"], route));
  each(await crossed(rows(), other.pick("pk", "W"), mine), (l, route) => assert.deepStrictEqual(l.server, ["W Plank", "1 Back squat", "2 Lunge", "3 Calf raise", "4 Leg press"], route));
});
test("G1: 0 typed for Plank (the way to put an exercise first), crossing her Start on Leg press, the iPad's warm-up or the iPad's join: each stands, Plank first among the numbers", async () => {
  const mine = macPick(["pk", 0]);
  each(await crossed(FOUR(), other.start("lp"), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2 Leg press", "3 Back squat", "4 Lunge"], route));
  each(await crossed(FOUR(), other.pick("lu", "W"), mine), (l, route) => assert.deepStrictEqual(l.server, ["W Lunge", "1 Plank", "2 Back squat", "3 Leg press"], route));
  each(await crossed(FOUR(), other.pick("lp", 1), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2a Back squat + 2b Leg press", "3 Lunge"], route));
});
// ---------- the third review (H1): a card he made at the end put back on a number read ----------
test("H1: Leg press moved to the end, then Plank into its card, crossing the iPad's Delete or warm-up of Leg press and her Start on Plank: never Plank with Lunge, nobody made that (as the release before, with the numbers closed up)", async () => {
  const mine = macPick(["lp", 5], ["pk", 4]);
  each(await crossed(FOUR(), other.all(other.del("lp"), other.start("pk")), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Back squat", "2 Lunge", "3 Plank"], route));
  each(await crossed(FOUR(), other.all(other.pick("lp", "W"), other.start("pk")), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Back squat", "2 Lunge", "3a Leg press + 3b Plank"], route));
  each(await crossed(FOUR(), other.start("lp"), mine), (l, route) => { assert.deepStrictEqual(together(l.server), ["Back squat", "Leg press + Plank", "Lunge"], route); assert.ok(tightCards(l.server), route + ": a gap " + l.server); });
});
// ---------- the fourth review (I1, I2): guessed, a card he made at the end went past the end ----------
test("I1: Lunge into Plank's card, then Plank's own number (Plank last), crossing her Start on Plank (with and without a set) or the iPad's join of Plank into Back squat's card; and Step-up added into Plank's card the same way: as the release before, with the numbers closed up", async () => {
  const mine = macPick(["lu", 4], ["pk", 3]);
  each(await crossed(FOUR(), other.start("pk"), mine), (l, route) => assert.deepStrictEqual(l.server, ["1a Lunge + 1b Plank", "2 Back squat", "3 Leg press"], route));
  each(await crossed(FOUR(), other.all(other.start("pk"), other.set("pk")), mine), (l, route) => assert.deepStrictEqual(l.server, ["1a Lunge + 1b Plank 1/3", "2 Back squat", "3 Leg press"], route));
  each(await crossed(FOUR(), other.pick("pk", 1), mine), (l, route) => { assert.deepStrictEqual(together(l.server), ["Back squat + Lunge + Plank", "Leg press"], route); assert.ok(tightCards(l.server), route + ": a gap " + l.server); });
  for (const theirs of [other.start("pk"), other.pick("pk", "W")]) each(await crossed(FOUR(), theirs, seq(macAdd("su", "Step-up"), macPick(["su", 4], ["pk", 4]))), (l, route) => {
    assert.ok(together(l.server).includes("Plank + Step-up"), route + ": his new superset split: " + l.server.join(", "));
    assert.ok(tightCards(l.server), route + ": a gap " + l.server);
  });
});
test("I2: a mark that outlived its save (Lunge moved to the end), then Step-up added into Lunge's card with no signal, crossing the iPad's move of Lunge into Back squat's card or her Start on Lunge: Lunge and Step-up stay together, and the other side's change stands", async () => {
  for (const [theirs, check] of [
    [other.pick("lu", 1, true), (c) => assert.deepStrictEqual(together(c), ["Back squat + Lunge + Step-up", "Leg press", "Plank"])],
    [other.start("lu"), (c) => { assert.deepStrictEqual(together(c), ["Back squat", "Leg press", "Lunge + Step-up", "Plank"]); assert.ok(/^1a Lunge \+ 1b Step-up$/.test(c[0]), "her Start: Lunge's card first, " + c.join(", ")); }],
  ]) {
    const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs(FOUR()), { client_id: C });
    try {
      await sync(); page(); await settle();
      macPick(["lu", 5])(); hold(); sb.delayMs = 300; fns.flushOne("trainings", W); await tick(5);
      maps.trainings.get(W).rows.find((x) => x.id === "bs").reps = "6"; fns.scheduleSave("trainings", W); hold();
      await landed(); sb.delayMs = 0; sb.setFail({ times: 1e6, message: "Failed to fetch" }); await settle();
      assert.deepStrictEqual(cards(sb.tables.ft_trainings.get(W).data.rows), ["1 Back squat", "2 Leg press", "3 Plank", "4 Lunge"], "(the setup) his first save landed");
      await seq(macAdd("su", "Step-up"), macPick(["su", 4]))(); await settle();
      onServer(sb, theirs); sb.setFail(null); app.set({ offline: false }); fns.flushOne("trainings", W); await settle(); page(); await settle();
      const server = cards(sb.tables.ft_trainings.get(W).data.rows); check(server); assert.ok(tightCards(server), "a gap " + server); await sync(); assert.deepStrictEqual(cards(maps.trainings.get(W).rows), server);
    } finally { done(); sb.delayMs = 0; }
  }
});
// ---------- the fifth review (J1, J2): a mark read as no change, and a pick made while a save was out ----------
test("J1: Lunge into Back squat's card, then Leg press to the end (back on its number read, 3), crossing her Start on Plank (with and without a set), the iPad's warm-up or join of Plank: each stands; and with five exercises, Plank to the end crossing her Start on Leg press", async () => {
  const mine = macPick(["lu", 1], ["lp", 4]);
  each(await crossed(FOUR(), other.start("pk"), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2a Back squat + 2b Lunge", "3 Leg press"], route));
  each(await crossed(FOUR(), other.all(other.start("pk"), other.set("pk")), mine), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank 1/3", "2a Back squat + 2b Lunge", "3 Leg press"], route));
  each(await crossed(FOUR(), other.pick("pk", "W"), mine), (l, route) => assert.deepStrictEqual(l.server, ["W Plank", "1a Back squat + 1b Lunge", "2 Leg press"], route));
  each(await crossed(FOUR(), other.pick("pk", 1), mine), (l, route) => { assert.deepStrictEqual(together(l.server), ["Back squat + Lunge + Plank", "Leg press"], route); assert.ok(tightCards(l.server), route + ": a gap " + l.server); });
  each(await crossed([...FOUR(), ex("cr", "5", "Calf raise")], other.start("lp"), macPick(["lu", 1], ["pk", 5])), (l, route) => assert.deepStrictEqual(l.server, ["1 Leg press", "2a Back squat + 2b Lunge", "3 Calf raise", "4 Plank"], route));
});
test("J2: a pick made while his save is out is no part of that save's merge: it keeps her Start or the iPad's warm-up, and the next save brings the pick", async () => {
  const during = async (first, theirs, second, later) => {
    const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs(FOUR()), { client_id: C });
    try {
      await sync(); page(); await settle();
      macPick(first)(); hold(); onServer(sb, theirs); sb.delayMs = 300; fns.flushOne("trainings", W); await tick(5);   // his save goes out and meets the other side's change
      macPick(second)(); hold(); await landed(); sb.delayMs = 0;                                             // a pick while it is out; it lands
      const a = cards(sb.tables.ft_trainings.get(W).data.rows); if (later) onServer(sb, later);
      fns.flushOne("trainings", W); await settle(); page(); await settle(); const final = cards(sb.tables.ft_trainings.get(W).data.rows); await sync();
      return { a, final, mac: cards(maps.trainings.get(W).rows) };
    } finally { done(); sb.delayMs = 0; }
  };
  let o = await during(["lu", 1], other.start("lp"), ["pk", 1], other.pick("lp", "W"));
  assert.deepStrictEqual(o.a, ["1 Leg press", "2a Back squat + 2b Lunge", "3 Plank"], "the first save kept her Start");
  assert.deepStrictEqual([o.final, o.mac], [["W Leg press", "1a Back squat + 1b Lunge + 1c Plank"], ["W Leg press", "1a Back squat + 1b Lunge + 1c Plank"]], "the iPad's warm-up and his join");
  o = await during(["lu", 1], other.pick("pk", "W"), ["lp", 4], other.start("lp"));
  assert.deepStrictEqual(o.a, ["W Plank", "1a Back squat + 1b Lunge", "2 Leg press"], "the first save kept the iPad's warm-up");
  assert.ok(o.final[0] === "W Plank" && together(o.final).includes("Back squat + Lunge") && tightCards(o.final), "the warm-up and his superset: " + o.final.join(", ")); assert.deepStrictEqual(o.mac, o.final);
  o = await during(["lu", 1], other.start("pk"), ["pk", 2], other.set("bs"));
  assert.deepStrictEqual(o.a, ["1 Plank", "2a Back squat + 2b Lunge", "3 Leg press"], "the first save kept her Start");
  assert.deepStrictEqual(together(o.final), ["Back squat + Lunge", "Leg press + Plank"], "his two supersets: " + o.final.join(", ")); assert.ok(tightCards(o.final)); assert.deepStrictEqual(o.mac, o.final);
});
test("K1: two picks made while his save is out build a card at the end (Lunge to the end, Plank into its card); once it lands, her Start on Leg press or the iPad's warm-up before his next save stands", async () => {
  for (const [later, want] of [[other.start("lp"), ["1 Leg press", "2 Back squat", "3 Calf raise", "4a Lunge + 4b Plank"]], [other.pick("lp", "W"), ["W Leg press", "1 Back squat", "2 Calf raise", "3a Lunge + 3b Plank"]]]) {
    const sb = makeSupabase(); coach(sb); sb.seed("ft_clients", C, AVA()); sb.seed("ft_trainings", W, legs([...FOUR(), ex("cr", "5", "Calf raise")]), { client_id: C });
    try {
      await sync(); page(); await settle();
      macPick(["cr", 5])(); hold(); sb.delayMs = 300; fns.flushOne("trainings", W); await tick(5);   // Calf raise's own number; his save goes out
      macPick(["lu", 6], ["pk", 5])(); hold(); await landed(); sb.delayMs = 0;             // while it is out: Lunge to the end, Plank into its card; it lands
      onServer(sb, later); fns.flushOne("trainings", W); await settle(); page(); await settle();
      const server = cards(sb.tables.ft_trainings.get(W).data.rows); await sync();
      assert.deepStrictEqual([server, cards(maps.trainings.get(W).rows)], [want, want]);
    } finally { done(); sb.delayMs = 0; }
  }
});
test("L1: the first card's own number tapped again (the picker closed on its highlighted number) is no move: her Start on Plank (with and without a set) and the iPad's join of Plank into Back squat's card stand; and with Lunge then moved to the end, her Start on Leg press", async () => {
  each(await crossed(FOUR(), other.start("pk"), macPick(["bs", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank", "2 Back squat", "3 Lunge", "4 Leg press"], route));
  each(await crossed(FOUR(), other.all(other.start("pk"), other.set("pk")), macPick(["bs", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1 Plank 1/3", "2 Back squat", "3 Lunge", "4 Leg press"], route));
  each(await crossed(FOUR(), other.pick("pk", 1), macPick(["bs", 1])), (l, route) => assert.deepStrictEqual(l.server, ["1a Back squat + 1b Plank", "2 Lunge", "3 Leg press"], route));
  each(await crossed(FOUR(), other.start("lp"), macPick(["bs", 1], ["lu", 5])), (l, route) => assert.deepStrictEqual(l.server, ["1 Leg press", "2 Back squat", "3 Plank", "4 Lunge"], route));
});
test("M1: the last card picked onto the picker's last number (it is already last) is numbered past itself, as the release before did: her Start on Plank never puts Calf raise into a card nobody made; and with four, Plank to the end after Leg press joined Lunge, crossing her Start on Leg press", async () => {
  const five = () => [...FOUR(), ex("cr", "5", "Calf raise")];
  each(await crossed(five(), other.start("pk"), macPick(["pk", 3], ["cr", 5])), (l, route) => { assert.deepStrictEqual(together(l.server), ["Back squat", "Calf raise", "Leg press + Plank", "Lunge"], route); assert.ok(tightCards(l.server), route + ": a gap " + l.server); });
  each(await crossed(five(), other.all(other.start("pk"), other.set("pk")), macPick(["pk", 3], ["cr", 5])), (l, route) => { assert.deepStrictEqual(together(l.server), ["Back squat", "Calf raise", "Leg press + Plank", "Lunge"], route); assert.ok(tightCards(l.server)); });
  each(await crossed(FOUR(), other.start("lp"), macPick(["lp", 2], ["pk", 4])), (l, route) => { assert.deepStrictEqual(together(l.server), ["Back squat", "Leg press + Lunge", "Plank"], route); assert.ok(tightCards(l.server)); });
});
