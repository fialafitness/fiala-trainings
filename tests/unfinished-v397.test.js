// v397, unfinished workouts (the owner's asks of 26 and 27 Dec 2026, built after "I like it"; the pictures in .claude/mockups/unfinished/): a workout with
// a set logged, a warm-up's too, is In progress until midnight (green, its sets counted, "14 of 25 sets"), then Unfinished for the whole next day (orange),
// then finished by the app with its number kept in orange, or Missed when not one whole exercise was done; with every set done it is never orange. Going on
// with it the next day makes it In progress again. Missed keeps its red, now on the icon too. What only a browser shows (the colours, the flashing icon,
// opening on the current exercise, the ring) plays in unfinished-v397-probe.mjs, the real page in headless Chrome. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
import { makeSupabase } from "./fake-supabase.js";
import { TEMPLATES_ID, workoutStatus, attendance, weekDays, autoFinishAt } from "../app/model.js";
import * as model from "../app/model.js";                              // (v397's own names are read from here, so on an older build a test fails and the file still loads)
const app = await load();
const { fns, maps } = app;
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");
const $ = (id) => document.getElementById(id);
const ms = (n, h = 18, m = 0) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, m, 0, 0); return d.getTime(); };   // a clock time, n days from today, here
const on = (n, h, m) => new Date(ms(n, h, m)).toISOString();
const day = (n) => fns.localIso(new Date(ms(n, 12)));                 // the app's local day (never UTC)
const row = (label, sets, sd, at, extra = {}) => ({ id: "r" + label, label, name: "Exercise " + label, sets, reps: "8", setsDone: sd, done: sd >= sets, weights: Array(sd).fill("60"), repsDone: Array(sd).fill("8"), ...(at && sd ? { loggedAt: at } : {}), ...extra });
const W = (id, date, rows, extra = {}) => ({ id, clientId: "c1", title: "Upper body", date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...extra });
const put = (t) => { maps.trainings.set(t.id, t); return t; };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); fns.setPreview(false); };   // no save left to run into a later test
const setup = (client) => {
  quiet(); app.reset(); fns.missReset();
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set("c1", { id: "c1", name: "Alex Moreno", unit: "lb" }); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates" });
  app.set({ view: { name: "client", id: "c1" } });
};
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
// half a workout: a warm-up of 2 sets, one whole exercise of 4, then 2 of 4; 8 of 10 sets
const half = (at) => [row("1", 2, 2, at), row("2", 4, 4, at), row("3", 4, 2, at)];

// ---- the rule ----
test("a workout still to do, moment by moment (the owner's rule, 27 Dec 2026): In progress until midnight, Unfinished the whole next day, then the app finishes it, or Missed with less than one whole exercise; every set done: never Unfinished", () => {
  const eve = on(0, 18), at = (t, n, h, m) => { const now = ms(n, h, m), f = autoFinishAt(t, now); return f == null ? model.openState(t, fns.localIso(new Date(now)), now) : "finished " + (f === Date.parse(eve) ? "at the last set" : f); };
  const said = (t) => [[0, 19], [0, 23, 59], [1, 0, 1], [1, 12], [1, 23, 59], [2, 0, 1]].map((x) => at(t, ...x));
  assert.deepStrictEqual(said(W("a", day(0), half(eve))), ["going", "going", "part", "part", "part", "finished at the last set"], "half of it, one exercise whole");
  assert.deepStrictEqual(said(W("b", day(0), [row("1", 4, 2, eve), row("2", 4, 0)])), ["going", "going", "part", "part", "part", "miss"], "less than one whole exercise: Missed after its Unfinished day");
  assert.deepStrictEqual(said(W("c", day(0), [row("W", 2, 1, eve), row("1", 4, 0)])), ["going", "going", "part", "part", "part", "miss"], "a warm-up set alone starts it (\"at leas one set including the warmup\")");
  assert.deepStrictEqual(said(W("d", day(0), [row("1", 4, 4, eve), row("2", 4, 4, eve)])).slice(0, 3), ["going", "going", "finished at the last set"], "every set done, Finish not tapped: finished at the first midnight, never orange");
  assert.deepStrictEqual(said(W("g", day(0), [row("1", 4, 4, eve), row("2", 4, 2, eve, { done: true, earlyReason: "Short on time" })])), ["going", "going", "part", "part", "part", "finished at the last set"], "the rest finished early, Finish not tapped: sets are missing, so Unfinished as any other (check round 1, A-2)");
  assert.deepStrictEqual(said(W("x", day(0), [row("1", 5, 4, eve, { extra: 1 }), row("2", 4, 1, eve)])), ["going", "going", "part", "part", "part", "finished at the last set"], "an extra set added and not done: the four planned make a whole exercise (check round 1, A-7)");
  assert.deepStrictEqual(said(W("s", day(0), [row("1", 4, 3, eve, { done: true, earlyReason: "Short on time" }), row("2", 4, 3, eve, { done: true, earlyReason: "Short on time" })])), ["going", "going", "part", "part", "part", "miss"], "every exercise finished early, none whole: less than one whole exercise, as any other");
  for (const sd of [1, 4]) assert.deepStrictEqual(said(W("o", day(0), [row("1", 4, 4), row("2", 4, sd)])), ["going", "going", "part", "part", "part", "miss"], "sets with no time (logged before v357, an older backup restored), which the app never finishes: Missed after its day, never orange for good (check round 1, A-10)");
  assert.deepStrictEqual(said(W("e", day(0), [row("1", 4, 0)])), ["plan", "plan", "miss", "miss", "miss", "miss"], "not touched: Missed at midnight, as before");
  assert.deepStrictEqual([[1, 12], [1, 23, 59], [2, 12]].map((x) => at(W("f", day(0), [row("1", 4, 4, eve), row("2", 4, 2, on(1, 9))]), ...x)), ["going", "going", "part"], "gone on with the next day: In progress again until the next midnight");
  assert.strictEqual(autoFinishAt(W("f", day(0), [row("1", 4, 4, eve), row("2", 4, 2, on(1, 9))]), ms(3, 0, 1)), Date.parse(on(1, 9)), "and then finished on the day it was gone on with");
});

test("across midnight and ahead of its day: an hour's grace for someone still training; one begun early waits for the day it is planned for", () => {
  const at = (t, n, h, m) => model.openState(t, fns.localIso(new Date(ms(n, h, m))), ms(n, h, m));
  const late = W("a", day(0), [row("1", 4, 4, on(0, 23, 50)), row("2", 4, 1, on(0, 23, 50))]); assert.deepStrictEqual([at(late, 1, 0, 10), at(late, 1, 0, 51)], ["going", "part"], "the last set at 23:50: still In progress at 0:10");
  const all = W("b", day(0), [row("1", 4, 4, on(0, 23, 50))]); assert.deepStrictEqual([autoFinishAt(all, ms(1, 0, 10)), autoFinishAt(all, ms(1, 0, 51))], [null, ms(0, 23, 50)], "every set done at 23:50: finished an hour after, dated at the last set");
  const early = W("c", day(3), half(on(0, 18))); assert.deepStrictEqual([at(early, 0, 19), at(early, 1, 9), at(early, 3, 9), at(early, 4, 9)], ["going", "plan", "going", "part"], "begun three days ahead: In progress that day, then to do again, In progress on its own day, Unfinished the day after");
  assert.deepStrictEqual([autoFinishAt(early, ms(2, 1)), autoFinishAt(early, ms(4, 23)), autoFinishAt(early, ms(5, 0, 1))], [null, null, ms(0, 18)], "and the app leaves it alone until that Unfinished day is over");
});

test("a finish taken back (Undo) stays Unfinished, never Missed, until somebody decides; a resumed workout keeps v395's rule", () => {
  const t = W("a", day(0), [row("1", 4, 4, on(0, 18)), row("2", 4, 0)], { autoOff: on(1, 9) });
  assert.deepStrictEqual([model.openState(t, day(1), ms(1, 12)), model.openState(t, day(5), ms(5, 12)), autoFinishAt(t, ms(5, 12))], ["going", "part", null], "the day it was taken back In progress, then Unfinished, never finished again by the app");
  const r = W("b", day(0), [row("1", 4, 1, on(0, 18)), row("2", 4, 0)], { resumedAt: on(0, 20), wasDoneAt: on(0, 19) });
  assert.strictEqual(autoFinishAt(r, ms(0, 20, 59)), null); assert.ok(autoFinishAt(r, ms(0, 21, 1)) != null, "an hour after Resume");
});

test("resumed, then every set done and Finish not tapped: the coach's app finishes it at the first midnight too, never leaving it In progress the next day (check round 1, A-8); with sets missing, a day after the last change, as v395", () => {
  const D = model.AUTO_FINISH_MS, re = (sd, h, m) => W("r", day(0), [row("1", 4, 4, on(0, 17)), row("2", 4, sd, on(0, h, m))], { resumedAt: on(0, 18), wasDoneAt: on(0, 17, 30), wasBy: "client" }), at = (t, n, h, m) => { const f = autoFinishAt(t, ms(n, h, m), D); return f == null ? null : new Date(f).toISOString(); };
  assert.deepStrictEqual([at(re(4, 18, 10), 0, 23, 59), at(re(4, 18, 10), 1, 0, 1)], [null, on(0, 18, 10)], "every set done at 18:10: at midnight, dated at the last change");
  assert.deepStrictEqual([at(re(4, 23, 40), 1, 0, 10), at(re(4, 23, 40), 1, 0, 41)], [null, on(0, 23, 40)], "the hour's grace over midnight");
  assert.deepStrictEqual([at(re(2, 18, 10), 1, 0, 1), at(re(2, 18, 10), 1, 18, 9), at(re(2, 18, 10), 1, 18, 11)], [null, null, on(0, 18, 10)], "sets missing: the day v395 gives the client's phone to send what it has");
  setup(false); const t = put(W("t", day(-1), [row("1", 4, 4, on(-1, 17)), row("2", 4, 4, on(-1, 18, 10))], { resumedAt: on(-1, 18), wasDoneAt: on(-1, 17, 30), wasBy: "client" })); fns.autoFinishPass();
  assert.deepStrictEqual([t.completedAt, model.workoutStatus(t, day(0))], [on(-1, 18, 10), "finished"], "yesterday's, in the coach's app"); quiet();
});

test("the rest finished early on the Unfinished day, with no new set: it stays Unfinished until Finish workout is tapped, and the coach's news with it; the app finishes it once that day is over (check round 1, A-2)", () => {
  const closed = (n) => [row("1", 4, 4, on(n, 18)), row("2", 4, 2, on(n, 18), { done: true, earlyReason: "Short on time" }), row("3", 4, 0, null, { done: true, earlyReason: "Short on time" })];
  for (const client of [true, false]) {
    setup(client); const t = put(W("a", day(-1), closed(-1))), old = put(W("b", day(-2), closed(-2))), news = () => (client ? [] : fns.clientNews(maps.clients.get("c1")).others.map((o) => o.k)), was = news(); fns.autoFinishPass();
    assert.deepStrictEqual([t.completedAt, model.openState(t, day(0)), old.completedAt, old.completedBy], [null, "part", on(-2, 18), "auto"], client ? "the client's app" : "the coach's app");
    if (!client) { assert.ok(was.length && was.every((k) => k === "part"), "in the coach's Notifications"); assert.deepStrictEqual(news(), was, "and the app's look takes nothing from them, a workout it finished either"); }
  }
  quiet();
});

test("the count is of every set, the warm-up's too; a workout is begun by its first", () => {
  assert.deepStrictEqual(model.setsCount(W("a", day(0), half(on(0, 18)))), { done: 8, of: 10 }); assert.deepStrictEqual(model.setsCount({ rows: [null, row("1", 3, 5)] }), { done: 3, of: 3 }, "never more than there are"); assert.deepStrictEqual(model.setsCount({}), { done: 0, of: 0 });
  assert.deepStrictEqual([model.isStarted(W("a", day(0), [row("1", 4, 0)])), model.isStarted(W("a", day(0), [row("1", 4, 0), row("2", 4, 1)])), model.isStarted(null)], [false, true, false]);
  assert.deepStrictEqual([fns.setsWords(W("a", day(0), half(on(0, 18)))), fns.setsWords(W("a", day(0), [row("1", 1, 1)]))], ["8 of 10 sets", "1 of 1 set"]);
});

test("whose midnight: in the coach's app the clock of the client's newest own finish of the last 7 days, never the zone they share with the coach, never a child's; the client's phone goes by its own", () => {
  const now = Date.now(), fin = (z, n, more) => W("z" + n, day(n), [], { completedAt: on(n, 10), completedBy: "client", completedZone: { zone: z, at: on(n, 10) }, ...more });
  assert.strictEqual(model.zoneNear([], now), "", "nothing known: the device's own clock");
  assert.strictEqual(model.zoneNear([fin("Europe/Prague", -5), fin("Europe/London", -2)], now), "Europe/London", "the client's newest finish");
  assert.strictEqual(model.zoneNear([fin("Europe/Prague", -9)], now), "", "one from more than a week ago says nothing");
  assert.strictEqual(model.zoneNear([fin("Europe/Prague", -5), W("met", day(-2), [], { completedAt: on(-2, 10), inPerson: true })], now), "", "in person with the coach since: the coach's own clock");
  // two clocks, 10 hours apart, at an evening where the client is in the later one
  const t = W("a", "", [row("1", 4, 4, null)]), at = Date.UTC(2026, 10, 4, 3, 0); t.rows[0].loggedAt = new Date(at).toISOString();   // 7 pm in Los Angeles on 3 Nov, 5 am in Kyiv on the 4th
  const one = Date.UTC(2026, 10, 4, 9, 0), past = fns.localIso(new Date(one)) > fns.localIso(new Date(at));   // (this device's own midnight has passed too, or not: the tests run in other time zones as well)
  assert.strictEqual(autoFinishAt(t, one, undefined, "America/Los_Angeles"), past ? at : null, "1 am in Los Angeles: the midnight there has passed");
  assert.strictEqual(autoFinishAt(t, Date.UTC(2026, 10, 4, 9, 0), undefined, "Europe/Kyiv"), null, "11 am the same day in Kyiv: not yet");
  // the coach's app hands the rule that clock, and a child's never
  setup(false); const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8"), pass = src.slice(src.indexOf("function autoFinishPass("), src.indexOf("function autoFinishPass(") + 3200);
  assert.ok(/!S\.clientMode && !t\.completedAt && !t\.skippedAt && appFinishes\(t\) && !childOf\(clients\.get\(t\.clientId\)\) \? zoneNear\(clientTrainings\(t\.clientId\), nowMs\)/.test(pass) && !/\.zone\b/.test(pass.replace(/wz\.zone/g, "")), "autoFinishPass: by the finishes alone (the privacy policy keeps the zone a client shares for showing)");
  quiet();
});

test("the coach's app finishes it at the later of the two midnights, the client's and its own: never on the coach's own Unfinished day (check round 2, C-1), nor before the client's day is over", () => {
  const K = "Pacific/Kiritimati", H = 3600e3; let at = null;            // the first clock on earth: an hour here whose next is a new day there
  for (let h = 0; h < 22 && at == null; h++) if (model.dayIn(ms(-1, h), K) !== model.dayIn(ms(-1, h) + H, K)) at = ms(-1, h);
  if (at == null) return;                                               // (this device is on that clock itself)
  const t = W("a", day(-1), half(new Date(at).toISOString())), later = at + 25 * H + 60e3;
  assert.deepStrictEqual([autoFinishAt(t, later), autoFinishAt(t, later, undefined, K)], [null, null], "the second midnight there, only the first here"); assert.deepStrictEqual([autoFinishAt(t, ms(1, 0)), autoFinishAt(t, ms(1, 0), undefined, K)], [at, at], "the second here too");
});

test("a client's phone still on the version before finishes it 24 hours after its last set, on its Unfinished day: the coach's notification stays until the coach clears it (check round 2, C-6)", () => {
  setup(false); const c = maps.clients.get("c1"), t = put(W("a", day(-1), half(on(-1, 18)))), news = () => fns.clientNews(c).others.map((o) => [o.k, o.t.id, o.mark.split("@")[0]]), was = news(); assert.deepStrictEqual(was, [["part", "a", "part/a"]]);
  const auto = { completedAt: on(-1, 18), completedBy: "auto", autoAt: on(0, 18, 1) }; Object.assign(t, auto); assert.deepStrictEqual(news(), was, "finished: the same notification"); fns.clearUnread(c); assert.deepStrictEqual(news(), [], "cleared by the coach");
  const b = put(W("b", day(-1), half(on(-1, 18)))); assert.strictEqual(news().length, 1); fns.clearUnread(c); Object.assign(b, auto); assert.deepStrictEqual(news(), [], "cleared before the app finished it");
  assert.strictEqual(model.wasPart(W("k", day(-1), half(on(-1, 9)), { completedAt: on(-1, 9), completedBy: "auto", autoAt: on(0, 15) })), true, "a child's, whose record keeps no time zone, their parent's phone nine hours ahead: the second midnight there, one here");
  assert.strictEqual(model.wasPart(W("x", day(-1), [row("1", 3, 3, on(-1, 8)), row("2", 4, 3, on(-1, 8), { extra: 1 })], { completedAt: on(-1, 8), completedBy: "auto", autoAt: on(0, 9) })), false, "finished whole the next morning, 25 hours after its last set; then the client adds an extra set to it: nobody left it unfinished");
  quiet();
});

test("finished by the app with every set done, then the coach adds an exercise or a set to it: nobody left it unfinished, no news of it (check round 2, C-1); one left with sets missing keeps its news whatever is added", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k), whole = (id, h, by) => put(W(id, day(-1), [row("1", 3, 3, on(-1, h)), row("2", 3, 3, on(-1, h))], { completedAt: on(-1, h), completedBy: "auto", autoAt: by }));
  const a = whole("a", 18, on(0, 0, 1)), b = whole("b", 11, on(0, 8, 59)), p = put(W("p", day(-1), half(on(-1, 18)), { completedAt: on(-1, 18), completedBy: "auto", autoAt: on(1, 0, 1) }));
  assert.deepStrictEqual(news(), ["part"], "as they were finished: only the one with sets missing"); assert.strictEqual(fns.clientNews(c).others[0].t.id, "p");
  a.rows.push(row("3", 3, 0)); Object.assign(b.rows[1], { sets: 4, done: false }); p.rows.push(row("4", 3, 0));
  assert.deepStrictEqual([a, b, p].map(model.wasPart), [false, false, true], "a minute after midnight; in the morning, 22 hours after its last set; the one left"); assert.deepStrictEqual(fns.clientNews(c).others.map((o) => o.t.id), ["p"]);
  quiet();
});

test("one the app finished with every set done, however late, or after a Resume: once the coach has opened it, what they add to it is no news of it as left unfinished (check round 2, C-1); one really left, opened, is read too", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.t.id), done = (id, by, more) => put(W(id, day(-1), [row("1", 3, 3, on(-1, 18)), row("2", 3, 3, on(-1, 18))].map((r) => ({ ...r, ...more })), { completedAt: on(-1, 18), completedBy: "auto", autoAt: by }));
  const open = (id) => { try { fns.go({ name: "training", id }); } catch (_) {} app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); };   // (read as it is opened, before it is drawn: Node's stand-ins cannot draw a workout)
  const a = done("a", on(1, 9)), b = done("b", on(0, 9), { editedAt: on(-1, 18) }); put(W("p", day(-1), half(on(-1, 18)), { completedAt: on(-1, 18), completedBy: "auto", autoAt: on(1, 0, 1) })); assert.deepStrictEqual(news(), ["p"]);
  for (const t of [a, b]) { open(t.id); t.rows.push(row("3", 3, 0)); } assert.deepStrictEqual([a, b].map(model.wasPart), [true, true], "by its days alone it would be: finished two midnights on; the morning after a Resume"); assert.deepStrictEqual(news(), ["p"]);
  open("p"); assert.deepStrictEqual(news(), []); assert.deepStrictEqual(c.seenOther.map((m) => m.split("@")[0]).sort(), ["part/a", "part/b", "part/p"]); const was = c.seenOther; open("a"); open("p"); assert.strictEqual(c.seenOther, was, "opened again: nothing written");
  quiet();
});

test("one whose page is up on the coach's device as the app finishes it, every set done (an In person workout logged there, the phone put away): an exercise added there after is no news of it as left unfinished either (check round 3, E-1); its own record written once", () => {
  setup(false); const c = maps.clients.get("c1"), t = put(W("a", day(-2), [row("1", 3, 3, on(-2, 18)), row("2", 3, 3, on(-2, 18))], { inPerson: true })), draw = () => { try { fns.render(); } catch (_) {} };
  try { fns.go({ name: "training", id: "a" }); } catch (_) {} assert.deepStrictEqual(c.seenOther || [], [], "still to do: nothing to read"); draw();
  fns.autoFinishPass(); assert.strictEqual(t.completedBy, "auto"); draw(); const was = c.seenOther; draw(); assert.strictEqual(c.seenOther, was, "written once"); t.rows.push(row("3", 3, 0)); draw();
  assert.deepStrictEqual([model.wasPart(t), fns.clientNews(c).others.map((o) => o.k)], [true, []]); app.set({ view: { name: "client", id: "c1" }, renderedTraining: null });
  quiet();
});

test("the mark that keeps a whole one quiet is written only where an exercise added to it would be news: nothing for one finished at the first midnight, its 24 hours for Resume workout gone; at once for a client whose clock is a day ahead (check round 3, E-2)", () => {
  setup(false); const c = maps.clients.get("c1"), open = (id) => { try { fns.go({ name: "training", id }); } catch (_) {} app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); };
  put(W("a", day(-2), [row("1", 3, 3, on(-2, 18))], { completedAt: on(-2, 18), completedBy: "auto", autoAt: on(-1, 0, 1) })); open("a"); assert.deepStrictEqual(c.seenOther || [], [], "finished at its first midnight: added to, it was never left unfinished");
  const K = "Pacific/Kiritimati", H = 3600e3, now = Date.now(); if (model.dayIn(now, K) !== day(1) || model.dayIn(now - 23 * H, K) !== day(0)) return quiet();   // (this hour, or this device's own clock, has no such client)
  const at = new Date(now - 23 * H).toISOString(), t = put(W("b", day(0), [row("1", 3, 3, at)], { completedAt: at, completedZone: { zone: K, at }, completedBy: "auto", autoAt: new Date(now).toISOString() }));
  open("b"); assert.strictEqual((c.seenOther || []).length, 1); t.rows.push(row("2", 3, 0)); assert.deepStrictEqual([model.wasPart(t), fns.clientNews(c).others], [true, []], "added to today, on its planned day here: no news"); quiet();
});

test("a touch and hold offers a time only where the row says one (check round 3, F-1): not on a workout gone on with today that is another day's; its preview and its page still say it", () => {
  for (const client of [true, false]) {
    setup(client); const now = new Date().toISOString(), menu = (li) => li._ctx().map((x) => x.label).find((x) => /Time/.test(x)) || ""; put(W("go", day(0), half(now)));
    drawing((got) => { fns.render(); assert.strictEqual(menu(got.todayList[0]), "Add Time", "today's own"); });
    maps.trainings.get("go").time = "17:30"; drawing((got) => { fns.render(); assert.strictEqual(menu(got.todayList[0]), "Change Time"); });
    for (const [n, time] of [[-1, ""], [-1, "17:30"], [3, ""], [3, "17:30"]]) { Object.assign(maps.trainings.get("go"), { date: day(n), time }); drawing((got) => { fns.render(); assert.deepStrictEqual([got.read(got.todayList[0]).sec, menu(got.todayList[0])], ["In progress, 8 of 10 sets", ""], n + " days from today" + (time && ", with a time")); }); }
    maps.trainings.delete("go"); put(W("wait", day(4), half(on(-1, 18)), { time: "17:30" })); drawing((got) => { fns.render(); assert.strictEqual(menu(got.nextList[0]), "Change Time", "waiting in Up next, its time before its sets"); });
    quiet();
  }
});

