// v360, the package builder (the owner's ask of 6 Dec 2026: "you are building a tool in my app where I will be able to build my own package"; his picks after the
// pictures in .claude/mockups/packages/: the Fitness way, Sessions or Time first, then the name and the name clients see, how many sessions or how long, In person
// or Virtual and whether that starts on, renew or pause when it's done, and the price, his alone; then change and delete). The rules here, in the tests' stand-in
// page; the sheet itself (its two steps, its cards, its rows, Save, Delete) on the real page in headless Chrome (package-builder-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { el, byId } from "./env.js";
import { fmtDate, daysLater, laToday } from "../app/util.js";
import { nextPlan, planPeriod, planOver, sessionsHeld, validateBackup, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const here = path.dirname(fileURLToPath(import.meta.url));
const day = (n) => daysLater([fns.today(), laToday()].sort()[1], n);   // (v360's round 3, R3-2) from the day the card counts from (the later of this device's and Los Angeles's), at noon: no clock change or far zone moves it
const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
const tick = (ms) => new Promise((r) => setTimeout(r, ms));
const pks = () => (maps.clients.get(TEMPLATES_ID).packages || []);
const strip = (p) => { const { id, ...rest } = p; return rest; };

function fresh(packages = [], more = {}) {                          // the coach on Settings > Packages, with these packages
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  fns.closePk(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(packages)) });
  for (const [id, c] of Object.entries(more)) maps.clients.set(id, { id, name: "Jane Smith", unit: "lb", createdAt: "2026-01-01T10:00:00.000Z", notes: { log: [] }, ...c });
  fns.showPackages();
}
function form(values, flags) {                                       // what he types and picks on the sheet's second step
  for (const [id, v] of Object.entries(values || {})) $(id).value = v;
  for (const [id, on] of Object.entries(flags || {})) fns.pkSw(id, on);
  fns.pkWords();
}

test("the Packages page: each package says what it is in a grey line (packages made before v360 read as before: Sessions renew, a 4-week plan pauses)", () => {
  assert.strictEqual(fns.pkSummary({ name: "In-home 10", kind: "sessions", size: 10, inPerson: true, price: 1500 }), "10 sessions · In Person · Renews · $1,500");
  assert.strictEqual(fns.pkSummary({ name: "4-Week Program", kind: "monthly", size: null, inPerson: false, whenDone: "pause", length: 4, unit: "weeks", price: 350 }), "4 weeks · On Their Own · Pauses · $350");
  assert.strictEqual(fns.pkSummary({ name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, length: 1, unit: "months", whenDone: "renew", price: 1200 }), "1 month · 8 sessions · In Person · Renews · $1,200");
  assert.strictEqual(fns.pkSummary({ name: "Virtual 10", kind: "sessions", size: 10, inPerson: true, sessionType: "virtual", whenDone: "pause" }), "10 sessions · Virtual · Pauses");
  assert.strictEqual(fns.pkSummary({ name: "Solo 10", kind: "sessions", size: 10, inPerson: false }), "10 sessions · In Person Off by Default · Renews");
  assert.strictEqual(fns.pkSummary({ name: "4-week plan", kind: "monthly", size: null }), "4 weeks · On Their Own · Pauses", "made before v360: 4 weeks, and it pauses on its day");
});

