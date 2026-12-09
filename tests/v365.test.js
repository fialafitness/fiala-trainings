// v365 (his rule of 8 Dec 2026, after Starts-later.jpg and Starts-later-rule.jpg: "the profile should stay paused until friday then ... and countdown starts on
// the day of the start of that package so today is tuesday .. clients package starts on friday so until friday her profile is inactive for her"; "Build it"):
// a Time package set to start on a later day keeps her app closed until that day (Access stays as he set it: the start does it), the server too
// (client_my_data); his views say when it starts; from its first day it counts today in, 40 on a 40-day package, down to Ends today. Every test here fails
// on v364. Made-up people only.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { laToday, fmtDate, fmtDay, fmtDayLong } from "../app/util.js";
import * as model from "../app/model.js";
const { TEMPLATES_ID, planOver, startPlan } = model, planStarted = (p, d) => model.planStarted(p, d);   /* (v364 has none: the first test fails there, the rest still run) */
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];   // the app's own day: the later of this computer's and Los Angeles's
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const LO = Math.round((Date.parse(laToday() + "T12:00:00") - Date.parse(BASE + "T12:00:00")) / 864e5);   // (v365) a start made today is Los Angeles's day: east of it before its midnight, the app's day (BASE) less one; else 0
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null };
const R40 = { id: "r40", name: "40 days (renews)", kind: "monthly", length: 40, unit: "days", size: null, whenDone: "renew" };
const P4W = { id: "p4w", name: "4-Week Program", kind: "monthly", length: 4, unit: "weeks", size: null };
function page(plan, { client = false, extra = {} } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...P40 }, { ...R40 }, { ...P4W }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)), ...extra });
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;
const list = () => fns.packWords(maps.clients.get("c1"));

test("the model: a Time package set to start on a later day has not started (Sessions packages, a plan with no day of its own and a day not written as one have)", () => {
  const p = startPlan({ ...P40 }, "2026-12-11");
  assert.deepStrictEqual([planStarted(p, "2026-12-10"), planStarted(p, "2026-12-11"), planStarted(p, "2026-12-12")], [false, true, true]);
  assert.deepStrictEqual([planStarted({ id: "s", kind: "sessions", size: 10, startedOn: "2026-12-11" }, "2026-12-08"), planStarted({ id: "m", kind: "monthly", until: "2026-12-20" }, "2026-12-08"), planStarted({ ...p, startedOn: "2026-12" }, "2026-12-08"), planStarted(null, "2026-12-08")], [true, true, true, true]);
  const c = { id: "c1", plan: p };
  assert.deepStrictEqual([planOver(c, ["2026-12-08", "2026-12-08"]), planOver(c, ["2027-01-19", "2027-01-19"]), planOver(c, ["2027-01-20", "2027-01-20"])], [false, false, true], "planOver reads its last day only, as before; the app reads her start on Los Angeles's day (notYet, as the server: the tests below)");
});

test("his views before it starts: the Clients list says when it starts (tomorrow, the weekday within a week, else the date), her card says when and how long (the line empty: the real page, below); no Change Count", () => {
  const t0 = fns.today(), wd = (iso) => new Date(iso + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" }), gap = (iso) => Math.round((Date.parse(iso + "T12:00:00") - Date.parse(t0 + "T12:00:00")) / 864e5);
  const words = (iso) => "Starts " + (gap(iso) === 1 ? "tomorrow" : gap(iso) < 7 ? wd(iso) : fmtDate(iso));
  page(startPlan({ ...P40 }, day(3)));
  assert.deepStrictEqual([card(), list()], ["Starts " + fmtDay(day(3)) + " | 40 days", words(day(3))]);
  assert.strictEqual(document.getElementById("pausedKicker").hidden, false); assert.strictEqual(document.getElementById("pausedKicker").textContent, "Starts " + fmtDay(day(3)), "over her name, as Plan ended");
  page(startPlan({ ...P40 }, day(9))); assert.strictEqual(list(), words(day(9)));
  page(startPlan({ ...R40 }, day(5))); assert.deepStrictEqual([card(), list()], ["Starts " + fmtDay(day(5)) + " | 40 days", words(day(5))], "a package that renews: the same");
  page({ ...startPlan({ ...P4W }, day(4)), until: day(33) }); assert.strictEqual(card(), "Starts " + fmtDay(day(4)) + " | 4 weeks and 2 days", "Ends set two days past its 4 weeks before it starts: its first stretch's own length");
  fns.countOpen("c1", { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} }); fns.render();
  assert.strictEqual(document.getElementById("planSteps").hidden, true, "Change Count has nothing to count yet");
  stop();
});