test("a Missed notification the coach has read stays read when the client logs a set in it by mistake and takes it back, whatever else the coach reads meanwhile (check round 3, E-3)", () => {
  setup(false); const c = maps.clients.get("c1"), t = put(W("a", day(-2), [row("1", 4, 0)])), news = () => fns.clientNews(c).others.map((o) => o.k + ":" + o.t.id); assert.deepStrictEqual(news(), ["miss:a"]); fns.clearUnread(c); assert.deepStrictEqual(news(), []);
  Object.assign(t.rows[0], { setsDone: 1, loggedAt: new Date().toISOString() }); put(W("b", day(-1), [row("1", 4, 0)])); assert.deepStrictEqual(news(), ["miss:b"], "a set in it: In progress"); fns.clearUnread(c);
  t.rows[0].setsDone = 0; delete t.rows[0].loggedAt; assert.deepStrictEqual([fns.todoState(t), news()], ["miss", []], "taken back: Missed as it was, read as it was"); quiet();
});

test("trained whole days ahead, finished by the app and opened by the coach, then resumed for an exercise the coach added and left with it half done: that is news (check round 3, E-2: opening it had marked it read as left on its planned day, still ahead)", () => {
  setup(false); const c = maps.clients.get("c1"), t = put(W("a", day(3), [row("1", 3, 3, on(-3, 18)), row("2", 3, 3, on(-3, 18))], { completedAt: on(-3, 18), completedBy: "auto", autoAt: on(-2, 0, 1) }));
  try { fns.go({ name: "training", id: "a" }); } catch (_) {} app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); t.rows.push(row("3", 3, 0)); assert.deepStrictEqual([model.wasPart(t), fns.clientNews(c).others], [false, []], "added to: no news");
  Object.assign(t, { completedAt: null, date: day(-3), resumedAt: on(-1, 10), wasDoneAt: on(-3, 18), wasBy: "auto", wasAutoAt: on(-2, 0, 1) }); delete t.completedBy; delete t.autoAt; Object.assign(t.rows[2], { setsDone: 1, loggedAt: on(-1, 10, 30), editedAt: on(-1, 10, 30) });
  assert.deepStrictEqual([fns.todoState(t), fns.clientNews(c).others.map((o) => o.k)], ["part", ["part"]], "resumed the day before and left"); quiet();
});

test("trained ahead of its day and finished by the app before that day was over: it never was Unfinished, no news of it (check round 2, C-3: the older version finished such a one 24 hours after its last set, and the release's first morning said it was left); left over its day too, it is", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.t.id), ahead = (id, plan, by, more) => put(W(id, day(plan), half(on(-3, 18)).map((r) => ({ ...r, ...more })), { completedAt: on(-3, 18), completedBy: "auto", autoAt: by }));
  ahead("old", -1, on(-2, 18, 1)); ahead("late", -1, on(-1, 9)); ahead("again", -1, on(-2, 9), { editedAt: on(-3, 18) });
  assert.deepStrictEqual(news(), [], "a day after its last set; two days after it, on its own day; a resumed one, the next morning"); ahead("left", -1, on(1, 0, 1)); assert.deepStrictEqual(news(), ["left"], "two midnights after its own day");
  quiet();
});

// ---- the rows and the cards ----
// elements that keep what is put in them while fn runs (the shared stand-in drops it), as missed.test.js; the four lists keep what is drawn into them
function drawing(fn) {
  const make = document.createElement, ids = ["partList", "missList", "todayList", "nextList"], lists = ids.map((id) => $(id)), got = {};
  const words = (e) => (e.kids && e.kids.length ? e.kids.map((k) => (typeof k === "string" ? k : words(k))).join("") : e.textContent || "").replace(/\u00a0/g, " ");   // (its parts hold no-break spaces: check round 1, B4)
  document.createElement = (tag) => {
    const e = make(tag); e.kids = []; e.on = {}; e.attrs = {}; let inner = "";
    e.appendChild = (c) => { e.kids.push(c); return c; }; e.append = (...k) => { e.kids.push(...k); };
    e.addEventListener = (type, f) => { (e.on[type] ||= []).push(f); }; e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    Object.defineProperty(e, "innerHTML", { configurable: true, get: () => inner, set: (v) => { inner = String(v); e.firstChild = /^<span/.test(inner) ? { textContent: "" } : make("span"); } });
    return e;
  };
  lists.forEach((l, k) => { got[ids[k]] = []; l.replaceChildren = (...kids) => { got[ids[k]] = kids; }; l.appendChild = (c) => { got[ids[k]].push(c); return c; }; });
  got.read = (li) => { const b = li.kids[0], wt = b.kids[2], sec = wt.kids[1]; return { cls: li.className.replace(/\s*swipe-row/, "").replace(/ swiped/, ""), sec: words(sec), spans: sec.kids.filter((k) => typeof k !== "string").map((k) => k.className + ":" + words(k)), chev: b.kids.some((k) => k.className === "chev"), dots: li.kids.some((k) => k.className === "miss-more") }; };
  const back = () => { document.createElement = make; for (const l of lists) { delete l.replaceChildren; delete l.appendChild; } };
  let out; try { out = fn(got); } catch (e) { back(); throw e; }
  if (out && typeof out.then === "function") return out.finally(back); back(); return out;
}
const tids = (lis) => lis.filter((li) => li.dataset && li.dataset.tid).map((li) => li.dataset.tid);

test("the client's page, in both views: In progress stands on Today with its green row and \"In progress\" on the card's title; Unfinished has its own card above Missed, an orange row with a chevron and no \"…\"; nothing begun: as before", () => {
  for (const client of [true, false]) {
    setup(client); put(W("go", day(0), half(new Date().toISOString()))); put(W("left", day(-1), half(on(-1, 18)))); put(W("miss", day(-1), [row("1", 4, 0)])); put(W("next", day(2), [row("1", 4, 0)]));
    drawing((got) => {
      fns.render();
      assert.deepStrictEqual([tids(got.partList), tids(got.missList), tids(got.todayList), tids(got.nextList)], [["left"], ["miss"], ["go"], ["next"]], (client ? "the client's app" : "the coach's app") + ": each on its card");
      assert.deepStrictEqual([$("partHead").hidden, $("partList").hidden, $("todayGoing").hidden], [false, false, false]);
      const go = got.read(got.todayList[0]), left = got.read(got.partList[0]), miss = got.read(got.missList[0]);
      assert.deepStrictEqual([go.cls, go.sec, go.spans, go.chev, go.dots], ["w going", "In progress, 8 of 10 sets", ["vh:In progress, ", "cnt:8 of 10 sets"], true, false], "In progress: the count alone in sight (the card says it), the word for VoiceOver");
      assert.deepStrictEqual([left.cls, left.sec, left.chev, left.dots], ["w part", "Unfinished, 8 of 10 sets", true, false], "Unfinished: a chevron, no \"…\"");
      assert.deepStrictEqual([/\bmiss\b/.test(miss.cls) && /\bred\b/.test(miss.cls), miss.dots], [true, true], "Missed: red, its icon too (\"Can missed ones match and have the icon also red\"), its \"…\" as before");
      assert.deepStrictEqual([/-\d+(\.\d+)?ms/.test(got.todayList[0].kids[0].kids[1].style.animationDelay || ""), got.partList[0].kids[0].kids[1].style.animationDelay || ""], [true, ""], "the flashing goes on where it was when a sync draws the row anew; Unfinished never flashes");
      maps.trainings.delete("go"); maps.trainings.delete("left"); put(W("td", day(0), [row("1", 4, 0), row("2", 3, 0)])); fns.render();
      const td = got.read(got.todayList[0]); assert.deepStrictEqual([$("partHead").hidden, $("partList").hidden, $("todayGoing").hidden, td.cls, td.sec], [true, true, true, "w", "2 exercises"], "none begun: no card, no word, the count of exercises");
    });
    quiet();
  }
});

test("gone on with the next day it stands on Today; begun ahead of its day it does too, and waits in Up next the day after, its sets in orange", () => {
  setup(true); put(W("again", day(-1), [row("1", 4, 4, on(-1, 18)), row("2", 4, 2, new Date().toISOString())])); put(W("early", day(3), half(new Date().toISOString()))); put(W("wait", day(4), half(on(-1, 18))));
  drawing((got) => {
    fns.render(); assert.deepStrictEqual([tids(got.partList), tids(got.missList), tids(got.todayList).sort(), tids(got.nextList)], [[], [], ["again", "early"], ["wait"]]);
    const w = got.read(got.nextList[0]); assert.deepStrictEqual([w.cls, w.sec, w.spans], ["w", "In 4 days · 8 of 10 sets", ["cnt short:8 of 10 sets"]]);
  });
  quiet();
});

test("a workout with a time keeps it on its row once begun (check round 2, D-3: gone, and Add Time from a touch and hold showed nowhere): before its sets on Today, in \"Tomorrow\"'s place in Up next as v390's others; not where it is another day's, nor beside the state's word, as Missed's", () => {
  for (const client of [true, false]) {
    setup(client); const now = new Date().toISOString(), time = { time: "17:30" }; put(W("go", day(0), half(now), time)); put(W("left", day(-1), half(on(-1, 18)), time)); put(W("wait", day(4), half(on(-1, 18)), time)); put(W("plan", day(5), [row("1", 4, 0)], time));
    drawing((got) => {
      fns.render(); const wait = got.read(got.nextList[0]), plan = got.read(fns.workoutRow(maps.trainings.get("plan"), "next")), at = plan.sec.split(" · ")[0]; assert.ok(/5:30|17:30/.test(at), at);
      const go = got.read(got.todayList[0]); assert.deepStrictEqual([go.sec, go.spans], ["In progress, " + at + " · 8 of 10 sets", ["vh:In progress, ", "at:" + at + " · ", "cnt:8 of 10 sets"]]);
      assert.deepStrictEqual([wait.sec, wait.spans, plan.sec], [at + " · 8 of 10 sets", ["cnt short:8 of 10 sets"], at + " · 1 exercise"], "waiting in Up next, as one not begun"); assert.strictEqual(got.read(got.partList[0]).sec, "Unfinished, 8 of 10 sets");
      assert.strictEqual(got.read(fns.workoutRow(maps.trainings.get("go"), "today", false, true)).sec, "In progress · 8 of 10 sets", "a day's list: the word in its place");
      const again = put(W("again", day(-1), [row("1", 4, 4, on(-1, 18)), row("2", 4, 2, now)], time)); assert.strictEqual(got.read(fns.workoutRow(again, "today")).sec, "In progress, 6 of 8 sets", "yesterday's, gone on with today: no time of another day");
    });
    quiet();
  }
});

test("a finished workout with sets missing keeps its number in orange, the app's own finish and a tapped Finish early alike; a whole one its exercises, a skipped one its word, a filed missed one a red Missed", () => {
  setup(true);
  drawing((got) => {
    const read = (t) => got.read(fns.workoutRow(t, "past"));
    const part = read(W("a", day(-3), half(on(-3, 18)), { completedAt: on(-3, 18), completedBy: "auto", autoAt: on(-1, 0, 1) })); assert.deepStrictEqual([part.cls, part.sec, part.spans], ["w done", "8 of 10 sets", ["cnt short:8 of 10 sets"]]);
    const early = read(W("b", day(-3), [row("1", 4, 4), row("2", 4, 2, null, { done: true, earlyReason: "Short on time" })], { completedAt: on(-3, 18), completedBy: "client" })); assert.deepStrictEqual([early.sec, early.spans], ["6 of 8 sets", ["cnt short:6 of 8 sets"]], "Finish early");
    const whole = read(W("c", day(-3), [row("1", 4, 4), row("2", 4, 4)], { completedAt: on(-3, 18), completedBy: "client" })); assert.deepStrictEqual([whole.sec, whole.spans], ["2 exercises", []]);
    const none = read(W("d", day(-3), [row("1", 4, 0)], { completedAt: on(-3, 18) })); assert.deepStrictEqual([none.sec, none.spans], ["1 exercise", []], "finished with nothing logged: no \"0 of 4\"");
    const filed = read(W("e", day(-9), [row("1", 4, 0)], { skippedAt: on(-1, 9), missed: true })); assert.deepStrictEqual([/\bred\b/.test(filed.cls), filed.sec, filed.spans], [true, "Missed", ["missed:Missed"]]);
    const skipped = read(W("f", day(-2), [row("1", 4, 0)], { skippedAt: on(-2, 9), skipReason: "Travel" })); assert.deepStrictEqual([/\bred\b/.test(skipped.cls), skipped.sec, skipped.spans], [false, "Skipped · Travel", []], "skipped: grey");
  });
  quiet();
});

test("an Unfinished row's touch and hold: Reschedule and Preview (the coach's, Delete too); no Skip, no Do it today, no Change Time; Skip all on Missed leaves it alone", async () => {
  const answer = (id) => { const evs = ($(id)._ev || {}).click; if (typeof evs === "function") evs({ currentTarget: $(id) }); else if (evs) for (const f of evs) f({ currentTarget: $(id) }); };
  for (const client of [true, false]) {
    setup(client); put(W("left", day(-1), half(on(-1, 18)))); put(W("m1", day(-1), [row("1", 4, 0)])); put(W("m2", day(-2), [row("1", 4, 0)]));
    drawing((got) => { fns.render(); const li = got.partList[0]; assert.deepStrictEqual(li._ctx().map((x) => x.label), client ? ["Reschedule", "Preview"] : ["Reschedule", "Preview", "Delete"], client ? "the client's app" : "the coach's app"); assert.ok(li.classList.contains("swipe-row"), "it swipes to the same"); });
    assert.deepStrictEqual(fns.missedOf("c1").map((t) => t.id), ["m1", "m2"], "the Missed card's (and Skip all's) own list");
  }
  quiet();
});

test("a week-old Missed one files itself in History; one In progress, one the app will finish, or one Unfinished for its day after, never (check round 1, A-1)", () => {
  for (const client of [true, false]) {
    setup(client); app.set({ sb: {}, syncedOnce: true, syncedOn: fns.today() });
    put(W("old", day(-9), [row("1", 4, 0)])); put(W("now", day(-9), [row("1", 4, 1, new Date().toISOString())])); put(W("whole", day(-9), half(on(-9, 18)))); put(W("late", day(-9), [row("1", 4, 3, on(-1, 18))])); put(W("later", day(-9), [row("1", 4, 3, on(-2, 18))])); put(W("bare", day(-9), [row("1", 4, 4), row("2", 4, 1)]));   // (bare: its sets carry no time, A-10; late: begun yesterday, three sets of four: Unfinished all day today; later: the day before, so Missed by now)
    drawing(() => fns.render());
    assert.deepStrictEqual(["old", "now", "whole", "late", "later", "bare"].map((id) => !!maps.trainings.get(id).skippedAt), [true, false, false, false, true, true], client ? "the client's app" : "the coach's app");
    app.set({ sb: null });
  }
  quiet();
});

test("the calendar's chip, the preview and what VoiceOver hears: orange while Unfinished, purple while In progress; the week on Progress too", () => {
  setup(false); const part = put(W("left", day(-1), half(on(-1, 18)))), go = put(W("go", day(0), half(new Date().toISOString()))), miss = put(W("miss", day(-1), [row("1", 4, 0)], { title: "Push day", createdAt: "2026-11-02T10:00:00.000Z" }));
  assert.deepStrictEqual([part, go, miss].map((t) => [fns.chipState(t), fns.pvState(t)]), [["part", "part"], ["plan", "todo"], ["miss", "miss"]]);
  assert.strictEqual(fns.dayNames([part, go, miss]), "Upper body, unfinished; Upper body, in progress; Push day, missed");
  const sun = -new Date(ms(0, 12)).getDay(), was = W("s", day(sun - 1), half(on(sun - 1, 18))), late = W("m", day(sun - 1), [row("1", 4, 0)]);   // the last Sunday, so its Saturday is in the same week whatever today is
  const state = (list, n) => weekDays(list, day(sun)).days.find((d) => d.iso === day(n)).state;
  assert.deepStrictEqual([state([was], sun - 1), state([was, late], sun - 1), state([W("g", day(sun), half(on(sun, 9)))], sun), state([W("p", day(sun), [row("1", 4, 0)])], sun)], ["part", "miss", "plan", "plan"], "Progress, This week: orange; a missed one that day too, red; In progress as one still to do");
  assert.ok(html.includes(".day-ev.part") && /\.day-ev\.part \.day-ev-t::before \{/.test(html) && html.includes(".pg-dot.part {"), "the chip and the disc, each with its half circle");
  quiet();
});

test("Attendance and the monthly report: Unfinished counts as neither until it is finished or missed, and the report calls it Unfinished", () => {
  setup(false); const n = -8 - ((new Date(ms(0, 12)).getDay() + 6) % 7), left = W("a", day(n), half(on(0, 1)), { autoOff: on(-1, 9) });   // (a week before this one, held open by an Undo)
  assert.strictEqual(workoutStatus(W("a", day(-1), half(on(-1, 18))), day(0), ms(0, 12)), "unfinished"); assert.strictEqual(workoutStatus(W("b", day(0), half(on(0, 10))), day(0), ms(0, 12)), "going"); assert.strictEqual(workoutStatus(W("c", day(-1), [row("1", 4, 0)]), day(0)), "missed");
  const counted = (t) => { const a = attendance([t], day(0)); return Object.entries(a).filter(([k, v]) => typeof v === "number" && v).map(([k]) => k); };
  left.rows = half(on(n, 18)); left.autoOff = on(n, 20); assert.deepStrictEqual(counted(left), [], "an unfinished one of the weeks counted: in none of its numbers"); assert.ok(counted(W("m", day(n), [row("1", 4, 0)])).length > 0, "a missed one is");
  const c = maps.clients.get("c1"), text = (list) => { maps.trainings.clear(); for (const t of list) put(t); return Buffer.from(fns.buildReport("month", null, c).bytes).toString("latin1"); };
  const first = new Date(ms(0, 12)); first.setDate(1); const yes = fns.localIso(first) <= day(-1);   // (on the 1st yesterday is another month's)
  if (yes) { const s = text([W("a", day(-1), half(on(-1, 18)))]); assert.ok(s.includes("(Unfinished)") && !s.includes("(Not done)"), "Unfinished"); const m = text([W("b", day(-1), [row("1", 4, 0)])]); assert.ok(m.includes("(Not done)") && !m.includes("(Unfinished)"), "a missed one: Not done, as before"); }
  quiet();
});

// ---- with no signal (check round 2, C-5), and a finish tapped or taken back later (rounds 1, 2 and 4) ----
const laterBy = async (by, fn) => { const D = Date; globalThis.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + by); } static now() { return D.now() + by; } }; try { return await fn(); } finally { globalThis.Date = D; } };   // the same page, "by" later
const noSignal = (sb, session) => { sb.setFail({ times: 1e6, message: "Failed to fetch" }); sb.rpc = async () => ({ data: null, error: { message: "Failed to fetch", code: "" } }); if (session) sb.auth.getSession = async () => ({ data: { session: null }, error: { message: "Failed to fetch" } }); };   // nothing answers (session: not even the sign-in library)
const online = (sb, client) => { setup(client); app.set({ sb, backend: client ? fns.clientBackend : fns.cloudBackend, sessionEmail: client ? "alex@example.com" : "coach@example.com", offline: false }); maps.clients.get("c1").email = "alex@example.com"; };
const offOver = () => { quiet(); clearTimeout(app.get().syncTimer); app.set({ sb: null, backend: null, offline: false, offlineEntry: null, sessionEmail: "", signedIn: false, clientMode: false, myClientId: null, view: { name: "clients" } }); app.reset(); localStorage.clear(); };

// the signal back: a server that holds these workouts writes what the phone sends as its rules do, and notes it
const minute = (iso) => new Date(Math.round(Date.parse(iso) / 60e3) * 60e3).toISOString();
const phoneBack = (list) => {
  const sb = makeSupabase(), calls = [], srv = new Map(list.map((t) => [t.id, JSON.parse(JSON.stringify(t))])), of = (a) => srv.get(a.p_training), stamp = (at) => new Date(at).toISOString().replace("Z", "+00:00");
  sb.auth.getSession = async () => ({ data: { session: { user: { email: "alex@example.com" } } }, error: null }); sb.rpcs.client_set_missed = sb.rpcs.client_miss_training = async () => null;
  sb.rpcs.client_my_data = async () => JSON.parse(JSON.stringify({ clients: [{ id: "c1", data: { id: "c1", name: "Alex Moreno", unit: "lb", email: "alex@example.com" } }], trainings: [...srv.values()].map((t) => ({ id: t.id, data: t, updated_at: "2026-11-24T18:10:10.000Z" })) }));
  const late = (a, what) => { const t = of(a), from = Date.parse((t.completedBy === "auto" && t.autoAt) || t.completedAt || ""); if (from < Date.now() - 8 * 864e5) { calls.push("refused " + a.p_row); const e = new Error("too late"); e.code = "P0001"; throw e; } calls.push(what + a.p_row); };   // (client-log-set.sql and client-sets.sql: 7 days from a finish, and one for a change made with no signal)
  sb.rpcs.client_log_set = async (a) => { late(a, "sets "); const r = of(a).rows.find((x) => x.id === a.p_row); Object.assign(r, { weights: a.p_weights, repsDone: a.p_reps, setsDone: a.p_sets_done, done: a.p_done, logSeq: a.p_seq, loggedAt: stamp(Date.now() - (a.p_age || 0) * 1000), ...(a.p_edit_age != null ? { editedAt: stamp(Date.now() - a.p_edit_age * 1000) } : {}) }); return a.p_seq ?? null; };
  sb.rpcs.client_finish_training = async (a) => { const t = of(a); calls.push(a.p_finished ? ["finish", !!a.p_auto, minute(a.p_at)] : [a.p_resume ? "resume" : "undo"]); if (a.p_finished ? a.p_auto && t.completedAt : !t.completedAt) return null;
    const ra = Date.parse(t.resumedAt || ""); if (a.p_finished && t.wasDoneAt && !isNaN(ra) && !t.rows.some((r) => Date.parse(r.loggedAt) > ra || Date.parse(r.editedAt) > ra)) { Object.assign(t, { completedAt: t.wasDoneAt, completedBy: t.wasBy }); for (const f of ["resumedAt", "wasDoneAt", "wasBy"]) delete t[f]; return null; }   // (nothing changed since the Resume: the old finish back)
    if (a.p_finished) { Object.assign(t, { completedAt: a.p_at, completedBy: a.p_auto ? "auto" : "client", completedZone: { zone: a.p_zone, at: a.p_at }, ...(a.p_auto ? { autoAt: stamp(Date.now()) } : {}) }); for (const f of ["resumedAt", "wasDoneAt", "wasBy", "dayFrom"]) delete t[f]; } else { Object.assign(t, { wasDoneAt: t.completedAt, wasBy: t.completedBy, resumedAt: stamp(Date.now() - (a.p_age || 0) * 1000), completedAt: null }); delete t.completedBy; } return null; };
  sb.rpcs.client_set_finish_day = async (a) => { calls.push(["day", a.p_day]); const t = of(a); if (!t.completedAt) throw new Error("not finished"); Object.assign(t, { dayFrom: t.completedAt, completedAt: new Date(model.atOnDay(Date.parse(t.completedAt), a.p_day, a.p_zone)).toISOString(), date: a.p_day, dayPicked: true, dayMovedAt: stamp(Date.now()), dayMovedBy: "client" }); return null; };
  app.set({ sb, offline: false }); return { calls, srv, sb };
};
// syncs until nothing is left to send or to ask for, and what the phone says of that workout on the way
const untilQuiet = async (id, routine) => { const said = new Set(), look = () => said.add(workoutStatus(maps.trainings.get(id), day(0))); for (let k = 0; k < 4; k++) { await fns.syncDownNow(k || routine ? true : undefined); look(); for (const [key, h] of [...maps.timers]) if (key.startsWith("trainings/")) { clearTimeout(h); maps.timers.delete(key); } for (const key of [...maps.dirty.keys()]) if (key.startsWith("trainings/")) await fns.flushOne("trainings", key.slice(10)); look(); await tick(5); } clearTimeout(app.get().syncTimer); quiet(); return [...said]; };