test("New Package asks the kind first; its details come next; the purple check saves every setting", () => {
  fresh();
  fns.openPk(null, tap);
  assert.deepStrictEqual([fns.pkState(), $("pkSheet").hidden, $("pkStep1").hidden, $("pkStep2").hidden, $("pkOk").hidden, $("pkTitle").textContent], [{ id: null, step: 1, kind: "sessions", holds: false }, false, false, true, true, "New Package"]);
  fns.pkStep("sessions", tap);
  assert.deepStrictEqual([fns.pkState().step, $("pkStep1").hidden, $("pkStep2").hidden, $("pkOk").hidden, $("pkBig").textContent, $("pkX").classList.contains("back")], [2, true, false, false, "Sessions", true], "Sessions: its page, Back on the left, the check on the right");
  assert.deepStrictEqual([$("pkDone").value, fns.pkSw("pkDef")], ["renew", true], "a new Sessions package starts as before: it renews by itself, In person on");
  form({ pkName: "In-home 10", pkClient: "10 Sessions", pkSize: "10", pkPrice: "1500", pkType: "virtual", pkDone: "pause" });
  assert.strictEqual(fns.pkState().holds, true, "something typed: a pull down springs back");
  assert.strictEqual($("pkFootPrice").textContent, "$150 a session. Only you see the price.");
  assert.strictEqual($("pkDefLabel").textContent, "Virtual by Default");
  fns.pkSave(tap);
  assert.deepStrictEqual([$("pkSheet").hidden, fns.pkState(), pks().length], [true, null, 1]);
  assert.ok(pks()[0].id);
  assert.deepStrictEqual(strip(pks()[0]), { name: "In-home 10", kind: "sessions", size: 10, inPerson: true, whenDone: "pause", clientName: "10 Sessions", price: 1500, sessionType: "virtual" });
  assert.ok(maps.planTouched.has(TEMPLATES_ID) && maps.dirty.has("clients/" + TEMPLATES_ID), "saved like every package change: the Templates record goes to the server");
});

