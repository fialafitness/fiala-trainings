// v365's check round 3 (checks-v316/v365/findings-r3/R3.txt), on his pick B (the days her app was closed before her package started: workouts planned then
// stay hidden from her for good, no Missed news for him): R3-5 and R3-9, a skip made after those days began (the week's filing in his app, his Skip all)
// keeps one hidden, hers made before stays hers; R3-3 and R3-4, one begun, or with a note, video or answer on it, stays hers; R3-1, a start now earlier
// than the days say ends them there, and his two devices at once (a later start on one, a switch on the other) leave none after her start; R3-7, her app
// moved off a hidden workout's page; R3-8, the monthly report leaves them out (in-process, the stand-in server). R3-2 (Hawaii) and R3-6 (a client paused
// by hand) on the real page (v365-r3-probe.mjs). Each fails on the build before the fixes. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { TEMPLATES_ID, startPlan, planSwitch } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1], T0 = [fns.today(), laToday()].sort()[0];
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n, h = 10) => new Date(Date.parse(day(n) + "T" + String(h).padStart(2, "0") + ":00:00")).toISOString();
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const P40 = { id: "p40", name: "40 days", kind: "monthly", length: 40, unit: "days", size: null }, S10 = { id: "s10", name: "10 Sessions", kind: "sessions", size: 10, inPerson: true };
const row = (id, extra = {}) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "5", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const w = (id, n, extra = {}, rx = {}) => ({ id, clientId: "c1", title: id, date: day(n), createdAt: at(-20), completedAt: null, skippedAt: null, rows: [row("r" + id, rx)], ...extra });
function page(c, { client = false, list = [], view = null } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [{ ...P40 }, { ...S10 }] });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, ...JSON.parse(JSON.stringify(c)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: view || { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const herList = () => fns.clientTrainings("c1").map((t) => t.title).sort();
const misses = (c) => fns.clientNews(c).others.filter((o) => o.k === "miss").map((o) => o.t.title).sort();
const her = () => ({ plan: startPlan({ ...P40 }, day(-2)), waits: [{ from: day(-6), to: day(-2) }] });   // closed six days ago to two days ago, her first day two days ago

test("R3-5, R3-9: a skip made after her closed days began (the week's filing in his app, his Skip all) keeps the workout from her, no Missed news for him; a skip of hers from before stays hers", () => {
  const list = [w("Filed", -5, { skippedAt: at(0), missed: true }), w("His skip", -4, { skippedAt: at(0) }), w("Her skip before", -3, { skippedAt: at(-7) }), w("Her skip that day", -3, { skippedAt: at(-6, 8) }), w("Plain", -5), w("First day", -2)];
  page(her(), { client: true, list });
  assert.deepStrictEqual(herList(), ["First day", "Her skip before", "Her skip that day"]);
  const c = page(her(), { list });
  assert.deepStrictEqual(misses(c), ["First day"], "his Notifications: only her first day's");
  assert.strictEqual(herList().length, 6, "his own lists keep them all");
  stop();
});

test("R3-3, R3-4: a workout of her closed days with sets logged on it, or a note, video or answer on it, stays hers (her sets and the conversation with it); one with nothing stays hidden", () => {
  const list = [w("Begun", -5, {}, { setsDone: 2, weights: ["135", "140"], repsDone: ["5", "5"] }), w("Her note", -4, {}, { clientNote: "My knee hurts on these", clientNoteAt: at(-8), clientNoteBy: "client" }),
    w("His answer", -4, {}, { answers: [{ id: "ans00000001", text: "How did the lunges feel?", at: at(-1), by: "coach" }] }), w("Her video", -3, {}, { posts: [{ id: "post0000001", text: "Form check", at: at(-9) }] }), w("Plain", -3)];
  page(her(), { client: true, list });
  assert.deepStrictEqual(herList(), ["Begun", "Her note", "Her video", "His answer"]);
  stop();
});

test("R3-1: a start now earlier than her closed days say (moved by any path, an older device's included) ends them there: the days from her start on are hers", () => {
  const list = [w("Before", -2), w("From her start", 1), w("Later", 2)];
  page({ plan: startPlan({ ...P40 }, day(0)), waits: [{ from: day(-3), to: day(3) }] }, { client: true, list });
  assert.deepStrictEqual(herList(), ["From her start", "Later"]);
  stop();
});

test("R3-7: her app on the page of a workout of her closed days (put back at a launch) goes to her own page", () => {
  page(her(), { client: true, list: [w("Plain", -5), w("First day", -2)], view: { name: "training", id: "Plain" } });
  assert.deepStrictEqual(app.get().view, { name: "client", id: "c1" });
  stop();
});

test("R3-8: the monthly report he shares with her leaves out the workouts of her closed days, as her app does", () => {
  const list = [w("Wed legs", -5), w("Thu upper", -4), w("Sat full body", -2, { completedAt: at(-2, 18), completedBy: "client" }, { setsDone: 3, done: true, weights: ["135", "135", "135"], repsDone: ["5", "5", "5"] })];
  const c = page(her(), { list });
  const month = (n) => day(n).slice(0, 7), pdf = (m) => Buffer.from(fns.buildReport(m, null, c).bytes).toString("latin1");
  const text = [...new Set([month(-5), month(-4), month(-2)])].map(pdf).join("\n");
  assert.deepStrictEqual([text.includes("Wed legs"), text.includes("Thu upper"), text.includes("Sat full body")], [false, false, true]);
  stop();
});

test("R3-1: his two devices at once: the Mac's later start (her closed days with it) lands, then the iPad, not synced since, picks 10 Sessions or None: her closed days go with the plan that stands, and her app shows today's workouts", async () => {
  const C = "4b8e2f1a-1111-4c3d-9e5f-6a7b8c9d0e1f", TPL = { id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 3, builtinsAdopted: 1, packages: [P40, S10] };
  const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
  const W = (id, k) => ({ ...w(id, k), clientId: C });
  let n = 0;
  for (const pick of ["s10", ""]) {
    const sb = makeSupabase(); stop(); app.reset(); fns.leaveSettings();
    app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, templateDraft: null, offline: false, offlineEntry: null });
    const list = [W("today", 0), W("tomorrow", 1), W("in2", 2), W("in4", 4)];
    sb.seed("ft_clients", TEMPLATES_ID, TPL); sb.seed("ft_clients", C, { id: C, name: "Jane Sample", unit: "lb", email: "jane@x.com", notes: { log: [] }, plan: startPlan({ ...P40 }, day(-10)) });
    for (const t of list) sb.seed("ft_trainings", t.id, t, { client_id: C });
    await fns.syncDownNow(); await settle();
    const s = sb.tables.ft_clients.get(C); s.data.plan = startPlan({ ...P40 }, day(3)); s.data.waits = [{ from: T0, to: day(3) }]; s.updated_at = "2026-11-24T18:10:" + String(10 + n++).padStart(2, "0") + ".000Z";   // the Mac: Starts, 3 days on
    const c = maps.clients.get(C), pk = pick ? S10 : null, sw = planSwitch(c, pk, fns.clientTrainings(C), T0), wasOn = c.plan && c.plan.kind === "monthly" ? c.plan.startedOn : "";   // the iPad: the Plan pop-up's own lines (her copy there: running)
    if (sw.planHistory) { if (sw.planHistory.length) c.planHistory = sw.planHistory; else delete c.planHistory; } c.plan = sw.plan; fns.noteWait(c, wasOn);
    maps.planTouched.add(C); fns.scheduleSave("clients", C); await settle();
    const srv = sb.tables.ft_clients.get(C).data;
    assert.strictEqual(srv.waits, undefined, (pick || "None") + ": no closed days left on her record (" + JSON.stringify(srv.waits) + ")");
    stop(); app.reset(); app.set({ signedIn: true, clientMode: true, myClientId: C, tab: "workouts" });
    maps.clients.set(C, JSON.parse(JSON.stringify(srv))); for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
    assert.deepStrictEqual(fns.clientTrainings(C).map((t) => t.title).sort(), ["in2", "in4", "today", "tomorrow"], (pick || "None") + ": her app");
    stop(); app.reset();
  }
});