test("a client's phone with no signal (check round 2, C-5): yesterday's workout with every set done is Finished there too, dated at its last set, though its sets still wait to be sent (it stood In progress, flashing, all the next day); one left half done stays Unfinished; with the signal back its sets go first, then the app finishes the server's copy, and the phone says Finished all along (check round 5, G-10)", async () => {
  for (const session of [true, false]) {
    const sb = makeSupabase(); online(sb, true); noSignal(sb, session);
    const t = put(W("whole", day(-1), [row("1", 2, 2, on(-1, 18)), row("2", 4, 4, on(-1, 18, 20))])), h = put(W("half", day(-1), half(on(-1, 18))));
    maps.pendingWeightRows.set("whole", new Set(["r1", "r2"])); fns.scheduleSave("trainings", "whole", 0); await settle();
    assert.ok(maps.dirty.has("trainings/whole"), "its sets wait on the phone");
    await fns.syncDownNow(true); quiet();
    assert.deepStrictEqual([t.completedAt, t.completedBy, !!t.autoAt, maps.pendingFinish.has("whole"), app.get().offline], [on(-1, 18, 20), "auto", true, false, true], session ? "no session to be had" : "the read failed");
    assert.deepStrictEqual([h.completedAt, workoutStatus(h, day(0))], [null, "unfinished"], "half done: Unfinished for its day, as with a signal (what is left of it may have been done on another device)");
    const { calls } = phoneBack([W("whole", day(-1), [row("1", 2, 0), row("2", 4, 0)]), JSON.parse(JSON.stringify(h))]), said = await untilQuiet("whole");
    assert.deepStrictEqual([calls, said], [["sets r1", "sets r2", ["finish", true, on(-1, 18, 20)]], ["finished"]], "the signal back");
    const w = maps.trainings.get("whole"); assert.deepStrictEqual([minute(w.completedAt), w.completedBy, w.offDone, maps.dirty.size, workoutStatus(maps.trainings.get("half"), day(0))], [on(-1, 18, 20), "auto", undefined, 0, "unfinished"]);
    offOver();
  }
});

test("what a phone with no signal finishes is its own picture alone, never sent (check round 5, G-10): with an exercise the coach added meanwhile, or the app's finish the coach took back, it is as the coach left it once the signal is back; a Resume still to be sent goes first, and the workout is filed on the day it was gone on with; a finish day the client picks on it is the client's word, and goes", async () => {
  const two = () => [row("1", 4, 4, on(-1, 18)), row("2", 4, 4, on(-1, 18, 20))], off = async (t) => { const sb = makeSupabase(); online(sb, true); noSignal(sb, true); app.set({ setsReady: true }); put(t); if (t.resumedAt) { maps.pendingFinish.add(t.id); maps.pendingWeightRows.set(t.id, new Set(["r2"])); fns.scheduleSave("trainings", t.id, 0); await settle(); } await fns.syncDownNow(true); quiet(); return t; };
  for (const [why, rows, extra, st] of [["an exercise added", [...two(), row("3", 3, 0)], {}, "unfinished"], ["the finish taken back", two(), { autoOff: on(0, 0, 5) }, "going"]]) {
    const t = await off(W("w", day(-1), two())); assert.deepStrictEqual([workoutStatus(t, day(0)), maps.dirty.size], ["finished", 0], why + ": Finished on the phone, nothing waiting to be sent");
    const { calls } = phoneBack([W("w", day(-1), rows, extra)]); await untilQuiet("w"); const w = maps.trainings.get("w"); assert.deepStrictEqual([calls, w.completedAt, w.rows.length, w.offDone, workoutStatus(w, day(0))], [[], null, rows.length, undefined, st], why); offOver();
  }
  { const was = on(-2, 10), last = minute(hrs(2)), r = await off(W("r", day(-2), [row("1", 4, 4, was), row("2", 4, 4, last, { editedAt: last })], { resumedAt: hrs(2.2), wasDoneAt: was, wasBy: "client" })); assert.strictEqual(r.completedAt, null, "Resume workout and the last set with no signal: it waits for the signal");
    const { calls } = phoneBack([W("r", day(-2), [row("1", 4, 4, was), row("2", 4, 2, was)], { completedAt: was, completedBy: "client" })]); await untilQuiet("r"); const w = maps.trainings.get("r"); assert.deepStrictEqual([calls, minute(w.completedAt), w.completedBy], [["sets r2", ["resume"], ["finish", true, last]], last, "auto"], "the set, the Resume, then the app's finish of it at that set (it stayed finished on its old day)"); offOver(); }
  { const m = await off(W("m", day(-1), two())); drawn(() => fns.moveFinishDay("m", day(-3))); assert.deepStrictEqual([fns.effDate(m), m.offDone], [day(-3), undefined]);
    const { calls } = phoneBack([W("m", day(-1), two())]); await untilQuiet("m"); const w = maps.trainings.get("m"); assert.deepStrictEqual([calls.map((c) => c.slice(0, 2)), calls[1][1], fns.effDate(w), maps.dirty.size], [[["finish", true], ["day", day(-3)]], day(-3), day(-3), 0], "the finish day picked"); offOver(); }
  // over midnight, one look with no answer; the next finds the server's copy the very one the phone read ten minutes before (its fingerprint) and reads nothing: the finish goes from there
  { const sb = makeSupabase(); online(sb, true); const night = new Date(); night.setHours(24, 0, 0, 0); const to = night - Date.now(), next = day(1), last = on(0, 18, 20), b = phoneBack([W("s", day(0), [row("1", 4, 4, on(0, 18)), row("2", 4, 4, last)])]), up = b.sb.auth.getSession, all = b.sb.rpcs.client_my_data; let full = 0; b.sb.rpcs.client_my_stamp = async () => "fp-1"; b.sb.rpcs.client_my_data = async () => { full++; return all(); };
    await laterBy(to - 3e5, async () => { await fns.syncDownNow(); await fns.syncDownNow(true); await fns.syncDownNow(true); }); quiet(); assert.deepStrictEqual([full, maps.trainings.get("s").completedAt], [2, null], "five minutes before midnight");
    await laterBy(to + 3e5, async () => { b.sb.auth.getSession = async () => ({ data: { session: null }, error: null }); await fns.syncDownNow(true); assert.deepStrictEqual([workoutStatus(maps.trainings.get("s"), next), maps.dirty.size, b.calls], ["finished", 0, []], "five after it, no answer"); b.sb.auth.getSession = up;
      await fns.syncDownNow(true); assert.deepStrictEqual([full, maps.pendingFinish.has("s"), maps.trainings.get("s").offDone], [2, true, undefined], "the server's again"); await untilQuiet("s", true); assert.deepStrictEqual([b.calls, workoutStatus(maps.trainings.get("s"), next)], [[["finish", true, last]], "finished"], "sent, once"); }); offOver(); }
});

test("Resume workout and a set logged with no signal, on a workout finished with a tap over a week after it was trained (its finish is dated on that day): the set is kept (check round 5, G-26: the phone's sets go before its Resume, so the server still held the old finish, refused them as too late, and they were gone from the phone too); so it is finished again meanwhile, with an extra set, or with the old finish back on the server; what was not logged after a Resume stays refused", async () => {
  for (const f of ["client-log-set.sql", "client-sets.sql"]) assert.ok(fs.readFileSync(path.join(here, "..", "supabase", f), "utf8").includes("raise exception 'too late'"), f + ": the words the phone looks for");
  const old = on(-9, 17), d = day(-9), again = hrs(0.6), last = minute(hrs(0.4)), re = { resumedAt: again, wasDoneAt: old, wasBy: "client" }, there = () => W("l", d, [row("1", 4, 4, old), row("2", 4, 1, old)], { completedAt: old, completedBy: "client" });
  const send = async (extra, two = row("2", 4, 2, last, { editedAt: last }), pending = true) => {
    const sb = makeSupabase(); online(sb, true); noSignal(sb, true); app.set({ setsReady: true, setsMissing: false }); put(W("l", d, [row("1", 4, 4, old), two], extra)); if (pending) maps.pendingFinish.add("l"); maps.pendingWeightRows.set("l", new Set(["r2"])); fns.scheduleSave("trainings", "l", 0); await settle();
    const b = phoneBack([there()]); b.sb.rpcs.client_row_sets = async (a) => { if (!a.p_training) { const e = new Error("missing argument"); e.code = "P0001"; throw e; } if (Date.parse(b.srv.get("l").completedAt || "") < Date.now() - 8 * 864e5) { b.calls.push("refused count " + a.p_row); const e = new Error("too late"); e.code = "P0001"; throw e; } b.calls.push("count " + a.p_row); Object.assign(b.srv.get("l").rows[1], { sets: a.p_sets, extra: a.p_extra }); return null; };
    await untilQuiet("l"); const w = maps.trainings.get("l"), s = b.srv.get("l"), out = [b.calls, w.rows[1].setsDone, s.rows[1].setsDone, s.completedAt ? minute(s.completedAt) : null, maps.dirty.size]; assert.strictEqual(w.rows[1].sets, s.rows[1].sets); offOver(); return out;
  };
  assert.deepStrictEqual(await send(re), [["refused r2", ["resume"], "sets r2"], 2, 2, null, 0], "resumed, one more set");
  assert.deepStrictEqual(await send({ completedAt: last, completedBy: "client" }), [["refused r2", ["resume"], "sets r2", ["finish", false, last]], 2, 2, last, 0], "and finished again before the signal is back: that finish, at that set");
  assert.deepStrictEqual(await send({ completedAt: last, completedBy: "auto", offDone: true }, row("2", 4, 4, last, { editedAt: last }), false), [["refused r2", ["resume"], "sets r2"], 4, 4, null, 0], "its Resume had landed, every set done and shown as Finished on this phone alone, still with no signal (G-28: refused for good)");
  assert.deepStrictEqual(await send(re, undefined, false), [["refused r2", ["resume"], "sets r2"], 2, 2, null, 0], "its Resume had landed, and the old finish has come back on the server meanwhile");
  assert.deepStrictEqual(await send(re, row("2", 5, 5, last, { extra: 1, setsDirty: true, editedAt: last })), [["refused count r2", ["resume"], "count r2", "sets r2"], 5, 5, null, 0], "with a set of the client's own added");
  assert.deepStrictEqual(await send({}, row("2", 4, 4, last), false), [["refused r2", ["resume"], "sets r2"], 4, 4, null, 0], "trained on today with no signal, never resumed, while the coach finished it, dated on the day of the older sets (G-29: today's sets were lost)");
  assert.deepStrictEqual(await send({}, row("2", 4, 4, on(-8, 18)), false), [["refused r2"], 1, 1, minute(old), 0], "the same with sets of over a week ago: refused, as ever");
  assert.deepStrictEqual(await send({ completedAt: old, completedBy: "client" }, row("2", 4, 2, last), false), [["refused r2"], 1, 1, minute(old), 0], "a correction over a week after the finish: refused, as ever");
  assert.deepStrictEqual(await send({ completedAt: on(-9, 18), completedBy: "client" }, row("2", 4, 2, on(-9, 18))), [["refused r2", ["finish", false, on(-9, 18)]], 1, 1, on(-9, 18), 0], "sets of nine days ago from a phone that never knew of the finish: refused, as ever");
});

test("its waiting sets once in, the sync that lets that finish go is asked for at once, not at the next minute's tick; for any other workout none is", async () => {
  for (const [id, want] of [["whole", true], ["half", false]]) {
    const sb = makeSupabase(); online(sb, true); noSignal(sb, true); const rows = [row("1", 4, 4, on(-1, 18)), row("2", 4, want ? 4 : 2, on(-1, 18, 20))]; put(W(id, day(-1), rows)); maps.pendingWeightRows.set(id, new Set(["r2"])); fns.scheduleSave("trainings", id, 0); await settle(); await fns.syncDownNow(true); assert.strictEqual(!!maps.trainings.get(id).offDone, want, id);
    phoneBack([W(id, day(-1), [rows[0], { ...rows[1], setsDone: 1 }])]); for (const h of maps.timers.values()) clearTimeout(h); maps.timers.clear(); clearTimeout(app.get().syncTimer); app.set({ offline: false, syncTimer: null }); await fns.flushOne("trainings", id); assert.deepStrictEqual([maps.dirty.size, !!app.get().syncTimer], [0, want], id); clearTimeout(app.get().syncTimer); offOver();
  }
});

test("trained whole with no signal, the app closed, opened with one the next morning: its sets once in, the sync that finishes it is asked for at once, in the client's app and in the coach's (check round 5, H-4: it stood In progress, flashing, until the next minute's sync); for one with sets missing, one of today or one finished none is", async () => {
  const two = (at, n = 4) => [row("1", 4, 4, at), row("2", 4, n, at)];
  for (const client of [true, false]) for (const [id, n, rows, extra, want] of [["due", -1, two(on(-1, 18)), {}, true], ["half", -1, two(on(-1, 18), 2), {}, false], ["now", 0, two(hrs(0.05)), {}, false], ["over", -1, two(on(-1, 18)), { completedAt: on(-1, 18), completedBy: "client" }, false]]) {
    const sb = makeSupabase(); online(sb, client); put(W(id, day(n), rows, extra)); if (client) { phoneBack([W(id, day(n), [rows[0], { ...rows[1], setsDone: 1 }], extra)]); maps.pendingWeightRows.set(id, new Set(["r2"])); }
    maps.dirty.set("trainings/" + id, 1); clearTimeout(app.get().syncTimer); app.set({ syncTimer: null }); await fns.flushOne("trainings", id); assert.deepStrictEqual([maps.dirty.size, !!app.get().syncTimer], [0, want], id + (client ? ", the client's app" : ", the coach's")); clearTimeout(app.get().syncTimer); offOver();
  }
});

test("the client's app opened with no signal the morning after shows it Finished at once (check round 2, C-5); the coach's app with no signal finishes nothing", async () => {
  const sb = makeSupabase(); sb.tables.trainers = new Map(); offOver();
  const me = { id: "c1", name: "Alex Moreno", unit: "lb", email: "alex@example.com", choices: { zone: { state: "deny", at: "2026-11-10T16:00:00.000Z" } } }, now = new Date(Date.now() - 1000).toISOString();
  sb.auth.getSession = async () => ({ data: { session: { user: { email: "alex@example.com" } } }, error: null });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: "c1", data: JSON.parse(JSON.stringify(me)) }], trainings: [{ id: "w", data: W("w", day(0), [row("1", 4, 4, now)]), updated_at: "2026-11-24T18:10:10.000Z" }] });
  const open = async () => { globalThis.supabase = { createClient: () => sb }; try { await fns.boot(); await settle(); } finally { delete globalThis.supabase; } };
  await open(); assert.deepStrictEqual([app.get().clientMode, maps.trainings.has("w"), maps.trainings.get("w").completedAt], [true, true, null], "in the evening: every set done, Finish not tapped");
  const keep = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)]); offOver(); fns.leaveSettings(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v);   // the app closed: only what the phone keeps is left
  noSignal(sb, true);
  await laterBy(864e5, async () => { await open(); const t = maps.trainings.get("w"); assert.deepStrictEqual([t && t.completedAt, t && t.completedBy, app.get().offline], [now, "auto", true], "the next day, with no signal"); });
  offOver();
  const sc = makeSupabase(); online(sc, false); noSignal(sc, false); const c = put(W("c", day(-1), [row("1", 4, 4, on(-1, 18))])); await fns.syncDownNow(true); quiet();
  assert.deepStrictEqual([c.completedAt, app.get().offline], [null, true], "the coach's app: the client's phone may hold more"); offOver();
});

test("with no signal the page turns to the new day at the next try, in both apps (check round 2, C-5: yesterday's cards stayed, In progress flashing, until a tap); the same day it is not drawn anew each minute", async () => {
  for (const [client, session] of [[true, true], [true, false], [false, true], [false, false]]) {
    const sb = makeSupabase(); online(sb, client); noSignal(sb, session); put(W("go", day(0), half(new Date().toISOString())));
    await drawing(async (got) => {
      fns.render(); assert.deepStrictEqual([tids(got.todayList), tids(got.partList)], [["go"], []], "In progress on Today");
      if (!client || session) { got.todayList.length = 0; await fns.syncDownNow(true); assert.deepStrictEqual(tids(got.todayList), [], "the same day: nothing drawn"); }   // (the client's failed read draws the device copy each time, as ever)
      await laterBy(864e5, () => fns.syncDownNow(true)); assert.deepStrictEqual([tids(got.todayList), tids(got.partList)], [[], ["go"]], (client ? "the client's app" : "the coach's") + (session ? ", no session" : ", the read failed") + ", the next day: Unfinished");
    });
    offOver();
  }
});

function drawn(fn) {                                                  // a workout's page drawn with its cards, as extra-sets-v395.test.js (the shared stand-in has no chips for a card's boxes)
  const make = document.createElement, chip = (sel) => (sel === ".chip" ? make("div") : null);
  document.createElement = (tag) => { const e = make(tag); e.closest = chip; e.querySelector = () => { const c = make("input"); c.closest = chip; c.after = () => {}; return c; }; e.querySelectorAll = (sel) => (sel === ".specs .chip" ? [make("div"), make("div")] : []); return e; };
  try { return fn(); } finally { document.createElement = make; }
}
const hrs = (h) => new Date(Date.now() - h * 3600e3).toISOString();   // h hours ago
const inLA = (iso) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));   // (a notification's mark carries Los Angeles's day)
const early = (iso) => [inLA(iso), fns.localIso(new Date(iso))].sort()[0];   // the day a notification stands at: that moment's in Los Angeles, never later than here (in Asia it is the day before)
const mk = (id, iso) => { const t = maps.trainings.get(id); return "part/" + id + "@" + (t.completedAt ? inLA(iso) : [inLA(iso), String(t.date)].sort()[1]) + "/" + iso; };   // one that names its moment too

test("an Unfinished notification the coach had not cleared stays when the client resumes the workout on a later day, logs a set, leaves, and the phone finishes it an hour on (check round 2, Q-1: it went by itself), or puts one number right (check round 5, G-6); cleared, or its finish read, it stays away; every set done, or sets a day apart: none", () => laterBy(10 * 864e5, () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.mark), last = hrs(3), was = hrs(3 + 72), dayOf = (iso) => fns.localIso(new Date(iso));
  const rows = (n) => [row("1", 2, 2, was), row("2", 4, 4, was), row("3", 4, n, last, { editedAt: last })], put1 = (r, extra = {}) => put(W("q", dayOf(was), r, { completedAt: last, completedBy: "auto", autoAt: hrs(2), ...extra }));
  put1(rows(3)); const mark = mk("q", last); assert.deepStrictEqual(news(), [mark], "left three days before, it stood Unfinished in between, and nobody had cleared it");
  fns.clearUnread(c); assert.deepStrictEqual([news(), c.seenOther], [[], [mark]], "cleared"); fns.markOthersSeen(c, []); assert.deepStrictEqual(news(), [], "for good");
  c.seenOther = ["part/q@" + inLA(was)]; assert.deepStrictEqual(news(), [], "cleared while it stood there, before the client went on with it"); fns.markOthersSeen(c, []); assert.deepStrictEqual([news(), c.seenOther], [[], ["part/q@" + inLA(was)]], "and that is remembered whatever else is read");
  c.seenOther = []; c.seenFinished = ["q"]; assert.deepStrictEqual(news(), [], "an earlier finish of it read: no news"); delete c.seenFinished;
  put1([row("1", 2, 2, was), row("2", 4, 4, was), row("3", 4, 2, was, { editedAt: last })]); assert.deepStrictEqual(news(), [mark], "a number put right, no new set");
  put1(rows(4)); assert.deepStrictEqual(news(), [], "every set done now");
  put1([row("1", 2, 2, hrs(3 + 24)), row("2", 4, 4, hrs(3 + 24)), row("3", 4, 3, last, { editedAt: last })]); assert.deepStrictEqual(news(), [], "the day after: it never stood Unfinished a whole day");
  put1(rows(3), { completedBy: "client", autoAt: undefined }); assert.deepStrictEqual([news(), fns.clientNews(c).workouts.map((t) => t.id)], [[], ["q"]], "finished by the client: the Finished news");
  quiet();
}));

test("that notification stays where it stood, at the day the workout was left on that first time (check round 5, G-4: it moved to 11:59 PM of the day it was resumed on), after a second Resume the next day too (G-6)", () => laterBy(10 * 864e5, () => {
  setup(false); const c = maps.clients.get("c1"), others = () => fns.clientNews(c).others.map((o) => [o.mark, fns.localIso(new Date(o.at))]), first = hrs(3 + 24 + 72), then = hrs(3 + 24), last = hrs(3), q = put(W("q", inLA(first), [row("1", 4, 4, first), row("2", 4, 2, first)], { completedBy: "auto" }));
  const fin = (r, at) => { q.rows.push(r); Object.assign(q, { completedAt: at, autoAt: new Date(Date.parse(at) + 3600e3).toISOString() }); };
  fin(row("3", 4, 1, then, { editedAt: then }), then); assert.deepStrictEqual(others(), [[mk("q", then), inLA(first)]], "resumed once");
  fin(row("4", 4, 1, last, { editedAt: last }), last); assert.deepStrictEqual(others(), [[mk("q", last), inLA(first)]], "and again the day after: it went for good");
  c.seenOther = ["part/q@" + inLA(then) + "/" + then]; assert.deepStrictEqual(others(), [], "cleared after the first: read"); quiet();
}));

