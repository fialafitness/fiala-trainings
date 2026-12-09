// v362's check round 1 (checks-v316/v362/findings-r1/R1.txt): each finding with a test that fails on the build before its fix. Made-up people only.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
import { makeSupabase } from "./fake-supabase.js";
import { TEMPLATES_ID, periodSessionNo } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const BASE = [fns.today(), laToday()].sort()[1];   // the app's own day (the later of this computer's and Los Angeles's)
const day = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
const at = (n) => { const d = new Date(BASE + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString(); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const PKS = [{ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, inPerson: true, whenDone: "renew" }, { id: "pa", name: "In-home 10", kind: "sessions", size: 10, inPerson: true }, { id: "pp", name: "Monthly 8", kind: "monthly", size: 8, inPerson: true, whenDone: "pause" }];
const month = (extra = {}) => ({ id: "pc", name: "Concierge Month", kind: "monthly", size: 8, startedOn: day(-30), whenDone: "renew", ...extra });   // this stretch began 2 days ago
const row = (id) => ({ id, label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const done = (id, n, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(n - 3), completedAt: at(n), completedBy: "trainer", inPerson: true, skippedAt: null, rows: [row("r" + id)], ...extra });
const planned = (id, n, extra = {}) => ({ id, clientId: "c1", title: "Legs " + id, date: day(n), createdAt: at(-5), completedAt: null, inPerson: true, skippedAt: null, rows: [row("r" + id)], ...extra });
function page(plan, list = [], { remind = null } = {}) {
  stop(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: false, myClientId: null, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: JSON.parse(JSON.stringify(PKS)), ...(remind ? { remind } : {}) });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", notes: { log: [] }, plan: JSON.parse(JSON.stringify(plan)) });
  for (const t of list) maps.trainings.set(t.id, JSON.parse(JSON.stringify(t)));
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return maps.clients.get("c1");
}
const card = () => document.getElementById("planBig").textContent + " | " + document.getElementById("planSmall").textContent;
const list = () => [...maps.trainings.values()];

test("R1-1, R1-2: from Package Reminders, the swipe back's page underneath is Packages, its bar with the round + (it was Settings', and no +)", () => {
  page(month()); fns.showPackages(); fns.showRemind();
  const k = fns.backKey(); assert.ok(k.endsWith("|packages|"), k);
  const f = fns.barFor(k); assert.strictEqual(f.tAdd, true);   /* (its round look: the copy's own class, (round 2, R2-11): v362-r1-probe.mjs) */
  fns.leaveSettings(); stop();
});

test("R1-3: her plan's numbers come back from the server in its own key order ({ days, sessions }): no change, nothing written", () => {
  const c = page(month({ remind: { days: 3, sessions: 2 } }), [], { remind: { to: "both" } }), before = c.plan;
  fns.remindPass(); assert.strictEqual(c.plan, before, "the same plan object: no write");
  stop();
});

test("R1-4: a Late cancel of a day still to come takes its number by its day, after a session planned before it (round 45's rule), on a Time package too", () => {
  page(month(), [done("a", -1), planned("p", 1), planned("L", 2, { skippedAt: at(0), lateCancel: at(0), skipReason: "Sick" })]);
  const n = (id) => periodSessionNo(month(), list(), maps.trainings.get(id), day(0)).n;
  assert.deepStrictEqual([n("p"), n("L")], [2, 3]);
});

test("R1-5: a Pause Time package given more time before it ends (Ends a length later on her plan page; + before v364) keeps counting the stretch she is in", () => {
  const c = page({ id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-22), until: day(5), whenDone: "pause" }, [done("a", -20), done("b", -10), done("c", -1), planned("p", 2)]);   /* (v364: 4 weeks from day -22 end on day 5) */
  assert.strictEqual(card(), "3 of 8 | 6 days left");   /* (v365: today counted in) */
  fns.endsTo("c1", "pp", day(-22), day(33)); fns.render();
  assert.strictEqual(card(), "3 of 8 | 6 days left", "(round 2, R2-9: this month's own days: its sessions end with it)");
  assert.strictEqual(periodSessionNo(c.plan, list(), maps.trainings.get("p"), day(0)).n, 4, "her planned one keeps its number");
  assert.deepStrictEqual([fns.packWords(c)], ["3 of 8"]);
  stop();
});

test("R1-6: a session on a Pause Time package's last day stays in that stretch when he gives it more time that day: counted once", () => {
  const c = page({ id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-27), until: day(0), whenDone: "pause" }, [done("a", -20), done("b", 0)]);   /* (v364: 4 weeks from day -27 end today) */
  assert.strictEqual(card(), "2 of 8 | Ends today");
  fns.endsTo("c1", "pp", day(-27), day(28)); fns.render();   /* (v364: Ends a length later; + before) */
  assert.strictEqual(card(), "2 of 8 | Ends today", "today's session is the stretch that ends today's (tomorrow the next starts at 0; round 2, R2-9: this month's own days)");
  stop();
});

test("R1-8: Late cancel's question and line name its session on a Time package with sessions inside", () => {
  page(month(), [done("a", -1), planned("p", 0)]);
  assert.ok(fns.lateWords(maps.trainings.get("p")).includes("as session 2 of 8"), fns.lateWords(maps.trainings.get("p")));
  const t = maps.trainings.get("p"); t.skippedAt = at(0); t.lateCancel = at(0); t.skipReason = "Sick";
  assert.strictEqual(fns.lateLine(t), "Late cancel · Session 2 of 8 · Sick");
  stop();
});