test("her app before it starts: the paused page with its own card (when it starts, her workouts from that day), no Record your gym; and Access stays Active", () => {
  const c = page(startPlan({ ...P40 }, day(3)), { client: true });
  assert.strictEqual(c.paused, undefined, "nothing switched: the start does it");
  assert.strictEqual(document.body.classList.contains("paused"), true);
  assert.deepStrictEqual([document.getElementById("pausedCard").hidden, document.getElementById("pausedText").textContent],
    [false, "Your package starts " + fmtDayLong(day(3)) + ". Your workouts show here from that day."], "(its title and the line: the real page, below)");
  assert.strictEqual(document.getElementById("gymBtn").hidden, true);
  assert.strictEqual(card(), "Starts " + fmtDay(day(3)) + " | 40 days");
  page(startPlan({ ...P40 }, day(3)), { client: true, extra: { paused: true } });
  assert.ok(/on hold for now/.test(document.getElementById("pausedText").textContent), "paused by hand too: his pause speaks first");
  stop();
});

test("from its first day it counts today in: 40 on a 40-day package, 2 the day before its last, Ends today on its last; a package that renews as before (40, then Renews)", () => {
  page(startPlan({ ...P40 }, day(LO))); assert.deepStrictEqual([card(), list()], [(40 + LO) + " days left | Until " + fmtDate(day(LO + 39)), (40 + LO) + " days left"], "(begun on Los Angeles's today, counted from the app's day)");
  page({ ...startPlan({ ...P40 }, day(-38)), until: day(1) }); assert.deepStrictEqual([card(), list()], ["2 days left | Until " + fmtDate(day(1)), "2 days left"]);
  page({ ...startPlan({ ...P40 }, day(-39)), until: day(0) }); assert.deepStrictEqual([card(), list()], ["Ends today | ", "Ends today"]);
  page(startPlan({ ...R40 }, day(LO))); assert.deepStrictEqual([card(), list()], [(40 + LO) + " days left | Renews " + fmtDate(day(LO + 40)), (40 + LO) + " days left"]);
  stop();
});

test("Package Reminders: none before it starts; a package that pauses is due as her card counts (3 days left on it), Ends today on its last day", () => {
  const r = { on: true, to: "coach", sessions: 2, days: 3 };
  let c = page(startPlan({ ...P40 }, day(1))); assert.strictEqual(fns.remindNow(c, r), null, "starts tomorrow: nothing due (its days left would be 41)");
  c = page({ ...startPlan({ ...{ ...P40, length: 2 } }, day(1)) }); assert.strictEqual(fns.remindNow(c, r), null, "a 2-day package starting tomorrow: nothing before it starts");
  c = page({ ...startPlan({ ...P40 }, day(-37)), until: day(2) }); assert.deepStrictEqual([fns.remindNow(c, r).k, fns.remindNow(c, r).n], ["d", 3], "3 days left on her card: due, 3");
  c = page({ ...startPlan({ ...P40 }, day(-36)), until: day(3) }); assert.strictEqual(fns.remindNow(c, r), null, "4 days left: not yet");
  c = page({ ...startPlan({ ...P40 }, day(-39)), until: day(0) }); assert.strictEqual(fns.remindNow(c, r).n, 1, "its last day (the words: Ends today, reminders.test.js)");
  stop();
});