test("that notification cleared on the very day the client went on with the workout, who goes on with it once more that evening and leaves it: that is news the next day (check round 5, G-18: its mark named that day, still going on); left alone, or its finish taken back by the coach, none", async () => {
  const sat = on(7, 17), nine = on(9, 9, 5), auto = on(9, 10, 5), clear = ms(9, 10, 20), again = on(9, 17), five = on(9, 17, 5), next = ms(10, 10), d7 = day(7); let c = null; const news = () => fns.clientNews(c).others.map((o) => [o.k, o.mark.split("@")[1], fns.localIso(new Date(o.at))]);
  const seed = () => laterBy(clear - Date.now(), () => { setup(false); c = maps.clients.get("c1"); const t = put(W("q", d7, [row("1", 4, 3, sat), row("2", 4, 1, nine, { editedAt: nine })], { completedAt: nine, completedBy: "auto", autoAt: auto })); assert.deepStrictEqual(news(), [["part", mk("q", nine).split("@")[1], early(sat)]]); fns.clearUnread(c); assert.deepStrictEqual([news(), c.seenOther], [[], [mk("q", nine)]]); return t; });
  let t = await seed(); await laterBy(next - Date.now(), () => assert.deepStrictEqual(news(), [], "left alone")); Object.assign(t.rows[1], { setsDone: 2, loggedAt: five, editedAt: five }); Object.assign(t, { completedAt: null, resumedAt: again, wasDoneAt: nine, wasBy: "auto", wasAutoAt: t.autoAt }); delete t.completedBy; delete t.autoAt;
  await laterBy(next - Date.now(), () => assert.deepStrictEqual([fns.todoState(t), news().length], ["part", 1], "gone on with that evening and left"));
  t = await seed(); await laterBy(clear + 6e5 - Date.now(), () => { app.set({ view: { name: "training", id: "q" } }); drawn(() => fns.setFinished(false)); app.set({ view: { name: "client", id: "c1" } }); assert.strictEqual(t.completedAt, null); });
  await laterBy(next - Date.now(), () => assert.deepStrictEqual([fns.todoState(t), news()], ["part", []], "the coach's own Undo of it, read before")); quiet();
});

test("a finish the coach had read stays read whatever is read after it (check round 5, G-5: the app finished the workout after a Resume, the coach cleared another finish, and an old \"Unfinished\" came up; older: a device of the coach's still behind let go of what the phone had read), until the coach's own Undo of it: the client's next finish is news", () => laterBy(10 * 864e5, () => {
  setup(false); const c = maps.clients.get("c1"), news = () => { const n = fns.clientNews(c); return [n.others.map((o) => o.mark), n.workouts.map((t) => t.id)]; }, was = hrs(3 + 72), last = hrs(3), done = (id, h) => put(W(id, day(0), [row("1", 4, 4, hrs(h))], { completedAt: hrs(h), completedBy: "client" }));
  put(W("q", day(0), [row("1", 4, 4, was), row("2", 4, 2, was), row("3", 4, 1, last, { editedAt: last })], { completedAt: last, completedBy: "auto", autoAt: hrs(2) })); const p = put(W("p", day(0), [row("1", 4, 0)]));
  c.seenFinished = ["q", "p", "new"]; done("a", 1); assert.deepStrictEqual(news(), [[], ["a"]]);   // p's finish and a workout made on the phone, both read there, not known here yet
  fns.markWorkoutsSeen(c); assert.deepStrictEqual([news(), c.seenFinished], [[[], []], ["q", "p", "new", "a"]], "another one read");
  Object.assign(p, { rows: [row("1", 4, 4, hrs(1))], completedAt: hrs(1), completedBy: "client" }); assert.deepStrictEqual(news(), [[], []], "its look in: read on the phone");
  const back = (resume) => { app.set({ view: { name: "training", id: "p" } }); drawn(() => fns.setFinished(false, resume)); app.set({ view: { name: "client", id: "c1" } }); }, again = () => Object.assign(p, { completedAt: hrs(0.1), completedBy: "client" });
  back(true); again(); assert.deepStrictEqual(news()[1], [], "resumed and finished again: no second news, as since v395"); for (const k of ["resumedAt", "wasDoneAt", "wasBy", "wasZone", "wasAutoAt"]) delete p[k];
  back(false); assert.deepStrictEqual(c.seenFinished, ["q", "new", "a"]); again(); assert.deepStrictEqual(news()[1], ["p"], "the coach's own Undo: the next finish is news");
  c.seenFinished = Array.from({ length: 150 }, (_, k) => "gone" + k); fns.markWorkoutsSeen(c, ["p"]); assert.deepStrictEqual([c.seenFinished.length, c.seenFinished[0], c.seenFinished[100]], [101, "gone50", "p"], "of workouts no longer here, the last 100"); quiet();
}));

test("a finish the coach read says nothing of a leaving after it (check round 5, G-12): read, then the workout gone on with twice and left each time, its uncleared Unfinished notification stays (it went for good at the second Resume), for one finished whole that the coach had added an exercise to since as well; a finish read after that leaving hides it; the marks of finishes read go after 30 days", () => laterBy(10 * 864e5, () => {
  const c0 = () => maps.clients.get("c1"), news = () => fns.clientNews(c0()).others.map((o) => [o.mark, fns.localIso(new Date(o.at))]), first = hrs(3 + 96), then = hrs(3 + 48), last = hrs(3), plus = (iso, h) => new Date(Date.parse(iso) + h * 3600e3).toISOString();
  for (const [why, rows] of [["sets missing", [row("1", 4, 4, first), row("2", 4, 2, first)]], ["every set done", [row("1", 4, 4, first), row("2", 4, 4, first)]]]) {
    setup(false); const c = c0(), q = put(W("q", inLA(first), rows, { completedAt: first, completedBy: "client" })); assert.deepStrictEqual(fns.clientNews(c).workouts.map((t) => t.id), ["q"], why); fns.markWorkoutsSeen(c); assert.deepStrictEqual([c.seenFinished, c.seenOther], [["q"], ["done/q@" + first]], why + ": read, by its moment");
    const go = (label, at, by) => { q.rows.push(row(label, 4, 1, at, { editedAt: at })); Object.assign(q, { completedAt: at, completedBy: "auto", autoAt: plus(at, by) }); };
    go("3", then, 40); assert.deepStrictEqual(news(), [["part/q@" + inLA(then), early(then)]], why + ": gone on with two days later, left over two nights");
    go("4", last, 1); assert.deepStrictEqual(news(), [[mk("q", last), inLA(then)]], why + ": and again two days after that, the phone finishing it an hour on: still where it stood");
    fns.markOthersSeen(c, ["done/q@" + plus(then, 1)]); assert.deepStrictEqual(news(), [], why + ": a finish made after that leaving, read: it is read too"); quiet();
  }
  setup(false); const c = c0(), old = hrs(31 * 24), t = put(W("o", inLA(old), half(old), { completedAt: old, completedBy: "client" })), u = put(W("u", inLA(first), half(first), { completedAt: first, completedBy: "client" })); c.seenFinished = ["o"]; c.seenOther = ["done/o@" + old]; fns.markWorkoutsSeen(c);
  assert.deepStrictEqual([c.seenFinished, c.seenOther, t.id + u.id], [["o", "u"], ["done/u@" + first], "ou"], "a month on the mark goes, the finish stays read"); quiet();
}));

test("one resumed after a while and finished whole by the phone, opened by the coach days later, who adds an exercise: no news of it as left unfinished (check round 5, G-14: \"Unfinished\" of the first day came up at once)", () => laterBy(10 * 864e5, () => {
  setup(false); const c = maps.clients.get("c1"), first = hrs(60 + 48), last = hrs(60), q = put(W("q", fns.localIso(new Date(first)), [row("1", 4, 4, first), row("2", 4, 4, last, { editedAt: last })], { completedAt: last, completedBy: "auto", autoAt: hrs(59) })), news = () => fns.clientNews(c).others.map((o) => o.mark);
  assert.deepStrictEqual(news(), []); try { fns.go({ name: "training", id: "q" }); } catch (_) {} app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); assert.deepStrictEqual(c.seenOther, [mk("q", last)]);
  q.rows.push(row("9", 3, 0)); assert.deepStrictEqual([model.leftBefore(q), news()], [[Date.parse(first), ""], []]); quiet();
}));

test("a finish taken back on one of the coach's devices while the other, behind, still listed it and cleared it there: unread again at the next look, so the client's next finish is news on both (check round 5, older); after the client's own Resume it stays read, as since v395, by the moment of the new finish", () => {
  setup(false); const c = maps.clients.get("c1"), done = () => fns.clientNews(c).workouts.map((t) => t.id), look = () => { maps.dirty.clear(); fns.autoFinishPass(); const sent = maps.dirty.has("clients/c1"); quiet(); return sent; };
  const p = put(W("p", day(0), half(hrs(3)), { autoOff: hrs(1) })), r = put(W("r", day(0), half(hrs(3)), { resumedAt: hrs(0.5), wasDoneAt: hrs(3), wasBy: "client" })); c.seenFinished = ["p", "r"]; c.seenOther = ["done/p@" + hrs(3), "done/r@" + r.wasDoneAt];
  assert.deepStrictEqual([look(), c.seenFinished, look()], [true, ["r"], false], "the coach's Undo, made on the phone: unread, once"); Object.assign(p, { completedAt: hrs(0.1), completedBy: "client" }); assert.deepStrictEqual(done(), ["p"], "the client's next finish");
  const again = hrs(0.2); Object.assign(r, { completedAt: again, completedBy: "client" }); for (const f of ["resumedAt", "wasDoneAt", "wasBy"]) delete r[f]; assert.deepStrictEqual([look(), c.seenFinished, c.seenOther.filter((m) => m.startsWith("done/r@")).slice(-1), look()], [true, ["r"], ["done/r@" + again], false], "the client's own Resume, finished again: read as of that finish, once"); assert.deepStrictEqual(done(), ["p"]);
  setup(true); const k = maps.clients.get("c1"); k.seenFinished = ["p"]; put(W("p", day(0), half(hrs(3)), { autoOff: hrs(1) })); fns.autoFinishPass(); assert.deepStrictEqual(k.seenFinished, ["p"], "the client's app writes nothing of the coach's"); quiet();
});

test("gone on with on three days in a row and finished each time, or only a number put right on the day between: it was never left for a whole day, no news of it as left unfinished (check round 5, G-15); with a whole day between, it is, by the last day before that one; with no set left done, never (G-16: \"0 of 3 sets\")", () => {
  const D = [5, 6, 7, 8, 9].map((n) => on(n, 17)), d = [5, 6, 7, 8, 9].map(day); return laterBy(10 * 864e5, () => {
    setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => [o.k, fns.localIso(new Date(o.at))]), at = (n, extra) => ({ loggedAt: D[n], ...extra }), re = (n) => at(n, { editedAt: D[n] });
    const fin = (rows, id = "q") => put(W(id, d[0], rows, { completedAt: D[4], completedBy: "auto", autoAt: new Date(Date.parse(D[4]) + 36e5).toISOString() }));
    const t = (...rows) => [model.leftBefore(fin(rows.map((x, k) => row(String(k + 1), 4, k ? 1 : 4, null, x)))), news()];
    assert.deepStrictEqual(t(at(2), re(3), re(4)), [null, []], "a set on each of three days"); assert.deepStrictEqual(t(at(2), at(2, { editedAt: D[3] }), re(4)), [null, []], "on the day between a number put right, no new set");
    assert.deepStrictEqual(t(at(2), re(4)), [[Date.parse(D[2]), ""], [["part", early(D[2])]]], "nothing on the day between"); assert.deepStrictEqual(t(at(0), re(1), re(4)), [[Date.parse(D[1]), ""], [["part", early(D[1])]]], "left twice: the last day before the whole one");
    fin([row("1", 3, 0, null, { loggedAt: D[2], editedAt: D[4] })]); assert.deepStrictEqual([model.leftBefore(maps.trainings.get("q")), news()], [null, []], "its sets all taken back"); quiet();
  });
});

test("one gone on with and finished whole by the app on the very day it was trained on, opened by the coach, who adds an exercise, then gone on with again and left that same day: that is news (check round 5, G-17: the mark of its opening named the day, still going on); the exercise added alone, or done two days on, is none", async () => {
  const nine = on(9, 9, 5), auto = on(9, 10, 5), again = on(9, 11, 20), left = on(9, 11, 23), seen = ms(9, 10, 15), next = ms(10, 10), first = on(7, 17), d9 = day(9), d7 = day(7), late = on(11, 8, 5), after = ms(11, 9, 30); let c = null;
  const news = () => fns.clientNews(c).others.map((o) => o.k + "/" + o.t.id), open = (id) => { try { fns.go({ name: "training", id }); } catch (_) {} app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); }, back = (t) => { Object.assign(t, { completedAt: null, resumedAt: again, wasDoneAt: t.completedAt, wasBy: "auto", wasAutoAt: t.autoAt }); delete t.completedBy; delete t.autoAt; };
  for (const [why, d0, r0] of [["trained that day and the day before", d9, on(8, 17)], ["left on a day two before", d7, first]]) {
    await laterBy(seen - Date.now(), () => { setup(false); c = maps.clients.get("c1"); put(W("a", d0, [row("1", 3, 3, r0), row("2", 3, 3, nine, { editedAt: nine })], { completedAt: nine, completedBy: "auto", autoAt: auto })); open("a"); assert.deepStrictEqual([c.seenOther, news()], [[mk("a", nine)], []], why); });
    const t = maps.trainings.get("a"); t.rows.push(row("3", 2, 0)); await laterBy(next - Date.now(), () => assert.deepStrictEqual(news(), [], why + ": the exercise added alone")); Object.assign(t.rows[2], { setsDone: 1, loggedAt: left, editedAt: left }); back(t);
    await laterBy(next - Date.now(), () => assert.deepStrictEqual([fns.todoState(t), news()], ["part", ["part/a"]], why + ": resumed, half of it done and left"));
  }
  await laterBy(ms(10, 12) - Date.now(), () => { setup(false); c = maps.clients.get("c1"); put(W("b", d9, [row("1", 3, 3, new Date(Date.parse(nine) + 700).toISOString())], { completedAt: nine, completedBy: "auto", autoAt: on(10, 9) })); open("b"); });
  const u = maps.trainings.get("b"); u.rows.push(row("2", 2, 1, late, { editedAt: late })); Object.assign(u, { completedAt: late, autoAt: new Date(Date.parse(late) + 36e5 + 6e4).toISOString() });
  await laterBy(after - Date.now(), () => { assert.deepStrictEqual([model.leftBefore(u) != null, news()], [true, []], "done two days on, half of it: it was whole when it was left (its last set stamped by the server a moment after the finish)"); c.seenOther = []; assert.deepStrictEqual(news(), ["part/b"], "(the mark is what says so)"); }); quiet();
});

test("a finish day picked by hand, by the client or the coach, then Resume workout and one more set, the phone finishing it an hour on: no news of it as left unfinished (check round 5, G-13: the days between were the change of the day alone); truly left after that Resume, it is, by the day it was left on, before the app finishes it and after", () => laterBy(10 * 864e5, () => {
  const back = fns.localIso(new Date(Date.parse(hrs(72)))), onBack = (iso) => new Date(model.atOnDay(Date.parse(iso), back, "")).toISOString();
  for (const by of ["client", undefined]) {
    setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.mark), rows = (at) => [...half(hrs(6)), row("4", 4, 1, at, { editedAt: at })], picked = (moved) => ({ dayPicked: true, dayMovedAt: moved, ...(by ? { dayMovedBy: by } : {}) });
    const p = put(W("p", back, rows(hrs(3.1)), { completedAt: onBack(hrs(3.1)), completedBy: "auto", autoAt: hrs(2.1), ...picked(hrs(5.5)) })); c.seenOther = ["day/p@" + p.dayMovedAt];
    assert.deepStrictEqual([fns.effDate(p), model.wasPart(p), model.leftBefore(p), model.leftAt(p), news()], [back, false, null, Date.parse(p.rows[3].editedAt), []], "the day changed by " + (by || "the coach"));
    p.rows.splice(0, 3, ...half(hrs(6 + 48))); p.dayMovedAt = hrs(5.4); c.seenOther = ["day/p@" + p.dayMovedAt]; assert.deepStrictEqual([model.leftBefore(p), news()], [null, []], "left two days before, finished by the app, and the day picked since: that finish was " + (by || "the coach") + "'s, and nothing of it comes back");
    const left = hrs(50), was = hrs(53), o = put(W("p", back, [...half(was), row("4", 4, 1, left, { editedAt: left })], { resumedAt: hrs(51), wasDoneAt: onBack(was), wasBy: "client", ...picked(hrs(52)) })); c.seenOther = ["day/p@" + o.dayMovedAt];
    const mark = "part/p@" + inLA(left); assert.deepStrictEqual([workoutStatus(o, fns.today()), news()], ["unfinished", [mark]], "resumed after it and left for two days");
    Object.assign(o, { completedAt: onBack(left), completedBy: "auto", autoAt: hrs(2) }); for (const f of ["resumedAt", "wasDoneAt", "wasBy"]) delete o[f]; assert.deepStrictEqual([model.wasPart(o), news()], [true, [mark]], "the same once the phone has finished it"); quiet();
  }
}));

test("a set the coach completes days later in a workout the app finished, its finish day changed by the client before: no news of it as left unfinished (check round 5, G-19: that set's own time was taken for the day the client left it on, and \"Unfinished\" of the week before came up at once); nor with no day changed", () => laterBy(10 * 864e5, () => {
  const back = fns.localIso(new Date(Date.parse(hrs(106)))), onBack = (iso) => new Date(model.atOnDay(Date.parse(iso), back, "")).toISOString();
  for (const picked of [true, false]) {
    setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k), moved = hrs(80.5), last = hrs(80);
    const p = put(W("p", picked ? back : inLA(last), [row("1", 2, 2, hrs(82)), row("2", 2, 1, hrs(82)), row("3", 2, 1, last, { editedAt: last }), row("4", 2, 0)], { completedAt: picked ? onBack(last) : last, completedBy: "auto", autoAt: hrs(79), ...(picked ? { dayPicked: true, dayMovedAt: moved, dayMovedBy: "client" } : {}) })); c.seenOther = ["day/p@" + moved];
    assert.deepStrictEqual([news(), model.leftAt(p)], [[], Date.parse(last)], "gone on with within two hours, finished by the phone an hour later");
    Object.assign(p.rows[3], { setsDone: 1, loggedAt: hrs(2) }); assert.deepStrictEqual([news(), model.leftAt(p), model.lastChangeAt(p)], [[], Date.parse(last), Date.parse(p.rows[3].loggedAt)], picked ? "the day changed" : "no day changed"); quiet();
  }
}));

test("the day somebody picked for a finish goes with that finish (check round 4, older since v395): after the coach's Undo the client's next finish is no news as \"changed the finish day\", and a Resume of it is dated at its own last change; the marks a server or an older version kept say nothing either", () => {
  const MARKS = ["dayPicked", "dayMovedAt", "dayMovedBy"], kept = (t) => MARKS.filter((k) => k in t), moved = (by) => ({ completedAt: hrs(80), completedBy: "client", dayPicked: true, dayMovedAt: hrs(76), dayMovedBy: by, dayFrom: hrs(78) });
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k), t = put(W("m", day(-3), half(hrs(80)), moved("client")));
  assert.deepStrictEqual(news(), ["day"], "a finish day the client changed"); app.set({ view: { name: "training", id: "m" } }); drawn(() => fns.setFinished(false)); assert.deepStrictEqual([t.completedAt, kept(t)], [null, []], "the coach's Undo takes the finish and its day");
  Object.assign(t, moved("client"), { completedAt: hrs(2) }); delete t.dayFrom; assert.deepStrictEqual(news(), [], "finished anew since, the old marks still on the record: no news");
  Object.assign(t, { completedAt: hrs(76.5) }); assert.deepStrictEqual(news(), ["day"], "the finish it was picked for: news still");
  setup(true); const u = put(W("n", day(0), half(hrs(1)), { ...moved("client"), completedAt: null })); app.set({ view: { name: "training", id: "n" } }); drawn(() => fns.setFinished(true)); assert.deepStrictEqual([!!u.completedAt, kept(u)], [true, []], "the client's new finish: none of the old one's");
  const v = put(W("o", day(0), half(hrs(30)), { ...moved("client"), completedAt: hrs(20), dayMovedAt: hrs(19), dayFrom: hrs(20) })); app.set({ view: { name: "training", id: "o" } }); drawn(() => fns.setFinished(false, true)); drawn(() => fns.setFinished(true)); assert.deepStrictEqual(kept(v), MARKS, "Resume and the same finish again keep the day picked for it");
  const r = (movedAt) => new Date(model.resumedFinishAt({ resumedAt: "2026-12-26T10:00:00Z", wasDoneAt: "2026-12-25T09:00:00Z", wasZone: { zone: "America/Los_Angeles", at: "2026-12-25T09:00:00Z" }, dayPicked: true, dayMovedAt: movedAt, rows: [{ editedAt: "2026-12-27T10:20:00Z" }] })).toISOString();
  assert.deepStrictEqual([r("2026-12-25T18:00:00Z"), r("2026-12-20T18:00:00Z")], ["2026-12-25T10:20:00.000Z", "2026-12-27T10:20:00.000Z"], "picked for the finish taken back: kept; for one five days before it: the last change's own day");
  quiet();
});