test("R1-9: one heads-up a stretch for a Time package with sessions inside: its sessions' and its days' are one notification (the same mark)", () => {
  const c = page(month({ startedOn: day(-27) }), Array.from({ length: 6 }, (_, k) => done("s" + k, -1))), r = fns.remindOf();   // 1 day left, 2 sessions left: the days first
  const a = fns.remindNow(c, r); maps.trainings.set("s6", done("s6", -1)); const b = fns.remindNow(c, r);   // one more done: 1 session left, the sessions first
  assert.deepStrictEqual([a && a.k, b && b.k], ["d", "s"]); assert.strictEqual(a.mark, b.mark);
  stop();
});

test("R1-11: Carry over unused sessions is written only on a package that renews (a Pause package has no next stretch to carry into)", () => {
  stop(); app.reset(); app.set({ signedIn: true, clientMode: false, tab: "workouts" });
  maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [] }); fns.showPackages();
  const tap = { detail: 0, isTrusted: false, preventDefault() {}, stopPropagation() {} };
  fns.openPk(null, tap); fns.pkStep("monthly", tap); fns.pkSw("pkInc", true); document.getElementById("pkSize").value = "8"; fns.pkSw("pkCarry", true);
  document.getElementById("pkDone").value = "pause"; fns.pkBuild(); document.getElementById("pkName").value = "Monthly Pause"; fns.pkSave(tap);
  assert.strictEqual(maps.clients.get(TEMPLATES_ID).packages[0].carry, undefined);
  fns.leaveSettings(); stop();
});

test("R1-13: two of his devices: a Time package's correction and the stretch it is for merge as one detail", async () => {
  const sb = makeSupabase(), C = "4b8e2f1a-1111-4c3d-9e5f-6a7b8c9d0e1f", S1 = day(-30), S2 = day(-2);
  const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
  let n = 0; const bump = (s) => { s.updated_at = "2026-11-24T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
  sb.seed("ft_clients", TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", packages: [PKS[0]] });
  sb.seed("ft_clients", C, { id: C, name: "Jane Sample", unit: "lb", email: "jane@x.com", notes: { log: [] }, plan: { id: "pc", name: "Concierge Month", kind: "monthly", size: 8, whenDone: "renew", startedOn: S1, adjust: 3, adjustFor: S1 } });
  try {
    app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, templateDraft: null });
    await fns.syncDownNow(); await settle();
    const s = sb.tables.ft_clients.get(C); s.data = JSON.parse(JSON.stringify(s.data)); s.data.plan.adjust = 5; bump(s);   // the iPad: the stretch before put right again (+5)
    const c = maps.clients.get(C); c.plan = { ...c.plan, adjustPrev: 3, adjustPrevFor: S1, adjust: 3, adjustFor: S2 }; maps.planTouched.add(C); fns.scheduleSave("clients", C); await settle();   // the Mac, not synced since: Change Count 3 for this stretch
    const sp = sb.tables.ft_clients.get(C).data.plan;
    assert.deepStrictEqual([sp.adjust, sp.adjustFor], [3, S2], "this stretch counts the Mac's +3, never the iPad's +5 put on it");
  } finally { stop(); clearTimeout(app.get().syncTimer); app.reset(); }
});

test("R1-15: an ended Pause Time package with sessions inside offers no Change Count (its card shows no count)", () => {
  const c = page({ id: "pp", name: "Monthly 8", kind: "monthly", size: 8, startedOn: day(-31), until: day(-3), whenDone: "pause" }, [done("a", -10)]);
  assert.ok(!fns.planMenuItems(c).some((x) => x.label === "Change Count"), JSON.stringify(fns.planMenuItems(c).map((x) => x.label)));
  const live = page(month(), [done("a", -1)]); assert.deepStrictEqual(fns.planMenuItems(live).map((x) => x.label).slice(0, 2), ["Change Count", "Plan & Access"], "a running one keeps it");
  stop();
});

test("R1-7, R1-10, R1-11, R1-12, R1-14 on the real page (headless Chrome)", () => {
  const out = JSON.parse(execFileSync(process.execPath, [path.join(here, "v362-r1-probe.mjs")], { encoding: "utf8", timeout: 120000 }));
  assert.ok(!out.error, out.error);
  assert.deepStrictEqual(out.r7, { before: "1 of 8", after: "2 of 8", prev: [2, true] }, "R1-7: a Change Count in this stretch keeps the correction of the stretch before (none of its used sessions come back as carried)");
  assert.deepStrictEqual(out.r10, { lines: 1, level: true }, "R1-10: a long package name stays on one line in the bar, the check level with the cross");
  assert.deepStrictEqual(out.r11, { pause: false, renew: true }, "R1-11: the Carry over row only beside Renew");
  assert.deepStrictEqual(out.r12, ["2 sessions left · In-home 10", "1 session left · In-home 10"], "R1-12: the open Notifications list redraws a reminder whose words changed");
  assert.deepStrictEqual(out.r14, { width: 44, radius: "22px", glass: 44, inScreen: true }, "R1-14: the Packages page's + is round and inside the screen");
});