const memo = {};
const probe = (zone, iso, set) => memo[set] || (memo[set] = JSON.parse(execFileSync(process.execPath, [path.join(here, "v365-r3-probe.mjs"), zone, iso, set], { encoding: "utf8", timeout: 200000 }).trim().split("\n").pop()));
test("R3-2: in Hawaii after Los Angeles's midnight, Starts > Today (Los Angeles's day, his tomorrow) on a running plan or an ended one closes no day of hers", () => {
  const o = probe("Pacific/Honolulu", "2026-12-09T08:30:00Z", "west"); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.days, { today: "2026-12-08", la: "2026-12-09" });
  assert.deepStrictEqual([o.running.startedOn, o.running.waits, o.ended.startedOn, o.ended.waits], ["2026-12-09", null, "2026-12-09", null]);
});

test("R3-6: a client he paused by hand whose package starts Friday: his card and the Clients list say when it starts, and a Time package picked in the Plan pop-up keeps her Friday", () => {
  const o = probe("America/Los_Angeles", "2026-12-08T18:00:00Z", "paused"); assert.ok(!o.error, o.error);
  assert.deepStrictEqual(o.paused, { card: ["Starts Fri, Dec 11", "4 weeks"], list: "Starts Fri", kicker: "Access paused", pick: "ok", startedOn: "2026-12-11" });
});