test("Finish workout tapped on a workout left on an earlier day, nothing logged since, counts on the day it was trained, in the client's app and in the coach's alike (check round 1, A-11: the client's tap filed it on the day of the tap); Resume workout stays 24 hours from the tap; a set the client logged today: today, in both apps (v400); sets the coach typed: the planned day, as before", () => {
  const tap = (id, ...a) => { app.set({ view: { name: "training", id } }); drawn(() => fns.setFinished(...a)); return maps.trainings.get(id); }, hers = (at) => half(at).map((r) => ({ ...r, logSeq: 2 })), near = (iso) => Math.abs(Date.now() - Date.parse(iso)) < 60e3, DAY = 24 * 3600e3;
  setup(true); localStorage.removeItem("fiala.tapped"); put(W("a", day(-2), hers(on(-2, 10)))); put(W("b", day(-3), hers(on(-2, 11)))); put(W("c", day(-1), [...hers(on(-1, 18)).slice(0, 2), row("3", 4, 2, hrs(0.01))])); put(W("d", day(-1), half(null).map((r) => ({ ...r, loggedAt: undefined }))));
  const a = tap("a", true); assert.deepStrictEqual([a.completedAt, a.completedBy, a.completedZone.at, fns.effDate(a), maps.pendingFinish.has("a")], [on(-2, 10), "client", on(-2, 10), day(-2), true], "the client's app: at its last set");
  assert.ok(fns.undoLeft(a) > DAY - 60e3, "Resume workout for 24 hours from the tap, though the finish is older than that"); assert.ok(fns.editLeft(a) > 4 * DAY, "and its numbers put right for a week");
  const b = tap("b", true); assert.deepStrictEqual([b.completedAt, fns.undoLeft(b) > DAY - 60e3, fns.undoLeft(a) > DAY - 120e3], [on(-2, 11), true, true], "trained on another day than its own: that day; and the first tap is still remembered");
  a.completedAt = on(-2, 9); assert.strictEqual(fns.undoLeft(a), 0, "another finish of it: that tap says nothing"); a.completedAt = on(-2, 10);
  const back = tap("a", false, true); assert.deepStrictEqual([back.completedAt, back.wasDoneAt, !!back.resumedAt], [null, on(-2, 10), true], "Resume workout works"); assert.strictEqual(tap("a", true).completedAt, on(-2, 10), "and the finish again, nothing changed, is the same one");
  assert.ok(near(tap("c", true).completedAt), "a set logged today: today"); assert.ok(near(tap("d", true).completedAt), "sets with no time: the tap's");
  app.set({ setsReady: true }); put(W("m", day(-2), hers(on(-2, 10)))); tap("m", true); put(W("n", day(-2), half(on(-2, 10)), { completedAt: on(-2, 10), completedBy: "auto", autoAt: hrs(2) })); put(W("o", day(0), half(hrs(20)), { completedAt: hrs(20), completedBy: "client" }));
  drawn(() => { fns.moveFinishDay("m", day(-1)); fns.moveFinishDay("n", day(-1)); fns.moveFinishDay("o", day(-3)); }); const left = (id) => Math.round(fns.undoLeft(maps.trainings.get(id)) / 3600e3); assert.deepStrictEqual(["m", "n", "o"].map((id) => [fns.effDate(maps.trainings.get(id)), left(id)]), [[day(-1), 24], [day(-1), 22], [day(-3), 4]], "the finish day changed: Resume workout stays its 24 hours, from the tap, the app's own finish or the client's, no more and no less (check round 5, G-7: it was gone at once)");
  const hours = (id) => Math.round(fns.undoLeft(maps.trainings.get(id)) / 3600e3), move = (id, ...days) => drawn(() => days.forEach((n) => fns.moveFinishDay(id, day(n))));   // (check round 5, G-11: Resume workout was gone at the second change of the finish day, and after Finish was tapped again on a changed one)
  put(W("t2", day(-2), hers(on(-2, 10)))); tap("t2", true); move("t2", -4, -1); assert.deepStrictEqual([fns.effDate(maps.trainings.get("t2")), hours("t2")], [day(-1), 24], "the finish day changed twice, to an earlier day first"); move("t2", -3, -5, -2); assert.strictEqual(hours("t2"), 24, "and three times more");
  localStorage.setItem("fiala.tapped", localStorage.getItem("fiala.tapped").replace(/,(\d{13})\]/g, (m, ms) => "," + (ms - 20 * 3600e3) + "]")); assert.strictEqual(hours("t2"), 4, "that tap, 20 hours on");
  const t2 = tap("t2", false, true); t2.rows.push(row("5", 4, 1, hrs(-0.001), { editedAt: hrs(-0.001) })); assert.deepStrictEqual([!!t2.resumedAt, fns.effDate(tap("t2", true)), hours("t2")], [true, day(-2), 24], "resumed, one more set, Finish tapped again: on the day picked for it, 24 hours from this tap");
  localStorage.setItem("fiala.tapped", JSON.stringify([["ap", Date.parse(hrs(20)), Date.now() - 20 * 3600e3]])); put(W("ap", day(0), half(hrs(3)), { completedAt: hrs(3), completedBy: "auto", autoAt: hrs(2) })); move("ap", -2); assert.deepStrictEqual([fns.effDate(maps.trainings.get("ap")), hours("ap")], [day(-2), 22], "one the app finished after a Resume: from the app's finish, not from the older tap"); localStorage.removeItem("fiala.tapped");
  const srv = (rows) => rows.map((r) => ({ ...r, loggedAt: String(r.loggedAt).replace("Z", "+00:00") }));   // the client's sets as the server writes their time (client-log-set.sql)
  setup(false); put(W("a", day(-3), srv(hers(on(-1, 18))))); put(W("b", day(-3), half(on(-1, 18)))); put(W("c", day(-3), srv(hers(hrs(0.01))))); put(W("d", day(0), srv(hers(on(-1, 18))))); put(W("g", day(-3), [...srv(hers(on(-3, 18))).slice(0, 2), row("3", 4, 4, on(-1, 9), { logSeq: 2 })]));
  assert.strictEqual(fns.effDate(tap("g", true)), day(-3), "two sets typed the day before into an exercise the client had begun: the planned day (check round 5, G-8: it was the day of the typing)");
  const e = tap("a", true); assert.deepStrictEqual([e.completedAt, e.completedBy, fns.effDate(e)], [on(-1, 18), undefined, day(-1)], "the coach's app: the day the client trained (it was the planned day)"); assert.strictEqual(fns.effDate(tap("d", true)), day(-1), "begun the day before its own");
  assert.deepStrictEqual([fns.effDate(tap("b", true)), fns.effDate(tap("c", true))], [day(-3), day(0)], "sets the coach typed for a past session: the day it was planned for, as before; one the client logged today: today (v400: it was the planned day too)");
  const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8"), n = (s) => src.split(s).length - 1; assert.deepStrictEqual([n("localStorage.removeItem(TAPPED)"), n("localStorage.removeItem(MADE)")], [4, 4], "what the phone remembers of the taps goes with the account");
  localStorage.removeItem("fiala.tapped"); quiet();
});

test("the coach's own tap on Finish, on a workout of an earlier day, goes by the client's own last set too when it was logged that very day (the owner, 28 Dec 2026: \"if absolutelly nothing is logged it loggs on saturday .. the moment something is logged then it finishes on that day\", then \"Yes fix it\"; it went to the planned day), whatever the coach typed in after it; with nothing logged by the client since, or by the coach alone, as before", () => laterBy(ms(0, 12) - Date.now(), () => {
  const srv = (x) => String(x).replace("Z", "+00:00"), own = (label, sets, sd, at) => row(label, sets, sd, srv(at), { logSeq: 2 }), typed = row, S = -1, eve = () => [own("1", 2, 2, on(S, 18)), own("2", 4, 4, on(S, 18, 20))];   // S: "Saturday", yesterday; now is noon the day after
  setup(false); const tap = (rows, date = day(S), extra = {}) => { const t = put(W("w", date, rows, extra)); app.set({ view: { name: "training", id: "w" } }); drawn(() => fns.setFinished(true)); return t; }, went = (t) => [t.completedAt, fns.effDate(t), t.completedBy];
  assert.deepStrictEqual(went(tap([...eve(), own("3", 4, 2, on(S, 18, 40))])), [on(S, 18, 40), day(S), undefined], "nothing logged since: the day it was trained, at the client's last set, as in v397");
  assert.deepStrictEqual(went(tap([...eve(), own("3", 4, 3, on(0, 11, 50))])), [on(0, 11, 50), day(0), undefined], "one more set by the client today: today, at that set, as the app's own finish would date it");
  assert.deepStrictEqual(went(tap([...eve(), own("3", 4, 3, on(0, 11, 50))], day(S), { inPerson: true })).slice(0, 2), [on(0, 11, 50), day(0)], "In person or not");
  assert.deepStrictEqual(went(tap([...eve(), own("3", 4, 3, on(0, 11, 50)), typed("4", 3, 3, on(0, 11, 55))])), [on(0, 11, 50), day(0), undefined], "the coach typed another exercise in after it: the same");
  assert.deepStrictEqual(fns.effDate(tap([own("1", 2, 2, on(-2, 18)), own("2", 4, 4, on(-2, 18, 20)), typed("3", 4, 4, on(0, 11, 55))], day(-3))), day(-2), "planned three days ago, trained two days ago, its last exercise typed in by the coach today: the day it was trained (it was the planned day)");
  assert.deepStrictEqual(fns.effDate(tap([...eve(), typed("3", 4, 4, on(0, 11, 55))])), day(S), "nothing by the client today, the coach typing yesterday's last exercise in: yesterday, as before");
  assert.deepStrictEqual(fns.effDate(tap([typed("1", 2, 2, on(0, 11, 40)), typed("2", 4, 4, on(0, 11, 55))])), day(S), "a past session the coach types in whole: the day it was planned for, as before");
  assert.deepStrictEqual(went(tap([own("1", 2, 2, on(S, 18)), typed("2", 4, 4, on(0, 11, 30)), typed("3", 4, 4, on(0, 11, 55))], day(0), { inPerson: true })).slice(1), [day(0), undefined], "a session In person today, logged by the coach, the client's warm-up done the evening before: today, as before");
  const ahead = tap([...eve(), own("3", 4, 3, on(0, 11, 50))], day(1)); assert.ok(fns.effDate(ahead) === day(0) && Math.abs(Date.now() - Date.parse(ahead.completedAt)) < 60e3, "one of tomorrow, trained today: today, at the tap, as before");
  const skew = tap([...eve(), own("3", 4, 3, on(0, 12, 3))]); assert.ok(Date.parse(skew.completedAt) <= Date.now() && fns.effDate(skew) === day(0), "the server's clock three minutes ahead of this one: never a finish still to come");
  // the coach completes the last set of the very exercise the client was on, which takes that exercise's time: the client's own stays on the workout (clientSetAt), whatever day the coach does it (the check, J-1, in v397 too: such a workout went to its planned day)
  const over = (r, was) => { const t = { rows: [r], ...(was ? { clientSetAt: srv(was) } : {}) }; fns.keepOwn(t, r); return t.clientSetAt; };
  assert.deepStrictEqual([over(own("3", 4, 3, on(0, 11, 50))), over(own("3", 4, 3, on(S, 18, 40))), over(typed("3", 4, 3, on(0, 11, 50))), over(row("3", 4, 0)), over(own("3", 4, 3, on(S, 18, 40)), on(0, 11, 50)), over(own("3", 4, 3, on(0, 11, 50)), on(S, 18, 40))], [srv(on(0, 11, 50)), srv(on(S, 18, 40)), undefined, undefined, srv(on(0, 11, 50)), srv(on(0, 11, 50))], "worked on by the client today; by the client yesterday; by the coach; by nobody; a later one kept already; an older one");
  assert.deepStrictEqual(went(tap([...eve(), typed("3", 4, 4, on(0, 11, 55), { logSeq: 3 })], day(S), { clientSetAt: srv(on(0, 11, 50)) })).slice(0, 2), [on(0, 11, 50), day(0)], "one more set by the client today, that exercise's last one by the coach: today, at the client's");
  const plan3 = (kept, rows = []) => fns.effDate(tap([...rows, typed("1", 4, 4, on(0, 11, 55), { logSeq: 3 })], day(-3), { clientSetAt: srv(kept) }));
  assert.deepStrictEqual([plan3(on(-2, 18)), plan3(on(-3, 18)), plan3(on(-4, 18)), plan3(on(-2, 18), [own("w", 2, 2, on(S, 9))])], [day(-2), day(-3), day(-3), day(S)], "planned three days ago, the client's sets in it two days ago, then the coach's today: the day it was trained; on the planned day or ahead of it: the planned day, as before; a newer one of the client's in another exercise: that one's");
  assert.deepStrictEqual(fns.effDate(tap([typed("1", 4, 4, on(0, 11, 55))], day(-3), { clientSetAt: srv(on(-2, 18)) })), day(-3), "nothing of the client's left in it (a parent's Don't Allow took it back): the planned day");
  // the coach completes a set in the client's exercise, then deletes that exercise: what was kept of it goes with it (the check of 28 Dec 2026, J-3), as when the coach had completed none there
  const gone = (kept, at, date) => went(tap([own("1", 2, 2, on(at, 18)), own("2", 4, 4, on(at, 18, 20))], date, { clientSetAt: srv(kept) })).slice(0, 2);
  assert.deepStrictEqual([gone(on(0, 11, 50), S, day(S)), gone(on(-2, 18, 50), -2, day(S))], [[on(S, 18, 20), day(S)], [on(-2, 18, 20), day(-2)]], "the client's only set of today was in it: yesterday; yesterday's workout trained the day before, its last set in it: the day it was trained");
  assert.deepStrictEqual(fns.effDate(tap([own("1", 2, 2, on(S, 18)), typed("2", 4, 4, on(0, 11, 55))], day(S), { clientSetAt: srv(on(0, 11, 50)) })), day(S), "the coach's own exercise beside it is not the client's: likewise");
  app.set({ clientMode: true, myClientId: "c1" }); assert.strictEqual(over(own("3", 4, 3, on(0, 11, 50))), undefined, "the client's own app keeps nothing there: its own next set is as good"); quiet();
}));

test("an Unfinished notification the coach cleared stays cleared when a client in the far east taps Resume workout and does nothing, and when the coach takes that finish back (check round 4, G-2: both move the workout to that finish's day on the client's clock, a day later than Los Angeles's, and it was news again); gone on with and left again, or moved to a later day by somebody, it is news", () => laterBy(10 * 864e5, () => {   // (read once those days are over; read before: the G-20 test, further down)
  const H = 3600e3, TK = "Asia/Tokyo", hour = (x) => Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "2-digit", hourCycle: "h23" }).format(new Date(x)));
  let x = Math.floor(Date.now() / H) * H - 6 * 24 * H; while (hour(x) !== 15) x -= H; const at = new Date(x).toISOString(), plus = (h, from = at) => new Date(Date.parse(from) + h * H).toISOString(), d0 = inLA(at), d1 = model.dayIn(at, TK); assert.strictEqual(d1, inLA(plus(24)), "3 PM in Los Angeles, the next morning in Tokyo");
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.mark), fin = (extra = {}, at1 = at) => put(W("z", inLA(plus(-24)), half(at1), { completedAt: at1, completedBy: "auto", completedZone: { zone: TK, at: at1 }, autoAt: plus(40, at1), ...extra }));
  fin({ date: d1 }); { const o = fns.clientNews(c).others[0]; assert.deepStrictEqual([o.mark, fns.localIso(new Date(o.at))], ["part/z@" + d1, d0], "not cleared, and Resume workout with nothing done: still of the day it was trained on for the coach (check round 5: it said a day later)"); }
  fin(); assert.deepStrictEqual(news(), ["part/z@" + d0]); fns.clearUnread(c); assert.deepStrictEqual(news(), [], "cleared");
  const read = [...c.seenOther]; assert.deepStrictEqual(read, ["part/z@" + d0]);
  fin({ date: d1 }); assert.deepStrictEqual(news(), [], "Resume workout, nothing done, the old finish put back an hour later: still cleared");
  fin({ date: d1, completedZone: undefined, autoAt: plus(48) }); assert.deepStrictEqual(news(), [], "finished by the coach's app, which knew no zone: it had not waited for that day, so nobody had planned it for it");
  fin({ date: d1, completedZone: undefined, autoAt: plus(73) }); assert.deepStrictEqual(news(), ["part/z@" + d1], "it had waited for that day: moved there by somebody after it was cleared, and left again");
  fin({ date: d1, completedZone: { zone: "America/Los_Angeles", at }, autoAt: plus(73) }); assert.deepStrictEqual(news(), ["part/z@" + d1], "a client in Los Angeles, whose own day it was not: the same");
  fin({ date: d1 }, plus(24)); assert.deepStrictEqual(news(), ["part/z@" + d1], "gone on with the next day and left again");
  const undo = () => { const t = fin(); app.set({ view: { name: "training", id: "z" } }); drawn(() => fns.setFinished(false)); assert.deepStrictEqual([t.completedAt, t.date], [null, d1], "the coach's Undo keeps it on the day it was trained, over there"); };
  c.seenOther = [...read]; undo(); assert.deepStrictEqual(c.seenOther, ["part/z@" + d0, "part/z@" + d1], "cleared before the Undo: cleared after it"); c.seenOther = []; undo(); assert.deepStrictEqual(c.seenOther, ["part/z@" + d1], "not cleared: the coach's own Undo of a day gone by is none either"); quiet();
}));

test("an Unfinished notification read while the day it was left on is still going on in Los Angeles: what the client leaves later that same day is news (check round 5, G-20: a client in Tokyo or Prague, whose phone finishes it on their own next morning; read by that day's name, it hid the rest of the day), nothing done is none; and it never stands at a time still to come (G-21)", async () => {
  const H = 3600e3, hour = (x) => Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "2-digit", hourCycle: "h23" }).format(new Date(x)));
  for (const [zone, h] of [["Asia/Tokyo", 14], ["Europe/Prague", 22]]) {
    let x = Math.floor(Date.now() / H) * H + 11 * 24 * H; while (hour(x) !== h) x -= H; let y = x + 25 * H; while (hour(y) !== 9) y += H;   // x: early in the client's morning, the evening or the afternoon before in Los Angeles; y: 9 AM there, that day and the next one over on every clock
    const at = (n) => new Date(x + n * H).toISOString(), last = at(-19), d = model.dayIn(last, zone); assert.strictEqual(d, inLA(at(0)), zone + ": trained at noon of a day that is still going on in Los Angeles");
    setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others, t = put(W("z", d, [row("1", 2, 2, at(-23)), row("2", 2, 1, at(-23)), row("3", 2, 1, last, { editedAt: last }), row("4", 2, 0)], { completedAt: last, completedBy: "auto", completedZone: { zone, at: last }, autoAt: at(0) }));
    await laterBy(x + 3e5 - Date.now(), () => { const [o, ...more] = news(); assert.deepStrictEqual([o.k, more.length, o.at <= Date.now()], ["part", 0, true], zone + ": left and gone on with the day before, there; at a time gone by"); fns.clearUnread(c); assert.deepStrictEqual(news(), [], "cleared"); });
    await laterBy(y - Date.now(), () => assert.deepStrictEqual(news(), [], zone + ": nothing done since: still cleared two days on"));
    Object.assign(t, { completedAt: null, resumedAt: at(1), wasDoneAt: last, wasBy: "auto", wasZone: t.completedZone, wasAutoAt: at(0) }); for (const f of ["completedBy", "completedZone", "autoAt"]) delete t[f]; Object.assign(t.rows[2], { setsDone: 2, loggedAt: at(1.1), editedAt: at(1.1) });
    await laterBy(y - Date.now(), () => assert.deepStrictEqual([workoutStatus(t, fns.today()), news().map((o) => o.k)], ["unfinished", ["part"]], zone + ": gone on with an hour later and left")); quiet();
  }
});

test("nor for a coach in Hawaii does one left past Los Angeles's midnight stand at a time still to come (check round 5, G-21)", () => {
  if (new Intl.DateTimeFormat().resolvedOptions().timeZone !== "America/Los_Angeles") return;   // (this device's own clock is the one put back)
  return laterBy(ms(11, 2, 5) - Date.now(), () => {
    const its = day(-1), sat = on(-1, 23), past = on(0, 0, 30), D = Date, two = (d) => new D(d.getTime() - 2 * 3600e3); globalThis.Date = class extends D { getHours() { return two(this).getHours(); } getDate() { return two(this).getDate(); } getMonth() { return two(this).getMonth(); } getFullYear() { return two(this).getFullYear(); } };   // five past midnight there
    try { setup(false); const t = put(W("w", its, [row("1", 4, 4, sat), row("2", 4, 1, past)])), o = fns.clientNews(maps.clients.get("c1")).others; assert.deepStrictEqual([workoutStatus(t, fns.today()), o.map((n) => n.k), o[0] && o[0].at <= Date.now()], ["unfinished", ["part"], true]); quiet(); } finally { globalThis.Date = D; }
  });
});

test("one the coach had read, taken back and moved to a later day for the rest is news again when nothing is done there (check round 5, G-22: a mark that named the moment alone asked only whether anything had changed since): one kept through a Resume and cleared, one finished whole and opened to add an exercise; the same taken back and left on its day is none", async () => {
  const sat = on(5, 17), mon = on(7, 9), auto = on(7, 10, 5), wed = day(9), thu = ms(10, 10), half2 = [row("1", 2, 2, sat), row("2", 4, 1, sat), row("3", 2, 1, mon, { editedAt: mon })], full = [row("1", 2, 2, sat), row("2", 2, 2, sat)];
  for (const [why, rows, extra, opened] of [["kept", half2, { completedAt: mon, autoAt: auto }, false], ["whole", full, { completedAt: sat, autoAt: on(6, 0, 1) }, true]]) for (const moved of [true, false]) {
    let c = null, t = null; const news = () => fns.clientNews(c).others.map((o) => o.k);
    await laterBy(ms(opened ? 6 : 7, 11) - Date.now(), () => {
      setup(false); c = maps.clients.get("c1"); t = put(W("g", day(5), rows.map((r) => ({ ...r })), { completedBy: "auto", ...extra })); t.date = fns.effDate(t); assert.deepStrictEqual(news(), opened ? [] : ["part"], why);
      try { fns.go({ name: "training", id: "g" }); } catch (_) {} if (opened) t.rows.push(row("9", 2, 0)); assert.deepStrictEqual([news(), c.seenOther.length], [[], 1], why + ": read");
      app.set({ view: { name: "training", id: "g" } }); drawn(() => fns.setFinished(false)); app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); assert.deepStrictEqual([t.completedAt, news()], [null, []], why + ": taken back"); if (moved) t.date = wed;
    });
    await laterBy(thu - Date.now(), () => assert.deepStrictEqual([workoutStatus(t, fns.today()), news()], ["unfinished", moved ? ["part"] : []], why + (moved ? ": moved to Wednesday, nothing done there" : ": left where it was"))); quiet();
  }
});

test("one trained ahead of its day and read, then taken back and moved to that very day for the rest, or to one before it, is news again when nothing is done there (check round 5, G-23: the mark named the day still ahead that it was planned for); left on the day it was trained, none", async () => {
  const at = on(7, 10), auto = on(8, 0, 1), planned = day(9), days = { "its own day": planned, "the day before": day(8), "nowhere": null };
  for (const [why, to] of Object.entries(days)) {
    let c = null, t = null; const news = () => fns.clientNews(c).others.map((o) => o.k);
    await laterBy(ms(8, 11) - Date.now(), () => {
      setup(false); c = maps.clients.get("c1"); t = put(W("g", planned, [row("1", 2, 2, at), row("2", 2, 2, at)], { completedAt: at, completedBy: "auto", autoAt: auto }));
      try { fns.go({ name: "training", id: "g" }); } catch (_) {} t.rows.push(row("9", 2, 0)); assert.deepStrictEqual([news(), c.seenOther.length], [[], 1], "read");
      app.set({ view: { name: "training", id: "g" } }); drawn(() => fns.setFinished(false)); app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); assert.deepStrictEqual([t.completedAt, t.date, news()], [null, fns.localIso(new Date(at)), []], "taken back: on the day it was trained"); if (to) t.date = to;
    });
    await laterBy(ms(10, 10) - Date.now(), () => assert.deepStrictEqual([workoutStatus(t, fns.today()), news()], ["unfinished", to ? ["part"] : []], "moved to " + why)); quiet();
  }
});