test("Time: its length in days, weeks or months; with no sessions inside it is all on their own; with sessions, In person or Virtual and carry over", () => {
  fresh();
  fns.openPk(null, tap); fns.pkStep("monthly", tap);
  assert.deepStrictEqual([$("pkBig").textContent, $("pkDone").value, fns.pkSw("pkInc"), $("pkLen").value, $("pkUnit").value], ["Time", "pause", false, "4", "weeks"], "a new Time package: 4 weeks, no sessions, it pauses on its day unless he picks Renew (as before)");
  form({ pkName: "4-Week Program", pkPrice: "350" });
  assert.strictEqual($("pkFootSize").textContent, "No sessions inside: every workout starts on their own, in the app.");
  fns.pkSave(tap);
  assert.deepStrictEqual(strip(pks()[0]), { name: "4-Week Program", kind: "monthly", size: null, inPerson: false, price: 350 }, "4 weeks and Pause, as every Time package before v360: nothing more written");
  fns.openPk(null, tap); fns.pkStep("monthly", tap);
  form({ pkName: "Concierge Month", pkLen: "1", pkUnit: "months", pkSize: "8", pkDone: "renew", pkPrice: "1200" }, { pkInc: true, pkDef: true, pkCarry: true });   /* (v362: Carry over unused sessions is a switch) */
  assert.strictEqual($("pkFootPrice").textContent, "$1,200 every month · $150 a session. Only you see the price.");
  fns.pkSave(tap);
  assert.deepStrictEqual(strip(pks()[1]), { name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew", price: 1200, length: 1, unit: "months", carry: true });
  fns.openPk(null, tap); fns.pkStep("monthly", tap); form({ pkName: "", pkLen: "10", pkUnit: "days" }); fns.pkSave(tap);
  assert.strictEqual(pks()[2].name, "10-day plan", "no name typed: it is named by its length, as \"4-week plan\" was");
});

test("a box still to fill keeps the sheet open (nothing saved); one name per package, as before", () => {
  fresh([{ id: "a", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }]);
  fns.openPk(null, tap); fns.pkStep("sessions", tap); form({ pkName: "Ten", pkSize: "" }); fns.pkSave(tap);
  assert.deepStrictEqual([pks().length, $("pkSheet").hidden, fns.pkState().step], [1, false, 2], "no number of sessions");
  form({ pkName: "in-home 10", pkSize: "10" }); fns.pkSave(tap);
  assert.deepStrictEqual([pks().length, $("pkSheet").hidden], [1, false], "a name another package has");
  fns.openPk(null, tap); fns.closePk(); fns.openPk(null, tap); fns.pkStep("monthly", tap); form({ pkName: "Month", pkLen: "0" }); fns.pkSave(tap);
  assert.deepStrictEqual([pks().length, $("pkSheet").hidden], [1, false], "a Time package with no length");
});

test("changing a package changes every client on it (her copy, never the price); Renew drops her end day, Pause again ends with the stretch she is in", () => {
  fresh([{ id: "m", name: "Month", kind: "monthly", size: null, inPerson: false, whenDone: "pause", length: 4, unit: "weeks", price: 300 }],
    { c1: { plan: { id: "m", name: "Month", kind: "monthly", size: null, startedOn: day(-10), adjust: 0, until: day(18), length: 4, unit: "weeks", whenDone: "pause" } } });
  fns.openPk("m", tap);
  assert.deepStrictEqual([fns.pkState().step, $("pkX").classList.contains("back"), $("pkBig").textContent, $("pkLen").value, $("pkPrice").value], [2, false, "Month", "4", "300"], "a package opens on its page, the close cross on the left");
  form({ pkClient: "Monthly Coaching", pkDone: "renew" }); fns.pkSave(tap);
  let pl = maps.clients.get("c1").plan;
  assert.deepStrictEqual([pl.clientName, pl.whenDone, pl.until, pl.price, pl.startedOn], ["Monthly Coaching", "renew", undefined, undefined, day(-10)]);
  assert.ok(maps.planTouched.has("c1") && maps.dirty.has("clients/c1"));
  fns.openPk("m", tap); form({ pkDone: "pause" }); fns.pkSave(tap);
  pl = maps.clients.get("c1").plan;
  assert.deepStrictEqual([pl.whenDone, pl.until], [undefined, day(17)], "Pause, as before v360; started 10 days ago: the 4 weeks she is in end 18 days from now, so its last day is the 17th from now");
});

test("a Sessions package switched to Pause counts the packages already started, so nobody is put on hold for one already paid", () => {
  fresh([{ id: "s", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }],
    { c1: { plan: { id: "s", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 24 } } });
  fns.openPk("s", tap); form({ pkDone: "pause" }); fns.pkSave(tap);
  const pl = maps.clients.get("c1").plan;
  assert.deepStrictEqual([pl.whenDone, pl.packs, sessionsHeld(pl, [])], ["pause", 3, false], "24 used: she is on package 3");
});

test("Delete Package asks first; Cancel opens the package again; Delete takes it off the list (clients on it keep theirs, as before)", async () => {
  const H = {}; const keep = new Map();
  for (const id of ["askYes", "askNo"]) { keep.set(id, byId.get(id)); const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
  const answer = (id) => { for (const fn of [...(H[id] || [])]) fn({}); };
  try {
    fresh([{ id: "a", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }], { c1: { plan: { id: "a", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 3 } } });
    fns.openPk("a", tap); const no = fns.pkDelete(tap); await tick(400);
    assert.deepStrictEqual([$("askSheet").hidden, $("askTitle").textContent, $("askText").textContent], [false, "Delete “In-home 10”?", "It can’t be brought back. Clients already on it keep their package."]);
    answer("askNo"); await no; await tick(0);
    assert.deepStrictEqual([pks().length, fns.pkState() && fns.pkState().id], [1, "a"], "Cancel: the package opens again");
    const other = fns.askFirst({ title: "Something else?" }); assert.strictEqual(fns.pkState(), null, "and whatever closes all that is up (another question, a sign-out) still closes its card"); await tick(400); answer("askNo"); await other; fns.openPk("a", tap);
    const yes = fns.pkDelete(tap); await tick(400); answer("askYes"); await yes; await tick(0);
    assert.deepStrictEqual([pks().length, maps.deletedPackages.has("a"), maps.clients.get("c1").plan.id], [0, true, "a"]);
  } finally { for (const [id, b] of keep) { if (b) byId.set(id, b); else byId.delete(id); } }
});

test("a client's plan copies her package's settings, never its price; a Time plan lasts its own length; one that renews has no end day", () => {
  const p = nextPlan(null, { id: "x", name: "N", kind: "monthly", size: 8, inPerson: true, clientName: "C", price: 99, sessionType: "virtual", whenDone: "pause", length: 10, unit: "days", carry: true }, [], "2026-12-06");
  assert.deepStrictEqual(p, { id: "x", name: "N", kind: "monthly", size: 8, startedOn: "2026-12-06", adjust: 0, clientName: "C", sessionType: "virtual", whenDone: "pause", length: 10, unit: "days", carry: true, until: "2026-12-15" });   /* (v364: its last day, one length on less a day: 10 days from Dec 6 end on Dec 15) */
  assert.strictEqual(nextPlan(null, { id: "y", name: "M", kind: "monthly", length: 1, unit: "months", whenDone: "renew" }, [], "2026-01-31").until, undefined);
  assert.strictEqual(nextPlan(null, { id: "y", name: "M", kind: "monthly", length: 1, unit: "months" }, [], "2026-01-31").until, "2026-02-27", "a month from Jan 31 renews on Feb 28: its last day is Feb 27 (v364)");
  assert.strictEqual(nextPlan(null, { id: "z", name: "Old", kind: "monthly" }, [], "2026-12-06").until, "2027-01-02", "a package made before v360: 4 weeks, as before (v364: from a Sunday, its last day a Saturday)");
  assert.deepStrictEqual([nextPlan(null, { id: "s", name: "S", kind: "sessions", size: 10, whenDone: "pause" }, [], "2026-12-06").packs, nextPlan(null, { id: "s", name: "S", kind: "sessions", size: 10 }, [], "2026-12-06").packs], [1, undefined]);
});

test("a Time plan's stretch is as long as its package; one that renews rolls on from the day it started", () => {
  const w = { kind: "monthly", startedOn: "2026-11-01", whenDone: "renew", length: 4, unit: "weeks" };
  assert.deepStrictEqual(planPeriod(w, "2026-11-01"), { start: "2026-11-01", end: "2026-11-29", left: 28, total: 28, renew: true, reg: "2026-11-29" });   /* (v364's round 1: reg, where its own length ends) */
  assert.deepStrictEqual(planPeriod(w, "2026-12-06"), { start: "2026-11-29", end: "2026-12-27", left: 21, total: 28, renew: true, reg: "2026-12-27" });
  assert.deepStrictEqual(planPeriod(w, "2027-11-01").start, "2027-10-31", "a year on (52 weeks: 364 days), still on its own rhythm");
  const m = { kind: "monthly", startedOn: "2026-01-31", whenDone: "renew", length: 1, unit: "months" };
  assert.deepStrictEqual(planPeriod(m, "2026-02-28"), { start: "2026-02-28", end: "2026-03-31", left: 31, total: 31, renew: true, reg: "2026-03-31" });
  assert.deepStrictEqual(planPeriod({ kind: "monthly", until: "2026-12-25", length: 4, unit: "weeks" }, "2026-12-06"), { start: "2026-11-27", end: "2026-12-25", left: 19, total: 28, renew: false });
  assert.deepStrictEqual(planPeriod({ kind: "monthly", until: "2026-12-25" }, "2026-12-06").total, 28, "no length of its own: 4 weeks, as before");
  assert.strictEqual(planPeriod({ kind: "sessions", size: 10 }, "2026-12-06"), null);
});

function card(plan, { client = false, list = [] } = {}) {             // her page, its plan card, in his app or hers
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  fns.closePk(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", createdAt: "2026-01-01T10:00:00.000Z", notes: { log: [] }, plan });
  for (const t of list) maps.trainings.set(t.id, t);
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return { name: $("planName").textContent, right: $("planRight").textContent, big: $("planBig").textContent, small: $("planSmall").textContent, renew: !$("planRenew").hidden, change: !$("planMore").hidden, paused: !$("pausedCard").hidden, kicker: $("pausedKicker").hidden ? "" : $("pausedKicker").textContent };
}

test("the card: a Time plan that renews shows its days left and the day it renews; the client reads the name her package has for clients", () => {
  const plan = { id: "m", name: "Concierge Month", clientName: "Monthly Coaching", kind: "monthly", startedOn: day(-7), whenDone: "renew", length: 4, unit: "weeks" };
  const r = card(plan);
  assert.deepStrictEqual([r.name, r.big, r.small, r.paused], ["Concierge Month", "21 days left", "Renews " + fmtDate(day(21)), false]);
  const h = card(plan, { client: true });
  assert.deepStrictEqual([h.name, h.big, h.paused], ["Monthly Coaching", "21 days left", false], "her app: her name for it, and never on hold");
  const p = card({ id: "m2", name: "Ten days", kind: "monthly", startedOn: day(-3), until: day(6), length: 10, unit: "days", whenDone: "pause" });
  assert.deepStrictEqual([p.big, p.small], ["7 days left", "Until " + fmtDate(day(6))], "Pause: the end day; v365 (his rule of 8 Dec 2026): today counted in, 7 with its last day 6 days on");
});

test("a Sessions package that pauses: on hold once every session is used (Renew on his card), the next package starts at 0; her app says Package complete", () => {
  const plan = { id: "s", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 10, whenDone: "pause", packs: 1 };
  const r = card(plan);
  assert.deepStrictEqual([r.big, r.small, r.renew, r.change, r.kicker], ["10 of 10", "Complete · On\u00a0Hold", true, false, "Package Complete"]);
  const h = card(plan, { client: true });
  assert.deepStrictEqual([h.paused, $("pausedText").textContent], [true, "You’ve used all the sessions in your package. Message Michal to start the next one."]);
  const n = card({ ...plan, packs: 2 });
  assert.deepStrictEqual([n.right, n.big, n.small, n.renew, n.change, n.paused, n.kicker], ["Package 2", "0 of 10", "10 sessions left", false, true, false, ""], "renewed: Package 2 starts at 0, and her app opens again");
  assert.strictEqual(card({ ...plan, packs: 2 }, { client: true }).paused, false);
  const auto = card({ ...plan, whenDone: undefined, packs: undefined });
  assert.deepStrictEqual([auto.small, auto.renew, auto.kicker], ["Package Complete", false, ""], "a package that renews by itself: as before, never on hold");
});

test("a backup with the builder's settings is a backup; a wrong kind of value is not", () => {
  const C1 = "11111111-1111-4111-8111-111111111111";
  const base = (extra, plan) => ({ app: "fiala-trainings", clients: { [TEMPLATES_ID]: { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ id: "p", name: "Ten", kind: "sessions", size: 10, inPerson: true, ...extra }] }, [C1]: { id: C1, name: "Jane", plan: { id: "p", name: "Ten", kind: "sessions", size: 10, ...(plan || {}) } } }, trainings: {} });
  const ok = (d) => { try { validateBackup(d); return true; } catch (_) { return false; } };
  assert.strictEqual(ok(base({ clientName: "10 Sessions", price: 1500, sessionType: "virtual", whenDone: "pause" }, { clientName: "10 Sessions", whenDone: "pause", packs: 2 })), true);
  assert.strictEqual(ok(base({ kind: "monthly", size: null, length: 3, unit: "months", carry: true })), true);
  assert.strictEqual(ok(base({ price: "a lot" })), false);
  assert.strictEqual(ok(base({ carry: "yes" })), false);
  assert.strictEqual(ok(base({}, { packs: "two" })), false);
});

test("the sheet on the real page: its two steps, its cards and rows, Save, change, Delete (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "package-builder-probe.mjs")], { encoding: "utf8", timeout: 90000 }));
  assert.deepStrictEqual(out.step1, { open: true, title: "New Package", cards: ["Sessions", "Time"], ok: false });
  assert.deepStrictEqual(out.sessions, { big: "Sessions", back: true, ok: true, cards: [["Name", "Client Sees"], ["Sessions", "Price"], ["Session Type", "In Person by Default"], ["When It’s Done"]] });
  assert.deepStrictEqual(out.time, { cards: [["Name", "Client Sees"], ["Length", "Sessions Included"], ["Price"], ["When It’s Done"]], inc: [["Name", "Client Sees"], ["Length", "Sessions Included", "Sessions", "Session Type", "In Person by Default"], ["Price"], ["When It’s Done"]] });
  assert.deepStrictEqual(out.saved, { closed: true, rows: [["In-home 10", "10 sessions · In Person · Pauses · $1,500"]] });
  assert.deepStrictEqual(out.edit, { open: true, big: "In-home 10", back: false, del: true, size: "10" });
  assert.deepStrictEqual(out.typedKeepsFocus, true, "typing a number keeps the keyboard (the rows are not drawn again under it)");
  assert.deepStrictEqual(out.pull, { registered: true, holdsWhenTyped: true });
  assert.deepStrictEqual(out.r1, { pressFromBox: true, wheelRule: "auto", bodyRule: "none", bigCase: "none", switchGrows: "1", cancelKeeps: "In-home 11", incFocus: true, savedFocus: "In-home 10" }, "check round 1: R1-2, R1-3, R1-9, R1-10, R1-11, R1-14, R1-8");
  assert.deepStrictEqual(out.r2, { ring: true, wraps: [true, true], delFocus: true, renewTwice: { packs: 2, steps: false, view: "client", page: false } }, "check round 2: R2-1, R2-4, R2-2, R2-5");
  assert.deepStrictEqual(out.r4, { inert: false, open: false }, "check round 4, R4-1 (round 5's R5-1: what the page does): once Fiala has left this window, Delete's Cancel opens no sheet over the other-window page");
  assert.deepStrictEqual(out.r6, { before: { row: true, ends: true }, menu: ["Today", "Select Date"], after: { whenDone: "renew", noEnd: true, startsToday: true, row: true, paused: false, menu: false } }, "check round 6, R6-1 (v364: Starts' Today, where + was): on the real page, a person's double press on Starts opens its menu and picks nothing, and on Today starts her again today, renewing with the others; nothing else opens (check round 7, R7-1: the second press paused her)");
  assert.ok(out.r3 && out.r3.carryRight <= 24 && out.r3.wrapped, "check round 3, R3-1: on a 320-point phone at a large Text Size, Session Type's value wraps and stays at the right (v362: Unused sessions, the row it was measured on, is gone): " + JSON.stringify(out.r3));
  assert.deepStrictEqual(out.v362a, { menu: ["Change Count", "Plan & Access"], steps: true, card: "3 of 8", adjust: [2, true] }, "v362, his pick A: Change Count on a Time package with sessions inside: + + Save put its stretch's count right");
  assert.deepStrictEqual(out.v362, { plus: { shown: true, label: "New Package", row: false }, plusOpens: "New Package", selects: 0, size: "10",
    menu: { rows: ["In Person (ticked)", "Virtual"], onTop: true }, escape: { menu: false, sheet: true }, picked: ["virtual", "Virtual", "Virtual by Default"],
    wheel: { open: true, under: true, expanded: "true" }, turned: ["12", "12"], price: "1,200", len: { pill: "4 weeks", cols: 2 } },
    "v362 (his rule of 7 Dec 2026): New Package is the + in the bar; every choice is the app's own pop-up (its menu over the sheet, the choice ticked, Escape closes the menu alone); Sessions and Length are pills opening Health details' wheel under their row; the price with its comma");
  assert.deepStrictEqual(out.v362bar, { over: [true, true, true], rest: ["0", "0", "Concierge Month"], scrolled: ["1", "1"], back: ["0", "0"] }, "v362 (his rule, 7 Dec 2026): Notifications, a package and Time Away wear the workout preview's bar: over the list, nothing at rest, the list under it blurred and veiled once scrolled, and the package's name in it once its big title has gone under");
  assert.deepStrictEqual(out.v362w, { hers: "Virtual \u00b7 Session 5 of 10", inPerson: "In Person \u00b7 Session 5 of 10", progress: "Virtual 1" }, "v362: a Virtual package says so in her app (the agreed picture) and on Progress's Attendance; an In person package reads as before (v366: in the top bar's row, the kind first)");
});

// ---------- v360's check round 1 (checks-v316/v360/findings-r1/R1.txt): each test fails on the build before its fix ----------
test("R1-1: a Time package that renews by the month keeps its own days for years, from any day it started (Feb, the 29th-31st)", () => {
  for (const s0 of ["2026-02-01", "2026-01-31", "2026-03-30", "2028-02-29"]) {
    const m = { kind: "monthly", startedOn: s0, whenDone: "renew", length: 1, unit: "months" };
    for (let d = 0; d < 6 * 365; d += 13) { const day = fns.localIso(new Date(Date.parse(s0 + "T12:00:00") + d * 864e5)), p = planPeriod(m, day); assert.ok(p.start <= day && day < p.end, s0 + " on " + day + ": " + JSON.stringify(p)); }
  }
});
test("R1-5: his other device's change to a package made while its sheet was open here stays; only what he changed in the sheet goes", () => {
  fresh([{ id: "a", name: "In-home 10", kind: "sessions", size: 10, inPerson: true, price: 1500 }]);
  fns.openPk("a", tap);
  maps.clients.get(TEMPLATES_ID).packages = [{ id: "a", name: "In-home 10", kind: "sessions", size: 12, inPerson: true, price: 1500, clientName: "12 Sessions" }];   // a sync: the iPad's edit
  form({ pkPrice: "1600" }); fns.pkSave(tap);
  assert.deepStrictEqual(strip(pks()[0]), { name: "In-home 10", kind: "sessions", size: 12, inPerson: true, price: 1600, clientName: "12 Sessions" });
});
test("R1-6: a price typed with cents is the dollars, never a hundred times more", () => {
  fresh(); fns.openPk(null, tap); fns.pkStep("sessions", tap); form({ pkName: "Ten", pkSize: "10", pkPrice: "1500.50" });
  assert.strictEqual($("pkFootPrice").textContent, "$150 a session. Only you see the price.");
  fns.pkSave(tap); assert.strictEqual(pks()[0].price, 1500);
});
test("R1-7: a 4-week plan made before v360 with In person on starts new workouts on their own, as its grey line says", () => {
  fresh([{ id: "m", name: "4-week plan", kind: "monthly", size: null, inPerson: true }], { c1: { plan: { id: "m", name: "4-week plan", kind: "monthly", startedOn: day(-3), until: day(25) } } });
  app.set({ view: { name: "client", id: "c1" } }); fns.addTraining("c1", null, day(1), true);
  const made = [...maps.trainings.values()].filter((x) => x.clientId === "c1");
  assert.deepStrictEqual([made.length, !!made[0].inPerson], [1, false]);
  assert.strictEqual(fns.pkSummary(pks()[0]), "4 weeks \u00b7 On Their Own \u00b7 Pauses");
});
test("R1-12: the app's own Time names read as titles on the card, as \"4-Week Plan\"", () => {
  for (const [name, title] of [["10-day plan", "10-Day Plan"], ["1-month plan", "1-Month Plan"], ["4-week plan", "4-Week Plan"]]) { card({ id: "m", name, kind: "monthly", startedOn: day(-1), until: day(5) }); assert.strictEqual($("planName").textContent, title, name); }
});
test("R1-13: on hold with a session trained before she paid: his card says the package bought is complete and on hold, never \"1 of 10 \u00b7 9 sessions left\"", () => {
  const r = card({ id: "s", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 11, whenDone: "pause", packs: 1 });
  assert.deepStrictEqual([r.right, r.big, r.small, r.renew], ["", "10 of 10", "Complete \u00b7 On\u00a0Hold", true]);
});

// ---------- v360's check round 2 (checks-v316/v360/findings-r2/R2.txt) ----------
test("R2-3: a 4-week plan with no end day (Active on her card) keeps none when its package is saved with nothing changed", () => {
  fresh([{ id: "m", name: "4-week plan", kind: "monthly", size: null, inPerson: false }], { c1: { plan: { id: "m", name: "4-week plan", kind: "monthly", startedOn: day(-3) } } });
  fns.openPk("m", tap); fns.pkSave(tap);
  assert.strictEqual(maps.clients.get("c1").plan.until, undefined);
});
test("R2-6: the Progress tab's Sessions card reads a package that pauses as its plan card does (renewed: Package 2, 0 of 10; on hold: 10 of 10)", () => {
  const prog = (plan) => { card(plan); app.set({ tab: "profile" }); fns.render(); app.set({ tab: "workouts" }); return String($("pgSessions").innerHTML).replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, "|"); };
  const base = { id: "s", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 10, whenDone: "pause" };
  const a = prog({ ...base, packs: 2 }); assert.ok(a.includes("Package 2") && a.includes("This package: 0 of 10"), a);
  const b = prog({ ...base, adjust: 11, packs: 1 }); assert.ok(!b.includes("Package 2") && b.includes("This package: 10 of 10"), b);
});