const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
test("her phone: while her package has not started the server holds her workouts back, so nothing she queued is dropped (as for a pause)", async () => {
  const sb = makeSupabase(); app.reset(); app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend });
  const pl = startPlan({ ...P40 }, day(3));
  maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb", plan: pl });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: "c1", data: { name: "Jane", unit: "lb", plan: pl } }], trainings: [] });
  const t = { id: "T", clientId: "c1", title: "Pull", date: day(-1), createdAt: "2026-10-01T10:00:00.000Z", completedAt: "2026-10-13T10:00:00.000Z", skippedAt: null, missed: false, rows: [{ id: "r1", label: "1", name: "Deadlift", sets: 3, reps: "5", weights: ["225"], repsDone: ["5"], setsDone: 1, done: false, note: "", alts: [] }] };
  maps.trainings.set("T", t); maps.dirty.set("trainings/T", 1); maps.pendingFinish.add("T"); maps.pendingWeightRows.set("T", new Set(["r1"]));
  await fns.syncDownNow();
  assert.ok(maps.dirty.has("trainings/T") && maps.pendingFinish.has("T") && maps.pendingWeightRows.has("T"), "the queue survives"); assert.ok(maps.trainings.has("T"), "and so does the device copy");
  await settle(); stop();
});

test("the server: every copy of client_my_data sends no workouts to a client whose Time package starts on a later day (Los Angeles date), checked on Postgres (checks-v316/tools/pg/starts.mjs)", () => {
  for (const f of ["client-access.sql", "client-instructions.sql", "client-pause.sql", "client-plan.sql"]) {
    const s = fs.readFileSync(path.join(here, "..", "supabase", f), "utf8");
    assert.ok(s.includes("or (data -> 'plan' ->> 'startedOn') <= to_char(now() at time zone 'America/Los_Angeles', 'YYYY-MM-DD')"), f);
  }
});

let memo = null;
const probe = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-probe.mjs")], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));
test("on the real page (headless Chrome): her app closed until it starts and open on its first day; his line over her name, her card, Plan & Access's grey line, the Clients list; Start over to a later day says she sees no workouts until then", () => {
  const o = probe(); assert.ok(!o.error, o.error);
  const S = o.days.start, sd = (iso) => new Date(iso + "T12:00:00"), yr = (iso) => (sd(iso).getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" });
  const short = (iso) => sd(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...yr(iso) }), long = (iso) => sd(iso).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", ...yr(iso) });
  const last = (() => { const d = sd(o.days.la); d.setDate(d.getDate() + 39); return d.toLocaleDateString(undefined, { month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }); })(), first = 40 - Math.round((Date.parse(o.days.A + "T12:00:00") - Date.parse(o.days.la + "T12:00:00")) / 864e5);   /* (begun on Los Angeles's today, counted from the app's day) */
  assert.deepStrictEqual(o.herBefore, { paused: true, cardShown: true, title: "Starts " + short(S), text: "Your package starts " + long(S) + ". Your workouts show here from that day.", rows: 0, gym: false, plan: ["40 days", "Starts " + short(S), "40 days", "0%"] });
  assert.deepStrictEqual(o.herFirst, { paused: false, cardShown: false, rows: 1, gym: true, plan: ["40 days", first + " days left", "Until " + last, first === 40 ? "0%" : o.herFirst.plan[3]] });
  assert.deepStrictEqual([o.his.kicker, o.his.plan, o.his.starts, o.his.foot], ["Starts " + short(S), ["40 days", "Starts " + short(S), "40 days", "0%"], short(S), "Jane sees no workouts until " + short(S) + ", when their package starts."]);
  assert.ok(/^Starts /.test(o.his.list) && o.list.length === 3 && o.list.every((w) => /^Starts /.test(w)), JSON.stringify(o.list));
  assert.ok(o.askLater.shown && /Until then, Jane sees no workouts\.$/.test(o.askLater.text), JSON.stringify(o.askLater));
  assert.ok(o.askToday.shown && !/Until then/.test(o.askToday.text), JSON.stringify(o.askToday));
});