test("a finish day the client changed after the coach had read it, then the finish taken back, by the coach or by Resume workout: no news the next morning (check round 5, G-24: the mark named the day it was trained, and the workout stood on the day picked since)", async () => {
  const sat = on(5, 17), mon = on(7, 9), auto = on(7, 10, 5), tue = on(8, 8, 2), d7 = day(7), d8 = day(8), kept = [row("1", 2, 2, sat), row("2", 4, 1, sat), row("3", 2, 1, mon, { editedAt: mon })], full = [row("1", 2, 2, sat), row("2", 2, 2, sat)];
  for (const [why, rows, d0, extra, read] of [["kept", kept, d7, { completedAt: mon, autoAt: auto }, 7], ["whole", full, day(5), { completedAt: sat, autoAt: on(6, 0, 1) }, 6]]) for (const how of ["the coach's Undo", "Resume workout"]) {
    let c = null, t = null; const news = () => fns.clientNews(c).others.map((o) => o.k), from = extra.completedAt;
    await laterBy(ms(read, 11) - Date.now(), () => { setup(false); c = maps.clients.get("c1"); t = put(W("g", d0, rows.map((r) => ({ ...r })), { completedBy: "auto", ...extra })); try { fns.go({ name: "training", id: "g" }); } catch (_) {} assert.deepStrictEqual([news(), c.seenOther.length], [[], 1], why + ": read"); });
    await laterBy(Date.parse(tue) + 9e5 - Date.now(), () => {
      Object.assign(t, { completedAt: tue, date: d8, dayPicked: true, dayMovedAt: tue, dayMovedBy: "client", dayFrom: from, completedZone: { zone: model.hereZone(), at: tue } }); assert.deepStrictEqual(news(), ["day"], why + ": the finish day changed, that alone is news"); fns.clearUnread(c); assert.deepStrictEqual(news(), []);
      if (how === "Resume workout") { Object.assign(t, { resumedAt: new Date().toISOString(), wasDoneAt: t.completedAt, wasBy: "auto", wasZone: t.completedZone, wasAutoAt: t.autoAt, completedAt: null }); delete t.completedBy; delete t.completedZone; delete t.autoAt; } else { app.set({ view: { name: "training", id: "g" } }); drawn(() => fns.setFinished(false)); app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); }
      assert.deepStrictEqual([t.completedAt, t.date], [null, d8], why);
    });
    await laterBy(ms(9, 10) - Date.now(), () => assert.deepStrictEqual([workoutStatus(t, fns.today()), news()], [why !== "kept" && how === "Resume workout" ? "going" : "unfinished", []], why + ", " + how + ": nothing done since")); quiet();   // (every set done and nobody's Undo: never orange, the app finishes it)
  }
});

test("one trained whole ahead of its day and finished by the app, opened by the coach, who adds an exercise: no news of it as left unfinished once the client taps Resume workout and does nothing (check round 4, G-3: Resume moved it back to the day it was trained on, and it was), nor when the client goes on with it two days later and the phone finishes it; left again over a night it is news", () => {
  const H = 3600e3, at = hrs(20), later = (h) => new Date(Date.parse(at) + h * H).toISOString(), c0 = () => maps.clients.get("c1"), news = () => fns.clientNews(c0()).others.map((o) => o.mark), whole = [row("1", 4, 4, at), row("2", 4, 4, at)];
  const open = (id) => { try { fns.go({ name: "training", id }); } catch (_) {} app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); };
  setup(false); const t = put(W("a", day(3), whole.map((r) => ({ ...r })), { completedAt: at, completedBy: "auto", autoAt: later(24.5) })); open("a"); assert.deepStrictEqual(c0().seenOther, [mk("a", at)], "read as left at the moment it was trained, not on the planned day still ahead");
  open("a"); assert.strictEqual(c0().seenOther.length, 1, "once"); t.rows.push(row("9", 3, 0)); assert.deepStrictEqual(news(), [], "an exercise added");
  t.date = fns.effDate(t); assert.deepStrictEqual([model.wasPart(t), news()], [true, []], "resumed, nothing done, the old finish put back: on the day it was trained on now, and still no news");
  Object.assign(t.rows[2], { setsDone: 1, loggedAt: later(24), editedAt: later(24) }); Object.assign(t, { completedAt: later(24), autoAt: later(24 + 50) }); assert.deepStrictEqual(news(), [mk("a", later(24))], "gone on with the day after, left over two midnights: news (its mark by the moment: that day is not over yet)");
  setup(false); const u = put(W("b", day(0), whole.map((r) => ({ ...r })), { completedAt: at, completedBy: "auto", autoAt: hrs(15) })); open("b"); assert.deepStrictEqual(c0().seenOther, [mk("b", at)], "finished at its first midnight: marked too while the client can still resume it");
  u.rows.push(row("9", 3, 1, later(49), { editedAt: later(49) })); Object.assign(u, { date: fns.effDate({ ...u, completedAt: later(49) }), completedAt: later(49), autoAt: later(50) }); assert.deepStrictEqual([model.leftBefore(u), news()], [[Date.parse(at), ""], []], "gone on with two days on, finished by the phone an hour later: it was never left unfinished");
  c0().seenOther = []; assert.strictEqual(news().length, 1, "(the mark is what says so)"); quiet();
});

test("what another device of the coach's had read stays read when this one, its copy still behind, clears something else (check round 4, older for a skip: a Mac waking up, two notifications cleared before its first look was in, let go of the mark of one just cleared on the phone); a deleted workout's marks do not pile up", () => {
  setup(false); const c = maps.clients.get("c1"), at = hrs(3), news = () => fns.clientNews(c).others.map((o) => o.k + ":" + o.t.id), a = put(W("a", day(-1), [row("1", 4, 0)])), b = put(W("b", day(-1), [row("1", 4, 0)])), d = put(W("d", day(0), [row("1", 4, 0), row("2", 4, 0)]));
  assert.deepStrictEqual(news().sort(), ["miss:a", "miss:b"]); c.seenOther = ["skip/d@" + at, "part/b@" + day(-1), "miss/new@" + day(-1)];                   // merged in from the phone, whose workouts this device has not read yet
  fns.markOthersSeen(c, ["miss/a@" + day(-1)]); assert.deepStrictEqual(c.seenOther, ["skip/d@" + at, "part/b@" + day(-1), "miss/new@" + day(-1), "miss/a@" + day(-1)]);
  d.skippedAt = at; Object.assign(b, { rows: half(on(-1, 18)) }); put(W("new", day(-1), [row("1", 4, 0)])); assert.deepStrictEqual(news(), [], "its look in: skipped, left unfinished and missed, all read on the phone");
  d.skippedAt = hrs(1); assert.deepStrictEqual(news(), ["skip:d"], "skipped again since: news");
  c.seenOther = Array.from({ length: 150 }, (_, k) => "miss/gone" + k + "@" + day(-1)); fns.markOthersSeen(c, ["miss/a@" + day(-1)]); assert.deepStrictEqual([c.seenOther.length, c.seenOther[0], c.seenOther[100]], [101, "miss/gone50@" + day(-1), "miss/a@" + day(-1)], "of workouts no longer here, the last 100"); quiet();
});

test("the coach's own Undo of a finish or a skip on a day gone by is no news to the coach (check round 5: \"Unfinished\" or \"Missed\" came up for what the coach had just done); one undone on its own day is, once that day is over", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k + ":" + o.t.id), undo = (t) => { app.set({ view: { name: "training", id: t.id } }); drawn(() => fns.setFinished(false)); app.set({ view: { name: "client", id: "c1" } }); }, back = (t, n) => { t.autoOff = on(n, 12); };   // back: the Undo made n days ago
  const a = put(W("a", day(-1), half(on(-1, 18)), { completedAt: on(-1, 19), completedBy: "client" })); c.seenFinished = ["a"]; undo(a); back(a, -1); assert.deepStrictEqual([workoutStatus(a, day(0)), news()], ["unfinished", []], "a client's own finish with sets missing");
  c.seenOther = []; assert.deepStrictEqual(news(), ["part:a"], "(the mark is what says so)"); maps.trainings.delete("a");
  const b = put(W("b", day(2), half(on(-1, 18)), { completedAt: on(-1, 18), completedBy: "auto", autoAt: hrs(0.1) })); assert.deepStrictEqual(news(), [], "finished by the app and moved to a later day while it stood resumed"); undo(b); back(b, -1); assert.deepStrictEqual([b.date, workoutStatus(b, day(0)), news()], [day(-1), "unfinished", []]); maps.trainings.delete("b");
  const d = put(W("d", day(-1), [row("1", 4, 0)], { completedAt: on(-1, 18), completedBy: "client" })); c.seenFinished.push("d"); undo(d); assert.deepStrictEqual([workoutStatus(d, day(0)), news()], ["missed", []], "one finished with nothing logged is Missed again"); maps.trainings.delete("d");
  const e = put(W("e", day(-1), [row("1", 4, 0)], { skippedAt: on(-1, 9), skipReason: "Sick" })), f = put(W("f", day(-1), half(on(-1, 18)), { skippedAt: on(-1, 19) })); c.seenOther.push("skip/e@" + e.skippedAt, "skip/f@" + f.skippedAt); assert.deepStrictEqual(news(), []); for (const t of [e, f]) fns.setSkipped(false, "", t.id); assert.deepStrictEqual([workoutStatus(e, day(0)), workoutStatus(f, day(0)), news()], ["missed", "unfinished", []], "a skip taken back"); maps.trainings.delete("e"); maps.trainings.delete("f");
  const n0 = c.seenOther.length, g = put(W("g", day(0), half(hrs(0)), { completedAt: hrs(0), completedBy: "client" })); c.seenFinished.push("g"); undo(g); assert.strictEqual(c.seenOther.length, n0, "undone on its own day: nothing marked, so it is news once that day is over"); quiet();
});

test("and so for a coach away where the day is over before Los Angeles's (check round 5, G-9: in New York, between midnight and three, a skip or a finish of the day before taken back was news at once)", () => laterBy(ms(0, 22, 30) - Date.now(), () => {
  const its = day(0), [nine, ten, eleven, noon] = [9, 10, 11, 12].map((h) => on(0, h)), D = Date; globalThis.Date = class extends D { getHours() { return new D(this.getTime() + 3 * 3600e3).getHours(); } getDate() { return new D(this.getTime() + 3 * 3600e3).getDate(); } getMonth() { return new D(this.getTime() + 3 * 3600e3).getMonth(); } getFullYear() { return new D(this.getTime() + 3 * 3600e3).getFullYear(); } };   // the device's clock three hours ahead: half past one
  try {
    setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k + ":" + o.t.id);
    const e = put(W("e", its, [row("1", 4, 0)], { skippedAt: nine })), f = put(W("f", its, half(ten), { completedAt: eleven, completedBy: "client" })); c.seenOther = ["skip/e@" + e.skippedAt]; c.seenFinished = ["f"]; assert.deepStrictEqual(news(), []);
    fns.setSkipped(false, "", "e"); app.set({ view: { name: "training", id: "f" } }); drawn(() => fns.setFinished(false)); app.set({ view: { name: "client", id: "c1" } }); f.autoOff = noon; assert.deepStrictEqual([workoutStatus(e, fns.localIso(new Date())), workoutStatus(f, fns.localIso(new Date())), news()], ["missed", "unfinished", []]);
    const read = c.seenOther; c.seenOther = []; assert.deepStrictEqual(news().sort(), ["miss:e", "part:f"], "(the marks are what says so)"); c.seenOther = read;
    globalThis.Date = D; const again = (t, k, at) => Object.assign(t.rows[k], { setsDone: t.rows[k].setsDone + 1, loggedAt: at }), late = new D(D.now() + 25 * 60e3).toISOString(), noonOf = (n) => { const d = new D(D.now()); d.setDate(d.getDate() + n); d.setHours(12, 0, 0, 0); return d - D.now(); };
    return laterBy(noonOf(2), () => { assert.deepStrictEqual(news(), [], "two days on, nothing done since"); again(e, 0, late); again(f, 2, late); assert.deepStrictEqual([workoutStatus(e, fns.today()), workoutStatus(f, fns.today()), news().sort()], ["missed", "unfinished", ["miss:e", "part:f"]], "one begun, one gone on with later that same evening in Los Angeles, and left: news (check round 5, G-20: that Undo's marks named the day, still going on there)"); quiet(); });
  } finally { globalThis.Date = D; }
}));

test("a past moment's day is worked out once a session (check round 4, G-1: each draw of the coach's Clients page asked for the days of every workout the app ever finished with sets missing, twice, and took 1.7 times as long as before)", () => {
  const Z = ["America/Los_Angeles", "Asia/Tokyo", "Pacific/Kiritimati", "Asia/Kolkata"], at = Date.UTC(2026, 10, 1, 8, 59), own = (ms, zone) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(ms));
  for (const z of Z) for (let k = 0; k < 40; k++) { const ms1 = at + k * 1800e3; assert.deepStrictEqual([model.dayIn(ms1, z), model.dayIn(ms1, z), model.dayIn(new Date(ms1).toISOString(), z)], [own(ms1, z), own(ms1, z), own(ms1, z)], z + " " + new Date(ms1).toISOString()); }   // over the end of summer time too
  assert.deepStrictEqual([model.dayIn("no time", Z[0]), model.dayIn(at, "No/Where"), model.dayIn(at, "")], ["", "", ""]);
  setup(false); const c = maps.clients.get("c1"); for (let k = 0; k < 30; k++) { const d = -20 - k; put(W("o" + k, day(d), half(on(d, 18)), { completedAt: on(d, 18), completedBy: "auto", autoAt: on(d + 2, 0, 1), completedZone: { zone: "Asia/Tokyo", at: on(d, 18) } })); }
  const F = Intl.DateTimeFormat.prototype, real = F.formatToParts; let asked = 0; F.formatToParts = function (...a) { asked++; return real.apply(this, a); };
  try { fns.clientNews(c); const first = asked; asked = 0; fns.clientNews(c); assert.ok(first <= 70 && asked <= 5, "30 old ones, each on two clocks (where it was finished, and Los Angeles): " + first + " days read at first, " + asked + " after"); } finally { F.formatToParts = real; }
  quiet();
});

// ---- the coach's Clients page and Notifications ----
test("the coach's Clients page: one In progress stands first in the client's circle, whatever day it was planned for, with its sets; still among those to do in Today's order", () => {
  setup(false); const T = fns.today(), c = maps.clients.get("c1"), sees = () => { const x = fns.todayOf(c, T); return x && [x.st, x.title, x.time, x.sets || null]; };
  put(W("a", T, half(new Date().toISOString()), { time: "17:30" })); assert.deepStrictEqual(sees(), ["going", "Upper body", "17:30", { done: 8, of: 10 }]);
  put(W("b", T, [row("1", 4, 0)], { title: "Core", time: "07:00" })); assert.deepStrictEqual(sees().slice(0, 2), ["going", "Upper body"], "another still to do today: the one in progress");
  maps.trainings.clear(); put(W("y", day(-1), [row("1", 4, 4, on(-1, 18)), row("2", 4, 1, new Date().toISOString())], { time: "17:30" })); assert.deepStrictEqual(sees(), ["going", "Upper body", "", { done: 5, of: 8 }], "yesterday's, gone on with today: a circle too, with no time of another day");
  maps.trainings.clear(); put(W("l", day(-1), half(on(-1, 18)))); assert.strictEqual(fns.todayOf(c, T), null, "yesterday's, left: no circle");
  maps.trainings.clear(); put(W("o", day(-2), [row("1", 2, 2, new Date().toISOString()), row("2", 2, 2, new Date().toISOString())])); assert.deepStrictEqual(sees(), ["going", "Upper body", "", { done: 4, of: 4 }], "one of two days ago, every set done today, Finish not tapped yet: its circle stays, the ring full (check round 1, A-6)");
  maps.trainings.clear(); put(W("e", day(-1), [row("1", 2, 2, on(-1, 12))])); assert.strictEqual(fns.todayOf(c, T), null, "every set done yesterday: the app is about to finish it, no circle");
  maps.trainings.clear(); maps.clients.set("c2", { id: "c2", name: "Ava Chen", unit: "lb" }); maps.clients.set("c3", { id: "c3", name: "Bob Stone", unit: "lb" });
  put(W("p", T, half(new Date().toISOString()), { time: "17:30" })); put(W("q", T, [row("1", 4, 0)], { clientId: "c2", time: "07:00" })); put(W("r", T, [row("1", 4, 4)], { clientId: "c3", completedAt: new Date().toISOString(), completedBy: "client" }));
  assert.deepStrictEqual(fns.todayPins([...maps.clients.values()].filter((x) => x.id !== TEMPLATES_ID), T).map((x) => x.c.name + " " + x.t.st), ["Ava Chen plan", "Alex Moreno going", "Bob Stone done"]);
  quiet();
});

test("the coach's Notifications: Unfinished from the midnight its day ended, kept after the app finishes it, gone once cleared; gone on with and left again, news again; Missed says Missed", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k), t = put(W("t", day(-1), half(on(-1, 18))));
  const kinds = () => fns.inboxItems().map((it) => { const w = fns.ibWords(it); return w.lead + w.sep + w.rest; });
  assert.deepStrictEqual([news(), kinds()], [["part"], ["Unfinished Upper body · 8 of 10 sets"]]); assert.strictEqual(fns.newsWords(fns.clientNews(c)), "Left a workout unfinished");
  put(W("go", day(0), half(new Date().toISOString()))); assert.deepStrictEqual(news(), ["part"], "one in progress is no news"); maps.trainings.delete("go");
  const mark = fns.clientNews(c).others[0].mark;
  Object.assign(t, { completedAt: on(-1, 18), completedBy: "auto", autoAt: on(1, 0, 1) }); assert.deepStrictEqual([news(), fns.clientNews(c).others[0].mark], [["part"], mark], "finished by the app since: it stays, the same item");
  fns.markOthersSeen(c, [mark]); assert.deepStrictEqual(news(), [], "read");
  delete t.completedAt; delete t.completedBy; delete t.autoAt; t.completedAt = null; assert.deepStrictEqual(news(), [], "and stays read should the finish be taken back"); fns.markOthersSeen(c, []); assert.deepStrictEqual(news(), [], "reading another thing never brings it back");
  c.seenOther = []; Object.assign(t, { completedAt: on(-1, 18), completedBy: "client", autoAt: undefined }); assert.deepStrictEqual(news(), [], "finished by the client: the Finished news in its place");
  t.completedAt = null; delete t.completedBy; t.rows = [row("1", 4, 1, on(-2, 18)), row("2", 4, 0)]; t.date = day(-2); assert.deepStrictEqual([news(), kinds()[0].startsWith("Missed Upper body")], [["miss"], true], "less than a whole exercise, two days on: Missed");
  Object.assign(t, { date: day(-3), rows: half(on(-3, 18)), completedAt: on(-3, 18), completedBy: "auto", autoAt: on(-3, 19) }); assert.deepStrictEqual(news(), [], "a workout the client resumed, finished again by their phone an hour on, never was Unfinished");
  quiet();
});

test("an Unfinished notification once cleared stays cleared for a workout begun ahead of its day, which the app then finishes and somebody resumes and finishes with nothing changed (check round 1, A-5); gone on with on a later day, it is news again", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k), t = put(W("t", day(-1), half(on(-2, 18))));
  assert.deepStrictEqual(news(), ["part"], "left on the day it was planned for"); fns.clearUnread(c); assert.deepStrictEqual(news(), [], "cleared");
  Object.assign(t, { completedAt: on(-2, 18), completedBy: "auto", autoAt: on(0, 0, 1), date: day(-2) }); assert.deepStrictEqual(news(), [], "on its last set's day now, a day before the one it was cleared for");
  put(W("s", day(-1), half(on(-1, 18)))); assert.deepStrictEqual(news(), ["part"], "another one left"); fns.clearUnread(c); assert.deepStrictEqual(news(), [], "that one cleared too, and the first still read");
  Object.assign(t, { completedAt: null, date: day(-1), rows: half(on(-1, 19)) }); delete t.completedBy; delete t.autoAt; c.seenOther = ["part/t@" + day(-2)]; assert.deepStrictEqual(news().length, 2, "read as left the day before, then gone on with and left again: news again");
  quiet();
});

test("cleared, it stays cleared too for a workout resumed the next day to correct a number, with no new set, which the coach's app finishes a day later, dated at that change (check round 1, A-12)", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.mark.slice(0, 17));   // (its day: while that day still goes on in Los Angeles the mark names its moment too)
  const t = put(W("r", day(-2), [row("1", 4, 4, on(-2, 17)), row("2", 4, 2, on(-2, 17), { editedAt: on(-1, 10, 5) })], { resumedAt: on(-1, 10), wasDoneAt: on(-2, 18), wasBy: "client" }));
  const la = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(on(-1, 10, 5)));   // (the mark's day is Los Angeles's, the same on every device: in Asia 10:05 is still the day before there)
  assert.deepStrictEqual(news(), ["part/r@" + (la > day(-2) ? la : day(-2))], "left on the day it was last changed"); fns.clearUnread(c); assert.deepStrictEqual(news(), [], "cleared");
  Object.assign(t, { completedAt: on(-1, 10, 5), completedBy: "auto", autoAt: on(0, 10, 6) }); delete t.resumedAt; delete t.wasDoneAt; delete t.wasBy; assert.deepStrictEqual([model.wasPart(t), news()], [true, []], "finished by the app since: still read");
  quiet();
});

test("a resumed workout a phone finishes only the next day, when it is next opened: Unfinished since midnight, its notification stays until the coach clears it (check round 1, A-13); finished an hour after the last change, over midnight too, it never was", () => {
  setup(false); const c = maps.clients.get("c1"), news = () => fns.clientNews(c).others.map((o) => o.k), again = (at) => half(at).map((r, k) => (k === 2 ? { ...r, editedAt: at } : r)), fin = (id, at, by) => put(W(id, day(-1), again(at), { completedAt: at, completedBy: "auto", autoAt: by }));   // (its last change, after Resume, stamped on its row)
  assert.strictEqual(model.wasPart(fin("a", on(-1, 17, 30), on(0, 10))), true, "last set at 17:30, finished at 10:00 the next day"); assert.deepStrictEqual(news(), ["part"]); fns.clearUnread(c); assert.deepStrictEqual(news(), [], "until it is cleared");
  assert.deepStrictEqual([model.wasPart(fin("b", on(-1, 17, 30), on(-1, 18, 31))), model.wasPart(fin("d", on(-1, 23, 30), on(0, 0, 31))), news()], [false, false, []], "an hour after");
  const L = "2026-12-26T06:40:00.000Z", far = (by) => model.wasPart(W("k", "2026-12-26", again(L), { completedAt: L, completedBy: "auto", autoAt: by, completedZone: { zone: "Asia/Kolkata", at: L } }));   // 12:10 in Kolkata, 22:40 the day before in Los Angeles
  assert.deepStrictEqual([far("2026-12-26T08:10:00.000Z"), far("2026-12-27T03:00:00.000Z")], [false, true], "abroad: finished the same afternoon there, over the coach's midnight, it was not; the next morning there it was");
  quiet();
});

test("read as missed, then begun days later and left with not one whole exercise done: Missed once more, it is news once more, by the day it was left on (check round 1, A-14); one left before this release, or never begun, by its planned day as before", () => {
  const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8"), from = (/const PART_FROM = "(\d{4}-\d{2}-\d{2})"/.exec(src) || [])[1], d = new Date(from + "T20:00:00Z"), iso = (n) => new Date(d.getTime() + n * 864e5).toISOString(), at = (n) => iso(n).slice(0, 10);   // (8 pm UTC: noon in Los Angeles, the same day there)
  const mark = (n) => fns.missMark(W("t", at(-3), n == null ? [row("1", 4, 0)] : [row("1", 4, 3, iso(n))]));
  assert.deepStrictEqual([mark(null), mark(-1), mark(0), mark(2)], ["miss/t@" + at(-3), "miss/t@" + at(-3), "miss/t@" + at(0), "miss/t@" + at(2)]);
});

test("an Unfinished workout is news only from this release on, and none in the client's own app", () => {
  setup(false); const c = maps.clients.get("c1"), src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8"), from = (/const PART_FROM = "(\d{4}-\d{2}-\d{2})"/.exec(src) || [])[1];
  assert.ok(from >= "2026-12-25", "PART_FROM"); const d = new Date(from + "T12:00:00"); d.setDate(d.getDate() - 1); const before = fns.localIso(d), eve = new Date(before + "T18:00:00");
  put(W("t", before, half(eve.toISOString()), { completedAt: eve.toISOString(), completedBy: "auto", autoAt: new Date(eve.getTime() + 24.5 * 3600e3).toISOString() })); assert.deepStrictEqual(fns.clientNews(c).others, [], "one the older rule finished, 24 hours after its last set");
  setup(true); put(W("t", day(-1), half(on(-1, 18)))); assert.deepStrictEqual(fns.inboxItems(), [], "the client's app has no Notifications");
  quiet();
});