test("R5-2 (check round 5): a plan that renewed counts its packages again when its package becomes Pause (a count a two-device merge left on it never holds her for sessions paid)", () => {
  const p = fns.replan({ id: "s", name: "In-home 10", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust: 24, packs: 2 }, { id: "s", name: "In-home 10", kind: "sessions", size: 10, inPerson: true, whenDone: "pause" }, []);
  assert.deepStrictEqual([p.whenDone, p.packs, sessionsHeld(p, [])], ["pause", 3, false]);
});

test("R6-1 (check round 6): a Time package switched to Renew rolls on the clients on it now; one whose plan had already ended stays ended (no access back for free), and Starts on her plan page (v364: Today; + before) starts her again today, renewing with the others", async () => {
  fresh([{ id: "m", name: "4-week plan", kind: "monthly", size: null, inPerson: false }],
    { c1: { plan: { id: "m", name: "4-week plan", kind: "monthly", startedOn: day(-10), until: day(18) } },
      c2: { name: "Omar Sample", plan: { id: "m", name: "4-week plan", kind: "monthly", startedOn: day(-120), until: day(-92) } } });
  fns.openPk("m", tap); form({ pkDone: "renew" }); fns.pkSave(tap);
  const days = [fns.today(), laToday()], c1 = maps.clients.get("c1"), c2 = maps.clients.get("c2");
  assert.deepStrictEqual([c1.plan.whenDone, c1.plan.until, planOver(c1, days)], ["renew", undefined, false], "on it now: she renews");
  assert.deepStrictEqual([c2.plan.whenDone, c2.plan.until, planOver(c2, days), maps.dirty.has("clients/c2")], [undefined, day(-92), true, true], "ended 92 days ago: still ended (her copy of the package saved, as for every client on it)");
  await fns.startsTo("c2", "m", fns.today());   /* (v364: Starts, Today; ended, so nothing is asked) */
  assert.deepStrictEqual([c2.plan.whenDone, c2.plan.until, c2.plan.startedOn, planOver(c2, days)], ["renew", undefined, laToday(), false], "Starts Today starts her again today, renewing with the others (v365: Los Angeles's today)");
  fns.openPk("m", tap); form({ pkDone: "pause" }); fns.pkSave(tap);
  assert.strictEqual(c1.plan.until, day(17), "Pause again: the stretch she is in ends");
  fns.endsTo("c1", "m", day(-10), day(45));   /* (v364: Ends, a date a stretch on: + is gone) */
  assert.deepStrictEqual([c1.plan.whenDone, c1.plan.until], [undefined, day(45)], "on a package that pauses, Ends a stretch on gives one more stretch");
});