test("the looks: the icon flashes by its opacity alone and only without Reduce Motion, the ring and the marks are drawn, the new colours in both dark blocks", () => {
  assert.ok(html.includes("@keyframes un-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.38; } }"), "full to 38% and back, nothing else moves (opacity alone lays nothing out and paints nothing again)");
  assert.ok(/\.list li\.w\.going \.wi \{[^}]*animation: un-pulse 2\.2s cubic-bezier\([^)]*\) infinite; \}/.test(html) && html.includes("@media (prefers-reduced-motion: reduce) { .list li.w.going .wi { animation: none; } }"), "2.2 s a cycle; still with Reduce Motion, the green and the words saying it");
  assert.strictEqual((html.match(/--chip-part-ink:/g) || []).length, 3, "the chip's ink: light and both dark blocks");
  assert.ok(html.includes(".cl-pin.going") && html.includes(".ib-kind.part") && html.includes(".pv-day.st-part"), "the ring, the badge, the preview");
});

// ---- the real page (unfinished-v397-probe.mjs, headless Chrome), its scenes side by side ----
const run = (args) => new Promise((done) => execFile(process.execPath, [path.join(here, "unfinished-v397-probe.mjs"), ...args.split(" ")], { encoding: "utf8", timeout: 180000 }, (e, so) => { try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ error: String((e && e.message) || so || "no answer").slice(0, 600) }); } }));
const [look, opClient, opCoach, opCview] = await Promise.all(["look", "open client", "open coach", "open cview"].map(run)), [boot, unClient, unShort, unCoach] = await Promise.all(["boot", "under client", "under short", "under coach"].map(run)), [sizes, unDays, unNews] = await Promise.all(["open sizes", "under days", "under news"].map(run)), [aboveClient, aboveCoach] = await Promise.all(["above client", "above coach"].map(run)), [finNone, finSet, finTyped, finLater] = await Promise.all(["finish none", "finish set", "finish typed", "finish later"].map(run));
const scene = (o) => { assert.ok(o && !o.error, (o && o.error) || "the scene ran"); return o; };

test("in the browser, light and dark: In progress green, its icon and its sets, \"In progress\" at the end of Today's own line; Unfinished orange and still, above Missed; Missed's icon red with its word", () => {
  scene(look);
  for (const m of ["light", "dark"]) {
    const o = look[m];
    assert.deepStrictEqual([o.going.list, o.going.sec, o.going.color, o.going.icon, o.going.anim, o.going.chev], ["todayList", "In progress, 14 of 25 sets", "--done", "--done", "un-pulse 2.2s", true], m + ": In progress");
    assert.ok(/^\d?\d:\d\d.* · $/.test(o.timed.at) && /^\d\d:\d\d$/.test(o.timed.time), m + ": " + JSON.stringify(o.timed));
    assert.deepStrictEqual(o.timed, { at: o.timed.at, heard: "In progress, " + o.timed.at + "14 of 25 sets", time: o.timed.time, hid: true, colors: ["--text-tertiary", "--done"], same: true }, m + ": a time added from a touch and hold: it stands before the sets, as quiet as ever, the words for VoiceOver out of sight (check round 2, D-1 and D-3), the line as a redraw writes it");
    assert.deepStrictEqual(o.tag, { words: "In progress", color: "--done", ends: true, line: true }, m + ": on the title's line, ending where the rows do"); assert.strictEqual(o.chipGoing, "day-ev plan", m + ": its chip stays purple");
    assert.deepStrictEqual([o.part.list, o.part.sec, o.part.color, o.part.icon, o.part.anim, o.part.chev, o.part.dots], ["partList", "Unfinished, 14 of 25 sets", "--part", "--part", "none 0s", true, false], m + ": Unfinished");
    assert.deepStrictEqual([o.miss.list, o.miss.sec, o.miss.color, o.miss.icon, o.miss.dots], ["missList", "Yesterday · 1 exercise", "--danger", "--danger", true], m + ": Missed"); assert.deepStrictEqual([o.next.color, o.next.icon], ["--text-tertiary", "--text"], m + ": one still to do as before"); assert.ok(o.order, m + ": Unfinished above Missed, no Today card with nothing on it");
    assert.deepStrictEqual(o.finished, { sec: "14 of 25 sets", color: "--part", icon: "--done" }, m + ": finished with sets missing: the number in orange, the icon green");
  }
});

test("in the browser, light and dark: the orange chip and its half circle, the preview's line, borders and Continue workout, the ring on the coach's Clients page filled by the sets, the Notifications badge, Progress's disc", () => {
  scene(look);
  for (const m of ["light", "dark"]) {
    const o = look[m];
    assert.deepStrictEqual(o.chip, { words: "Upper body", half: true, own: true }, m + ": the chip");
    assert.deepStrictEqual([o.preview.go, /^Unfinished · \w+, \w+ \d+(, \d{4})?$/.test(o.preview.day), o.preview.color, /\bst-part\b/.test(o.preview.cls), o.preview.edge], ["Continue workout", true, "--part", true, "--part"], m + ": the preview: " + o.preview.day);
    assert.deepStrictEqual(o.pin, { words: "In progress", color: "--done", ring: "--done", part: 0.56, around: true, start: true, say: "Alex, Upper body, in progress, 14 of 25 sets", other: 1 }, m + ": the coach's Clients page: 14 of 25 is 0.56 of the ring");
    assert.deepStrictEqual(o.pinBig, { usual: 1, lines: 2, whole: true }, m + ": \"In progress\" under the circle on two lines at the largest Text Size, never \"In prog\u2026\" (check round 1, B5)");
    assert.deepStrictEqual(o.inbox, { say: "Alex Moreno, Unfinished Upper body · 14 of 25 sets, Yesterday", cls: "ib-kind part", bg: "--part", svg: true }, m + ": Notifications");
  }
  assert.strictEqual(look.disc.color, "--part");
});

test("in the browser: the icon goes from full to 38% and back, moving nothing; still and full with Reduce Motion, the words the same; nothing cut at 320 points and the largest Text Size", () => {
  scene(look); assert.ok(look.flash.lo < 0.45 && look.flash.hi > 0.95, JSON.stringify(look.flash)); assert.strictEqual(look.flash.moves, "none");
  for (const [k, w] of [["lifted", "a row lifted by a touch and hold"], ["under", "the page the swipe back uncovers"]]) assert.ok(look[k].seen && look[k].off < 0.06, w + " breathes on, no jump (check round 2, D-2): " + JSON.stringify(look[k]));
  assert.deepStrictEqual([look.still.anim, look.still.opacity, /14 of 25 sets/.test(look.still.sec)], ["none", "1", true]); assert.deepStrictEqual(look.small, { sec: true, apart: true, inside: true, page: true, own: 1 }, "at 320 points, \"14 of 25\" in one piece, nothing cut");
  assert.deepStrictEqual([look.day320, look.day375], [{ words: "Unfinished \u00b7 14 of 25 sets", own: 1, all: 1, cut: false }, { words: "Unfinished \u00b7 14 of 25 sets", own: 1, all: 1, cut: false }], "a day's list at 320 and 375 points: the count whole, on a line of its own where it has no room beside the word (check round 1, B4: \"14 of\" over \"25 sets\")");
});

test("a set the coach completes before this device has heard of the client's own set in the very same exercise: the save finds it on the server and keeps when the client logged it, so Finish goes to that day (v400; the later time alone stood, and the workout went to its planned day); a set of the client's that is the later one, or a change of a weight alone, keeps nothing more", () => laterBy(ms(0, 12) - Date.now(), async () => {
  const srv = (iso) => iso.replace("Z", "+00:00"), sb = makeSupabase(); online(sb, false);
  try {
    const seed = (id, here, there, extra = {}) => { const base = W(id, day(-1), [row("1", 4, 4, srv(on(-1, 18)), { logSeq: 1 }), row("2", 4, 2, srv(on(-1, 18, 20)), { logSeq: 2 })]); sb.seed("ft_trainings", id, { ...base, rows: [base.rows[0], there] }, { client_id: "c1" }); maps.seenAt.set("trainings/" + id, "S0"); maps.seenDoc.set("trainings/" + id, JSON.stringify(base)); put({ ...JSON.parse(JSON.stringify(base)), rows: [JSON.parse(JSON.stringify(base.rows[0])), here], ...extra }); maps.trainerTouched.set(id, new Set(["r2"])); };
    const save = async (id) => { await fns.cloudBackend.set("trainings", id, JSON.parse(JSON.stringify(maps.trainings.get(id)))); return [sb.tables.ft_trainings.get(id).data, maps.trainings.get(id)]; };
    const theirs = (at) => row("2", 4, 3, srv(at), { logSeq: 3 }), typed = (at, n = 3) => row("2", 4, n, at, { logSeq: 2 }), early = on(0, 11, 50), late = on(0, 11, 55);
    seed("k", typed(late), theirs(early)); { const [there, live] = await save("k"); assert.deepStrictEqual([there.clientSetAt, live.clientSetAt, there.rows[1].loggedAt], [srv(early), srv(early), late], "the client's set of today under the coach's: kept, on the server and here"); }
    app.set({ view: { name: "training", id: "k" } }); drawn(() => fns.setFinished(true)); assert.deepStrictEqual([fns.effDate(maps.trainings.get("k")), maps.trainings.get("k").completedAt], [day(0), early], "and Finish goes by it: today, not the planned day"); quiet();
    seed("l", typed(early), theirs(late)); { const [there] = await save("l"); assert.deepStrictEqual([there.clientSetAt, there.rows[1].loggedAt], [undefined, srv(late)], "the client's is the later: it stands on the exercise itself"); }
    seed("w", { ...typed(srv(on(-1, 18, 20)), 2), weights: ["60", "62.5"] }, theirs(early)); { const [there] = await save("w"); assert.deepStrictEqual([there.clientSetAt, there.rows[1].loggedAt], [undefined, srv(early)], "a weight changed alone: likewise"); }
    seed("t", typed(late), theirs(early), { clientSetAt: srv(on(-1, 18, 20)) }); { const [there] = await save("t"); assert.strictEqual(there.clientSetAt, srv(early), "an older one kept already gives way to it"); }
    // two of the coach's devices, each with a client's set under its own: what this one kept, what the other had kept on the server meanwhile, what was kept when this one last read it
    const two = async (id, here, there, read, noCopy) => { seed(id, typed(srv(on(-1, 18, 20)), 2), typed(srv(on(-1, 18, 20)), 2)); for (const [t, at] of [[maps.trainings.get(id), here], [sb.tables.ft_trainings.get(id).data, there]]) if (at) t.clientSetAt = srv(at); if (noCopy) maps.seenDoc.delete("trainings/" + id); else if (read) maps.seenDoc.set("trainings/" + id, JSON.stringify({ ...JSON.parse(maps.seenDoc.get("trainings/" + id)), clientSetAt: srv(read) })); const [a, b] = await save(id); assert.strictEqual(a.clientSetAt, b.clientSetAt, id); return a.clientSetAt; };
    assert.deepStrictEqual([await two("2a", on(-1, 9), early), await two("2b", early, on(-1, 9)), await two("2c", undefined, early), await two("2d", undefined, early, undefined, true), await two("2e", undefined, early, early)], [srv(early), srv(early), srv(early), srv(early), undefined], "the other's is the later; this one's is; the other's alone; with no copy read; taken off here (a child's) and unchanged there: off");
  } finally { offOver(); }
}));
test("a child under 13: when the child last logged a set in their own app is never kept on the workout, and goes from it once the record is a child's: a parent's Don't Allow clears what the child logged on the exercises alone (v400)", () => {
  const srv = (iso) => iso.replace("Z", "+00:00"), Y = new Date().getFullYear(), AT = "2026-12-12T09:00:00.000Z"; setup(false); app.set({ signedIn: true });
  const kid = { id: "kid", name: "Mia Park", first: "Mia", unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: AT, parent: { id: "p" } }, own = () => row("1", 4, 3, srv(on(-1, 18)), { logSeq: 1 });
  maps.clients.set("p", { id: "p", name: "Ava Chen", first: "Ava", unit: "lb", email: "ava@example.com" }); maps.clients.set("kid", kid);
  try {
    const over = (cid) => { const r = own(), t = { ...W("x", day(-1), [r]), clientId: cid }; fns.keepOwn(t, r); return t.clientSetAt; };
    assert.deepStrictEqual([over("c1"), over("kid")], [srv(on(-1, 18)), undefined], "kept for a client; never for a child");
    put({ ...W("a", day(-1), [own()]), clientId: "kid", clientSetAt: srv(on(-1, 18)) }); put({ ...W("b", day(-1), [own()]), clientId: "kid" }); put(W("c", day(-1), [own()], { clientSetAt: srv(on(-1, 18)) })); maps.dirty.clear(); fns.kidsPass();
    const has = (id) => "clientSetAt" in maps.trainings.get(id), sent = (id) => maps.dirty.has("trainings/" + id) || maps.timers.has("trainings/" + id);
    assert.deepStrictEqual(["a", "b", "c"].map((id) => [has(id), sent(id)]), [[false, true], [false, false], [true, false]], "the child's goes, and is saved so; one with none, and another client's, are left alone");
    maps.dirty.clear(); quiet(); maps.clients.get("kid").email = "mia@example.com"; maps.trainings.get("b").clientSetAt = srv(on(-1, 18)); fns.kidsPass(); assert.strictEqual(has("b"), true, "a record only read as under 13 (a sign-in of its own, no parent chosen yet) keeps it, as it keeps its files");
    // a backup from before the record was made a child's (the check of 28 Dec 2026, J-4: picked, it asked to replace the workout for that time alone, every time, and wrote it back)
    const clone = (x) => JSON.parse(JSON.stringify(x)), [P, K, C, TK, TC] = [1, 2, 3, 4, 5].map((n) => "5e4d3c2b-" + String(n).repeat(4) + "-4a2b-8c3d-4e5f6a7b8c9d"), who = clone({ [P]: { id: P, name: "Ava Chen", unit: "lb", email: "ava@example.com" }, [K]: { ...kid, id: K, email: undefined, parent: { id: P } }, [C]: { id: C, name: "Bob Stone", unit: "lb" } }), work = { [TK]: { ...W(TK, day(-1), [own()]), clientId: K }, [TC]: { ...W(TC, day(-1), [own()]), clientId: C } };
    for (const c of Object.values(who)) { maps.clients.set(c.id, clone(c)); maps.seenAt.set("clients/" + c.id, "S0"); } for (const t of Object.values(work)) { put(clone(t)); maps.seenAt.set("trainings/" + t.id, "S0"); } maps.dirty.clear();
    const file = { app: "fiala-trainings", format: 1, clients: who, trainings: Object.fromEntries(Object.values(work).map((t) => [t.id, { ...t, clientSetAt: srv(on(-1, 18, 5)) }])) }, pick = () => fns.planRestore(clone(file));
    { const p = pick(); assert.deepStrictEqual(p.ts.map((t) => t.id), [TC], "the child's workout differs by it alone: nothing to restore there; another client's does"); fns.applyRestore(p); quiet(); assert.deepStrictEqual([has(TK), maps.trainings.get(TC).clientSetAt], [false, srv(on(-1, 18, 5))]); }
    maps.trainings.delete(TK); fns.applyRestore(pick()); quiet(); assert.deepStrictEqual([maps.trainings.has(TK), has(TK)], [true, false], "gone from here since: it comes back without it");
  } finally { maps.dirty.clear(); quiet(); app.set({ signedIn: false }); app.reset(); }
});
test("in the browser, the coach's Coach view: yesterday's workout opened today and Finish early tapped (the owner's \"Yes fix it\", 28 Dec 2026): with nothing logged by the client since it counts yesterday; with one more set by the client today, today, also when the coach completes that exercise's last set first; and one of two days ago, that set logged yesterday and the last one by the coach today, yesterday", () => {
  for (const [who, o, want] of [["nothing since", finNone, ["yesterday", 2, "client", null]], ["one more set by the client", finSet, ["today", 3, "client", null]], ["and the last one completed by the coach", finTyped, ["today", 4, "coach", "today"]], ["the client's yesterday, the coach's today", finLater, ["yesterday", 4, "coach", "yesterday"]]]) {
    scene(o); assert.deepStrictEqual([o.asked, o.day, o.sets, o.mark, o.kept, o.by], ["Finish this workout early?", ...want, null], who); assert.ok(o.words.startsWith("\u2713 Finished \u00b7 " + o.said), who + ": " + o.words + " / " + o.said);
  }
});

test("a workout opened again lands on its current exercise, right under the top bar (\"make sure it opens up in the workout in the current exercise\"): the client's app, the coach's Coach view and Client view, from Today and from Unfinished", () => {
  for (const [who, o, client] of [["the client's app", opClient, true], ["Coach view", opCoach, false], ["Client view", opCview, true]]) {
    scene(o); assert.deepStrictEqual([o.mid.look, o.mid.at["3"], o.left.at["3"], o.back], [client, 12, 12, "client"], who + ": exercise 3, 12 points under the bar"); assert.ok(o.mid.at["1"] < 0, who + ": what is done a scroll up");
    assert.deepStrictEqual([o.nonePreview, o.none.view, o.none.y], [["client", "Upper body"], "training", 0], who + ": one not begun: its preview (v405), and by Start workout the page at its top, as before"); assert.ok(o.all.finish >= 0 && o.all.finish <= 80, who + ": every set done: Finish workout in sight, " + o.all.finish);
  }
});

test("a keyboard's first Tab on a workout just opened goes on inside its current exercise, the page staying there (it went to the title, the page thrown to its top), a sync's redraw between them or not; from a client's note, inside the note's; until then nothing in the cards has the focus, which would hold the client's new sets back; once something is pressed on the page, Tab is the browser's own (check round 1, B3)", () => {
  for (const [who, o] of [["the client's app", opClient], ["Coach view", opCoach], ["Client view", opCview]]) {
    scene(o); const k = o.keys; assert.deepStrictEqual([k.at, k.free, k.next, Math.abs(k.y2 - k.y) <= 2], [12, true, "3", true], who + ": " + JSON.stringify(k));
    assert.ok(k.nudged[0] === "3" && k.nudged[1] > 100 && Math.abs(k.nudged[2]) <= 2, who + ": scrolled a little first, the same: " + JSON.stringify(k)); assert.ok(k.top[0] !== "3" && k.top[1] === 0 && k.top[2] === 0, who + ": scrolled up to the page's top first, Tab is the browser's own, the page still (check round 2, D-4: thrown back down to the card): " + JSON.stringify(k));
    assert.deepStrictEqual([k.touch, k.touchY], ["3", true], who + ": opened by a finger or a mouse, the same: " + JSON.stringify(k)); assert.notStrictEqual(k.pressed, "3", who + ": a press on the page's last card first: " + JSON.stringify(k));
  }
  for (const o of [opCoach, opCview]) assert.deepStrictEqual([o.keyNote.at["1"], o.keyNote.next], [12, "1"], JSON.stringify(o.keyNote));
});

test("Coach | Client pressed on a workout that stands on its current exercise keeps it there, whichever look it is opened in; scrolled elsewhere, the page stays where it is (check round 1, B2)", () => {
  for (const [who, o, to] of [["Coach view", opCoach, true], ["Client view", opCview, false]]) {
    scene(o); assert.deepStrictEqual(o.seg.map((x) => [x.look, x.at["3"]]), [[to, 12], [!to, 12]], who + ": the other look and back, exercise 3 under the bar each time: " + JSON.stringify(o.seg)); assert.deepStrictEqual(o.segTop, [to, 0], who + ": at the top, it stays there");
  }
});

test("a workout opened from a client's note goes to the exercise the note is on, not to the current one", () => {
  for (const o of [opCoach, opCview]) { scene(o); assert.deepStrictEqual([o.note.view, o.note.at["1"], o.note.at["3"] > 100], ["training", 12, true], JSON.stringify(o.note)); assert.ok(o.note.far <= o.note.y + 2, "it goes there from the top, never past it to the current one on the way: " + JSON.stringify(o.note)); }
});

test("the client's app: opened from the preview's Continue workout too; with a warm-up set alone, on the warm-up; with only the last exercise left, the page's end; a finished one at its top", () => {
  scene(opClient); assert.strictEqual(opClient.preview.at["3"], 12, "the preview"); assert.strictEqual(opClient.warm.at.w, 12, "the warm-up"); assert.ok(opClient.last.finish >= 0 && opClient.last.at["6"] > 0, "the last exercise and Finish both in sight"); assert.strictEqual(opClient.done.y, 0, "finished");
});

test("the page is the person's from the first touch: a scroll in the first moment stands, a sync's redraw later moves nothing, and Back finds the list where it was", () => {
  scene(opClient); assert.strictEqual(opClient.touched, 100); assert.strictEqual(opClient.redraw, 0); assert.deepStrictEqual(opClient.keeps, [60, 60]);
});

test("an exercise's last set completed, then Back, or another workout opened, while the page still glides to the next exercise: the glide ends with its page (check round 1, B1; older)", () => {
  const { glideBack: b, glideOther: o } = scene(opClient);
  assert.deepStrictEqual([b.moved, b.view, Math.abs(b.lo - b.y0) <= 2, Math.abs(b.hi - b.y0) <= 2], [true, "client", true, true], "Back: the list stays where it was: " + JSON.stringify(b));
  assert.deepStrictEqual([o.moved, o.id, o.at.w, o.hi - o.lo <= 2], [true, "t3", 12, true], "another workout: on its own current exercise, the warm-up, and still: " + JSON.stringify(o));
});

test("the app opened again on the workout it was closed on lands on the same exercise, at once and a second later, in all three views; one not begun at its top", () => {
  scene(boot); for (const [k, client] of [["client", true], ["coach", false], ["cview", true]]) assert.deepStrictEqual([boot[k].soon.view, boot[k].soon.look, boot[k].soon.at["3"], boot[k].later.at["3"]], ["training", client, 12, 12], k); assert.deepStrictEqual([boot.none.soon.y, boot.none.later.y], [0, 0]);
});

test("at a larger Text Size too the page stands on its current exercise from the first frame it is painted (check round 5, H-2: up to 57 points off for one, then it snapped there)", () => {
  scene(sizes); for (const k of ["client", "coach"]) assert.ok(sizes[k].size > 22 && sizes[k].frames > 5 && sizes[k].at.length === 1 && parseInt(sizes[k].at[0], 10) > 500, k + ": " + JSON.stringify(sizes[k]));
});

test("on a small phone, its last exercise the current one, the page opens at its very end and stands there from the first frame it is painted, in six openings (check round 5, H-2's other half: each card's late measuring pulled it up 26 points for one)", () => {
  scene(sizes); const e = sizes.end; assert.ok(e.size > 18.5 && e.size < 20 && e.frames > 30 && e.left < 2 && e.at.length === 1, JSON.stringify(e));
});

test("a page standing at its end, the last exercise's place, stays there as it is drawn again (a sync's redraw; check round 5, older: it stood a line of each long name higher after it, 42 to 63 points), in the client's look and the coach's", () => {
  scene(sizes); assert.deepStrictEqual([sizes.client.hop, sizes.end.hop, sizes.coach.hop], [[0], [0], [0]]); assert.deepStrictEqual([sizes.client.mid, sizes.coach.mid], [[0], [0]], "nor anywhere on it (check round 5, H-5, older: in Chrome each redraw, Complete set's too, threw it a line of each long name above)");
});

test("every exercise's name on two or three lines, the usual Text Size: neither a redraw nor a tap on Complete set moves the page where it opened, in any painted frame, in the client's look and the coach's (check round 5, H-5: 96 and 80 points in Chrome, and 88 with the names let go all at once); the browser's own hold on the page is off from a redraw until 0.3 s after the last one (in Safari it moved the page 22 points), then on again", () => {
  scene(sizes); for (const l of [sizes.long, sizes.longCoach]) { assert.deepStrictEqual(l.hold, ["auto", "none", "none", "auto"]); assert.ok(l.y > 400 && l.frames > 20 && l.lines.length === 8 && l.lines.every((x) => x > 60), JSON.stringify(l)); assert.deepStrictEqual([l.redraw, l.again, l.set, l.n], [[0], [0], [0], [2, 3]], JSON.stringify(l)); }
});

test("standing in the middle of a workout, what comes or goes above its cards moves nothing in sight, in any painted frame: another workout of the day, a title of two lines, the client's limits, with cards changed too or not, short names or long, the browser holding the page itself or not (check round 5, H-8, older in Safari: 44, 58 and 94 points); at the page's top, where it comes in sight, the page stays", () => {
  for (const [who, s, steps] of [["the client's app", aboveClient, { pill: 40, title: 58 }], ["the coach's view", aboveCoach, { pill: 44, title: 58, limits: 56 }]]) { scene(s); for (const k of ["short", "short no hold", "long", "long no hold"]) for (const [name, tall] of Object.entries(steps)) for (const cards of ["", " alone"]) {
    const [on, off] = [s[k][name + cards], s[k][name + (name === "title" ? " back" : " gone") + cards]]; assert.deepStrictEqual([on, off], [[0, tall], [0, -tall]], who + ", " + k + " names, " + name + (cards || " and a card") + ": how far the card in view moved, and how much taller the page above the cards: " + JSON.stringify([on, off])); } assert.deepStrictEqual([s.short.top, s["long no hold"].top], [[0, 0], [0, 0]]); }
});

test("the phone turned, or its Text Size changed, within a third of a second of a redraw (Complete set, a sync): the page keeps its place as it does at any other time (check round 5, H-12: the browser's hold on it was still off then, 48 to 206 points)", () => {
  for (const [who, s] of [["the client's app", aboveClient], ["the coach's view", aboveCoach]]) { scene(s); assert.deepStrictEqual(s.turn[0], s.turn[1], who + ": turned on its side, and back"); assert.ok(s.turn[1].every((x) => Math.abs(x) <= 30), JSON.stringify(s.turn)); for (const k of [0, 3]) assert.deepStrictEqual([s.size[k], s.size[k + 1]], [s.size[k + 2], s.size[k + 2]], who + ": the Text Size " + (k ? "usual again" : "larger")); }
  assert.ok(aboveClient.size.every((x) => Math.abs(x) <= 7), "H-13: one name at a time answered for, at any moment: " + JSON.stringify(aboveClient.size));   // (the coach's look, its cards taller, moves by up to 97 at a larger one, as v396)
});

test("a page pulled past its end, as an iPhone's bounce does: a sync that changes nothing leaves its scroll alone (check round 5, H-14: it was put back at once, the bounce cut short)", () => {
  scene(aboveClient); scene(aboveCoach); assert.deepStrictEqual([aboveClient.bounce, aboveCoach.bounce], [[], []]);
});

test("long names: the page is where it belongs right after it is drawn, the names at their own height by then: Reorder's Done leaves the card at the top where it is, an exercise's last set with Reduce Motion brings the next one right under the top bar, + Add exercise is there at once, no glide (check round 5, H-9 to H-11: up to 180 points off, or sliding there for a third of a second)", () => {
  scene(aboveCoach); scene(aboveClient); assert.deepStrictEqual([aboveCoach.done.map((x) => x[1]), aboveCoach.next, aboveClient.next, aboveCoach.add], [[0, 0], [4, 12, true], [4, 12, true], [true, 2, true]]);
});

test("the calendar strip under the swipe back moves with what changed (check round 5, H-1, older: its chips stayed on the old days, and with one more the page under it landed 19 points lower): the client finishing yesterday's Unfinished one today, a workout moved off today, one given another name and day, one added", () => {
  scene(unDays); const { today, finished, moved, added } = unDays, on = (o) => (o.under.days[today] || []).map((x) => x.replace(/ day-ev/, ":")).sort();
  assert.deepStrictEqual([on(finished), on(moved), on(added)], [["p1 Push day: done", "t1 Upper body: plan"], ["p1 Push day: done"], ["p1 Push day: done", "t2 Intervals: plan", "t3 Core: plan"]]);
  assert.deepStrictEqual([finished.under, moved.under, added.under], [finished.landed, moved.landed, added.landed]);
});

test("left scrolled to its end, the phone's Text Size made smaller meanwhile: the client's page and the Clients page stand under the swipe back at the end they land on (check round 5, older: up to 92 points off)", () => {
  scene(unDays); const { small, at, y0, homeSmall, homeAt, homeY0 } = unDays; assert.deepStrictEqual([at[0] === at[1] && at[0] < y0 - 20, homeAt[0] === homeAt[1] && homeAt[0] < homeY0 - 20], [true, true], JSON.stringify([y0, at, homeY0, homeAt])); assert.deepStrictEqual([small.under, homeSmall.under], [small.landed, homeSmall.landed]);
});

test("another client's page under this one (the way back of a message's banner): a swipe begun over it and let go leaves Up next and the Missed card as they were opened here (check round 5, H-3: folded at the next sync)", () => {
  scene(unDays); const { folds, over } = unDays; assert.ok(over && over.rows.some((r) => /Push day/.test(r)), "the other's page was drawn under it"); assert.ok(folds[0][0] === "c2" && folds[0][1] === 2 && folds[0][2] > 3 && folds[0][3] > 0, JSON.stringify(folds)); assert.deepStrictEqual(folds[1], folds[0]);
});

test("Unread and the red number on the Coaching tab under the swipe back say what was read since, and History what Resume workout took out of it (check round 5, older: the row stood there until the page landed, the rows under it 85 points lower)", () => {
  scene(unNews); const { first, letgo, read, tab, hist, resumed, histBack, pageBack } = unNews, says = (o) => o.rows.map((r) => r.split(" @")[0].replace(/ \u203a$/, ""));
  assert.deepStrictEqual([first.rows.length, says(first).filter((r) => /Unfinished/.test(r)).length, says(read.under).filter((r) => /Unfinished/.test(r)).length, read.under.rows.length], [2, 1, 0, 1]); assert.deepStrictEqual([letgo, read.under], [read.landed, read.landed]);
  assert.deepStrictEqual([hist.page, hist.rows.length, tab.red, resumed.slice(0, 2), histBack.under.page, histBack.under.rows.length, pageBack.under.page, pageBack.under.red], ["vHistory", 1, "1", ["training", null], "vHistory", 0, "vClient", ""]); assert.deepStrictEqual([histBack.under, pageBack.under], [histBack.landed, pageBack.landed]);
});

test("the Clients page under the swipe back: a client's package words and the purple dot as they are now (check round 5, H-7, older: \"0 of 10\" and the dot of news just read stood there until the page landed), and a client's new name", () => {
  scene(unNews); const { home0, home, renamed } = unNews, says = (o) => o.rows.map((r) => r.split(" @")[0]);
  assert.deepStrictEqual([says(home0), says(home.under), says(renamed.under)].map((x) => x.map((r) => r.replace(/^[A-Z]{2} /, ""))), [["Alex Moreno 0 of 10 \u2022", "Ava Chen"], ["Alex Moreno 1 of 10", "Ava Chen"], ["Alexandra Moreno 1 of 10", "Ava Chen"]]); assert.deepStrictEqual([home.under, renamed.under], [home.landed, renamed.landed]);
});

test("the client's swipe back uncovers the page as it will land (check round 3, F-2): after a set the row green with its count and In progress at the title; an Unfinished one gone on with already on Today, its chip purple; a swipe let go and begun again too", () => {
  scene(unClient); const wd = (new Date().getDay() + 6) % 7, strip = (p1) => [...(wd ? [p1] : []), "t1 day-ev plan", ...(wd < 5 ? ["t2 day-ev plan"] : [])];   // (this week's days, Monday to Sunday: yesterday's is on last week's on a Monday, the one two days on is on next week's at a weekend)
  const { letgo, today, letgo2, left } = unClient, t1 = (n, y) => "t1 going In progress, 7:30 AM \u00b7 " + n + " of 25 sets @" + y;
  assert.deepStrictEqual([letgo.view, letgo2.view, letgo.under.todayList, today.under.todayList, today.under.tag, today.under.chips], ["training", "training", [t1(1, 595)], [t1(2, 595)], 1, strip("p1 day-ev part")]);
  assert.deepStrictEqual([left.under.partList, left.under.todayList.map((x) => x.split(" @")[0]), left.under.chips], [undefined, ["p1 going In progress, 15 of 25 sets", t1(2, 0).split(" @")[0]], strip("p1 day-ev plan")]);
  assert.deepStrictEqual([today.under, left.under, letgo2.under], [today.landed, left.landed, left.landed], "not a word nor a row moves as the page lands");
});

test("the same on a page scrolled to its end (check round 3, F-2): shorter by the Unfinished card, it lands at its new end, and the picture under the finger stands there already", () => {
  scene(unShort); assert.ok(unShort.end[0] === unShort.end[1] && unShort.end[0] < unShort.end0 - 20, "the page got shorter and lands at its end: " + JSON.stringify([unShort.end0, unShort.end]));
  assert.deepStrictEqual([unShort.letgo2.under, unShort.left.under], [unShort.left.landed, unShort.left.landed]);
});

test("the coach's swipes back to the client's page and to Today's circles (check round 3, F-2), the client logging sets or finishing meanwhile: the row, the ring, the tick and History's count stand there before the pages land", () => {
  scene(unCoach); const { first, page, home, done, doneHome } = unCoach;
  assert.deepStrictEqual([first, page.under.todayList.map((x) => x.split(" @")[0]), home.under.map((x) => x.split(" progress")[0]), done.under.todayList, done.under.hist.split(" @")[0], doneHome.under.map((x) => x.split(":")[0])], [["plan Alex: 7:30 AM "], ["t1 going In progress, 7:30 AM \u00b7 6 of 25 sets"], ["going Alex: In"], undefined, "1 workout", ["done Alex"]]);
  assert.deepStrictEqual([page.under, home.under, done.under, doneHome.under], [page.landed, home.landed, done.landed, doneHome.landed]);
});

test("the coach takes yesterday's last exercise away to put another in its place: the app leaves the workout alone for ten minutes (check round 5, G-25: with nothing left to do for that moment, it was finished in between, and the new exercise landed in a finished workout); then it is finished as any other, and one whose sets came in late is at once", async () => {
  const sat = on(5, 18), d5 = day(5), rows = () => [row("1", 2, 2, sat), row("2", 2, 2, sat), row("3", 2, 2, sat), row("4", 2, 0)], sun = ms(6, 10), pass = () => { fns.autoFinishPass(); return maps.trainings.get("rep"); }, cut = (t) => ({ ...t, rows: t.rows.slice(0, 3) });
  const seen = (client, t = W("rep", d5, rows())) => { setup(client); put(t); assert.strictEqual(pass().completedAt, null, "sets of it still to do"); return t; };
  for (const client of [false, true]) for (const [how, change] of [["on this device", (t) => { t.rows.pop(); }], ["by another device, brought by a sync", (t) => { put(cut(t)); }]]) {
    const why = (client ? "the client's app" : "the coach's app") + ", " + how;
    await laterBy(sun - Date.now(), () => { const t = seen(client); change(t); assert.strictEqual(pass().completedAt, null, why + ": every set done for the moment, left alone"); });
    await laterBy(sun + 8000 - Date.now(), () => { const t = maps.trainings.get("rep"); t.rows.push(row("5", 3, 0)); assert.deepStrictEqual([pass().completedAt, workoutStatus(t, fns.today())], [null, "unfinished"], why + ": another in its place, the workout open for the client"); t.rows.pop(); assert.strictEqual(pass().completedAt, null, why + ": and that one taken away too"); });
    await laterBy(sun + 9 * 6e4 - Date.now(), () => assert.strictEqual(pass().completedAt, null, why + ": nine minutes on"));
    await laterBy(sun + 11 * 6e4 - Date.now(), () => { const t = pass(); assert.deepStrictEqual([t.completedAt, t.completedBy], [sat, "auto"], why + ": then finished, on the day it was trained"); }); quiet();
  }
  // the sets themselves came in late, the plan as it was: at once
  await laterBy(sun - Date.now(), () => { seen(false, W("rep", d5, [row("1", 2, 2, sat), row("2", 2, 1, sat)])); put(W("rep", d5, [row("1", 2, 2, sat), row("2", 2, 2, sat)])); assert.strictEqual(pass().completedAt, sat, "the client's last sets, sent this morning"); }); quiet();
  // after a launch nothing was seen: the server's stamp of the record tells, in the coach's app
  for (const [why, ago, sent, done] of [["changed three minutes ago", 3, false, null], ["changed last night", 14 * 60, false, sat], ["sent by this very launch: sets logged with no signal", 1, true, sat]]) {
    await laterBy(sun - Date.now(), () => { setup(false); const id = "rep" + ago; put({ ...cut(W("rep", d5, rows())), id }); maps.seenAt.set("trainings/" + id, new Date(Date.now() - ago * 6e4).toISOString()); if (sent) maps.confirmedAt.set("trainings/" + id, Date.now() - 2000); fns.autoFinishPass(); assert.strictEqual(maps.trainings.get(id).completedAt, done, "after a launch: " + why); maps.seenAt.delete("trainings/" + id); maps.confirmedAt.delete("trainings/" + id); }); quiet();
  }
});

test("a device asleep since before that change, the coach's Mac or the client's phone, gives it the ten minutes too, from its own first look (check round 5, G-27: it finished the workout as it woke, and the exercise added seconds later landed in a finished one), and again from a further cut; so does one started again before the change was sent; sets of a workout not begun before, all sent the next morning, are no cut: finished at once", async () => {
  const sat = on(5, 18), d5 = day(5), rows = () => [row("1", 2, 2, sat), row("2", 2, 2, sat), row("3", 2, 2, sat), row("4", 2, 0)], sun = ms(6, 10), min = 6e4, pass = () => { fns.autoFinishPass(); return maps.trainings.get("rep").completedAt; };
  for (const client of [false, true]) {
    const why = client ? "the client's phone" : "the coach's Mac", at = (m, fn) => laterBy(sun + m * min - Date.now(), fn);
    await laterBy(ms(5, 20) - Date.now(), () => { setup(client); put(W("rep", d5, rows())); assert.strictEqual(pass(), null, "its last look, Saturday evening"); });
    await at(0, () => { put(W("rep", d5, rows().slice(0, 3))); assert.strictEqual(pass(), null, why + " wakes on the shorter plan: left alone"); });
    await at(9, () => { assert.strictEqual(pass(), null, why + ": nine minutes on"); put(W("rep", d5, rows().slice(0, 2))); assert.strictEqual(pass(), null, why + ": and one more taken away"); });
    await at(18, () => assert.strictEqual(pass(), null, why + ": nine minutes after that one")); await at(19.5, () => assert.strictEqual(pass(), sat, why + ": then finished, on the day it was trained")); quiet();
  }
  await laterBy(ms(5, 12) - Date.now(), () => { setup(false); put(W("rep", d5, [row("1", 2, 0), row("2", 2, 0)])); assert.strictEqual(pass(), null, "not begun"); });
  await laterBy(sun - Date.now(), () => { put(W("rep", d5, [row("1", 2, 2, sat), row("2", 2, 2, sat)])); maps.seenAt.set("trainings/rep", new Date(Date.now() - 2000).toISOString()); assert.strictEqual(pass(), sat, "trained whole with no signal, sent this morning"); }); quiet();
  await laterBy(sun - Date.now(), () => { setup(false); const k = "trainings/rep"; put(W("rep", d5, rows().slice(0, 3))); maps.dirty.set(k, 1); maps.seenDoc.set(k, JSON.stringify(W("rep", d5, rows()))); fns.awaySeed(); maps.dirty.clear(); maps.confirmedAt.set(k, Date.now()); assert.strictEqual(pass(), null, "taken away with no signal, the app started again, then sent"); maps.confirmedAt.delete(k); maps.seenDoc.delete(k); }); quiet();
});

test("the ten minutes a shorter plan is given hold over an app closed and opened again (check round 5: a client's phone finished the workout as it opened), and on the coach's Clients page the client's circle says so meanwhile, its ring full (H-6: \"No workouts today\", the client's page saying In progress)", async () => {
  const sat = on(5, 18), d5 = day(5), rows = () => [row("1", 2, 2, sat), row("2", 2, 2, sat), row("3", 2, 0)], sun = ms(6, 10), pass = () => { fns.autoFinishPass(); return maps.trainings.get("rep").completedAt; }, again = () => { maps.hadLeft.clear(); fns.awaySeed(); };
  const ring = () => { app.set({ clientMode: false, myClientId: null }); const o = fns.todayOf(maps.clients.get("c1"), fns.today()); return o && [o.st, o.sets.done, o.sets.of]; };
  for (const client of [true, false]) {
    const who = client ? "the client's app" : "the coach's app", at = (m, fn) => laterBy(sun + m * 6e4 - Date.now(), fn); localStorage.removeItem("fiala.cuts");
    await at(0, () => { setup(client); put(W("rep", d5, rows())); assert.strictEqual(pass(), null); put(W("rep", d5, rows().slice(0, 2))); assert.strictEqual(pass(), null, who + ": the shorter plan, left alone"); if (!client) assert.deepStrictEqual(ring(), ["going", 4, 4], "the circle"); });
    await at(6, () => { again(); assert.strictEqual(pass(), null, who + ": opened again six minutes on"); if (!client) assert.deepStrictEqual(ring(), ["going", 4, 4]); });
    await at(11, () => { again(); assert.strictEqual(pass(), sat, who + ": and after the ten, finished"); if (!client) assert.strictEqual(ring(), null, "no circle for a workout of yesterday's"); }); quiet();
    // one with every set done and nothing taken away: at once, however often the app is opened
    await at(0, () => { localStorage.removeItem("fiala.cuts"); setup(client); put(W("rep", d5, rows().slice(0, 2))); again(); assert.strictEqual(pass(), sat, who + ": a whole one, the next morning"); }); quiet();
  }
  const src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8"); assert.strictEqual(src.split("localStorage.removeItem(TAPPED); localStorage.removeItem(CUTS);").length - 1, 4, "it goes with the account"); localStorage.removeItem("fiala.cuts");
});

test("left unfinished and read, moved to a later day for the rest, nothing done on that day, finished by the app, then resumed, by mistake or for one more set: the coach's uncleared Unfinished notification of that later day stays until it is cleared (check round 5: it went by itself, Resume workout having put the workout back on the day it was trained on)", async () => {
  const sun = on(7, 17), d7 = day(7), d10 = day(10), fri = ms(12, 10), last = on(12, 10, 20), next = ms(13, 8), c = () => maps.clients.get("c1"), news = () => { app.set({ clientMode: false, myClientId: null }); return fns.clientNews(c()).others.map((o) => [o.k, fns.localIso(new Date(o.at))]); }, at = (ms, fn) => laterBy(ms - Date.now(), fn);
  const seed = (date, read) => { setup(true); c().seenOther = read; return put(W("q", date, [row("1", 4, 4, sun), row("2", 4, 2, sun)], { completedAt: sun, completedBy: "auto", autoAt: on(12, 0, 1) })); };
  const resume = (t) => { app.set({ clientMode: true, myClientId: "c1", view: { name: "training", id: t.id } }); drawn(() => fns.setFinished(false, true)); app.set({ view: { name: "client", id: "c1" } }); quiet(); maps.dirty.clear(); };
  for (const more of [false, true]) for (const mark of ["part/q@" + d7, "part/q@" + d7 + "/" + sun]) {   // (the second: read by a coach in New York, after midnight there, that day still going on in Los Angeles)
    let t; await at(fri, () => { t = seed(d10, [mark]); assert.deepStrictEqual(news(), [["part", d10]], "read as left on Sunday, not since"); resume(t); assert.deepStrictEqual([t.completedAt, t.date, maps.pendingMove.has("q")], [null, d10, false], "open again on the day it was moved to, as before the app finished it"); });
    if (more) Object.assign(t.rows[1], { setsDone: 3, loggedAt: last, editedAt: last });
    await at(fri + 90 * 6e4, () => { fns.autoFinishPass(); quiet(); assert.deepStrictEqual([t.completedAt, t.completedBy], [more ? last : sun, "auto"], more ? "finished an hour on, at that set" : "nothing done: the old finish back"); assert.deepStrictEqual(news(), [["part", d10]], more ? "one more set" : "resumed by mistake"); fns.clearUnread(c()); assert.deepStrictEqual(news(), [], "cleared"); quiet(); });
    await at(next, () => assert.deepStrictEqual(news(), [], "for good"));
    await at(fri, () => { t = seed(d10, [mark, "part/q@" + d10]); assert.deepStrictEqual(news(), []); resume(t); }); if (more) Object.assign(t.rows[1], { setsDone: 3, loggedAt: last, editedAt: last });
    await at(fri + 90 * 6e4, () => { fns.autoFinishPass(); quiet(); assert.deepStrictEqual(news(), [], "cleared before the Resume: nothing new"); });
  }
  await at(fri, () => { const t = seed(day(12), ["part/q@" + d7]); resume(t); assert.deepStrictEqual([t.date, maps.pendingMove.has("q")], [d7, true], "one planned for today still goes to the day it was trained on, as since v395"); quiet(); });
  await at(fri, () => { const t = seed(d10, ["part/q@" + d7]); app.set({ clientMode: false, myClientId: null, view: { name: "training", id: "q" } }); drawn(() => fns.setFinished(false)); app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); assert.deepStrictEqual([t.completedAt, t.date, news()], [null, d7, []], "the coach's own Undo: on the day it was finished on, as ever, and no news to the coach"); quiet(); });
  // trained whole ahead of that day, finished by the app only days later, opened by the coach, who adds an exercise; then resumed, nothing done: nobody left it unfinished
  await at(fri, () => { setup(false); const t = put(W("w", d10, [row("1", 4, 4, sun), row("2", 4, 4, sun)], { completedAt: sun, completedBy: "auto", autoAt: on(12, 9) })); try { fns.go({ name: "training", id: "w" }); } catch (_) {} app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); t.rows.push(row("9", 3, 0)); assert.deepStrictEqual(news(), []); resume(t); assert.strictEqual(t.date, d10); });
  await at(next, () => assert.deepStrictEqual([fns.todoState(maps.trainings.get("w")), news()], ["part", []], "the next morning, before the old finish is back")); quiet();
});
