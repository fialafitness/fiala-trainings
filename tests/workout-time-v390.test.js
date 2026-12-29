// v390 (the owner's ask of 21 Dec 2026: "give me an option with a date for a workout to also add a time to the workout so I can also or the client can
// also schedule a time for a workout ... in coaches view in clients overview in todays tab it aligns by time and whenever client finishes a workout they
// move towards the end of todays line ... if a client doesnt have attached time they are automatically towards the end"; his picks after the pictures
// in .claude/mockups/workout-time/: A, Calendar's time beside the date, the look "3 · One line, icons" in both views, a time in Copy workout and a
// template's Use for client, Add Time on a held workout, the time in the preview, no line in his Inbox; "Build it"). A workout's time is "HH:MM" with
// no day and no zone (model.js TIME_RE), set by his save (touchState "time") or her own rule (client_set_time, client-time.sql). What only a browser
// shows (the line's look, the wheel, the copy sheet's row, a held row's menu) is in workout-time-v390-probe.mjs.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { validateBackup, TIME_RE, timeOf, TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };   // local days, never UTC
const W = (id, extra) => ({ id, clientId: "c1", title: "Legs", date: day(0), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: id + "r", label: "1", name: "Back squat", sets: 3, reps: "5", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }], ...(extra || {}) });
const setup = (clientMode, sb) => { app.reset(); app.set({ ...(sb ? { sb, backend: clientMode ? fns.clientBackend : fns.cloudBackend } : {}), signedIn: true, clientMode, myClientId: clientMode ? "c1" : null, tab: "workouts" }); maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb" }); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };

test("a time is a clock time, 24-hour, with no day: model.js reads only that", () => {
  for (const ok of ["00:00", "06:05", "17:30", "23:55", "12:59"]) assert.ok(TIME_RE.test(ok), ok);
  for (const bad of ["24:00", "7:30", "12:60", "17:30:00", "5 PM", "", " 17:30"]) assert.ok(!TIME_RE.test(bad), JSON.stringify(bad));
  assert.strictEqual(timeOf({ time: "17:30" }), "17:30"); assert.strictEqual(timeOf({ time: "5:30" }), "", "a time not in that shape is no time"); assert.strictEqual(timeOf({}), ""); assert.strictEqual(timeOf(null), "");
});

test("his time: set, changed, removed, marked his for the merge; never on a finished, skipped or template workout; a time not in shape changes nothing", () => {
  setup(false); maps.trainings.set("w1", W("w1"));
  assert.strictEqual(fns.setTime("w1", "17:30"), true); assert.strictEqual(maps.trainings.get("w1").time, "17:30");
  assert.ok(maps.trainerState.get("w1").has("time"), "his change: a save's merge keeps it over the server's"); assert.ok(maps.dirty.has("trainings/w1"), "saved");
  assert.ok(!maps.pendingTime.has("w1"), "his saves are whole: no client rule");
  assert.strictEqual(fns.setTime("w1", "17:30"), false, "the same time again changes nothing");
  assert.strictEqual(fns.setTime("w1", "7:30"), false, "nor a time not in shape"); assert.strictEqual(maps.trainings.get("w1").time, "17:30", "which leaves the time as it was");
  assert.strictEqual(fns.setTime("w1", "06:05"), true); assert.strictEqual(maps.trainings.get("w1").time, "06:05");
  assert.strictEqual(fns.setTime("w1", ""), true); assert.ok(!("time" in maps.trainings.get("w1")), "removed: no field left");
  maps.trainings.set("w2", W("w2", { completedAt: new Date().toISOString() })); assert.strictEqual(fns.setTime("w2", "09:00"), false, "finished: its time stays");
  maps.trainings.set("w3", W("w3", { skippedAt: new Date().toISOString() })); assert.strictEqual(fns.setTime("w3", "09:00"), false, "skipped: its time stays");
  maps.trainings.set("w4", W("w4", { clientId: TEMPLATES_ID })); assert.strictEqual(fns.setTime("w4", "09:00"), false, "a template has no time");
  assert.ok(!("time" in maps.trainings.get("w2")) && !("time" in maps.trainings.get("w3")) && !("time" in maps.trainings.get("w4")));
});

test("her time goes through her own rule (client_set_time): set, removed, a rule not installed keeps it on her phone, a refusal drops it, the queue outlives a relaunch", async () => {
  const sb = makeSupabase(); setup(true, sb);
  const calls = []; sb.rpcs.client_set_time = async (a) => { calls.push({ ...a }); return null; };
  maps.trainings.set("T", W("T"));
  assert.strictEqual(fns.setTime("T", "06:30"), true); assert.ok(maps.pendingTime.has("T"), "queued for her rule"); assert.ok(!maps.trainerState.has("T"), "no coach's mark on her phone");
  await fns.clientBackend.set("trainings", "T", JSON.parse(JSON.stringify(maps.trainings.get("T"))));
  assert.deepStrictEqual(calls, [{ p_training: "T", p_time: "06:30" }]); assert.ok(!maps.pendingTime.has("T"), "acknowledged");
  fns.setTime("T", ""); await fns.clientBackend.set("trainings", "T", JSON.parse(JSON.stringify(maps.trainings.get("T"))));
  assert.deepStrictEqual(calls[1], { p_training: "T", p_time: null }, "removed: null"); assert.ok(!maps.pendingTime.has("T"));
  delete sb.rpcs.client_set_time; fns.setTime("T", "07:00");
  await fns.clientBackend.set("trainings", "T", JSON.parse(JSON.stringify(maps.trainings.get("T"))));
  assert.strictEqual(app.get().timeMissing, true, "the rule not installed yet (client-time.sql not run)"); assert.ok(maps.pendingTime.has("T"), "kept on her phone until it is");
  fns.persistPending(); maps.pendingTime.clear(); fns.restorePending(); assert.ok(maps.pendingTime.has("T"), "and kept on the device across a relaunch");
  app.set({ timeMissing: false }); sb.rpcs.client_set_time = async () => { const e = new Error("not to do"); e.code = "P0001"; throw e; };
  await fns.clientBackend.set("trainings", "T", JSON.parse(JSON.stringify(maps.trainings.get("T"))));
  assert.ok(!maps.pendingTime.has("T"), "refused for good (P0001): dropped");
  await settle();
});

test("her time that timed out and is still out holds the next one back: the server takes the two in the order she set them", async () => {
  const sb = makeSupabase(); setup(true, sb); app.set({ saveWait: 40 });
  const server = { calls: [] }; let n = 0, release = null;
  sb.rpcs.client_set_time = async (a) => { n++; if (n === 1) await new Promise((r) => { release = r; }); server.calls.push(a.p_time); return null; };
  const t = W("T", { time: "07:00" }); maps.trainings.set("T", t);
  maps.dirty.set("trainings/T", 1); maps.pendingTime.add("T"); fns.flushOne("trainings", "T");
  await tick(90); assert.ok(maps.pendingTime.has("T"), "still queued after the timeout");
  t.time = "08:00"; maps.dirty.set("trainings/T", 2); maps.pendingTime.add("T"); fns.flushOne("trainings", "T"); await settle();
  assert.deepStrictEqual(server.calls, [], "8:00 waits: 7:00 can still land"); assert.ok(maps.pendingTime.has("T"));
  release(); await tick(30); await settle();
  assert.deepStrictEqual(server.calls, ["07:00", "08:00"], "7:00 first, then 8:00"); assert.ok(!maps.pendingTime.has("T"), "then acknowledged");
  app.set({ saveWait: undefined });
});

test("her phone keeps her time while it waits to be sent: a sync's copy without it never puts the old one back", () => {
  setup(true); maps.trainings.set("T", W("T", { time: "06:30" })); maps.pendingTime.add("T");
  fns.mergeDown(maps.trainings, "trainings", [{ id: "T", data: W("T", { title: "Legs" }), updated_at: "S2" }], true, Date.now());
  assert.strictEqual(maps.trainings.get("T").time, "06:30");
  maps.pendingTime.clear(); fns.mergeDown(maps.trainings, "trainings", [{ id: "T", data: W("T"), updated_at: "S3" }], true, Date.now());
  assert.ok(!("time" in maps.trainings.get("T")), "sent: the server's copy stands");
});

test("his save keeps the time she set meanwhile; his own change of it wins, a removal too", async () => {
  const sb = makeSupabase(); setup(false, sb);
  sb.seed("ft_trainings", "T", W("T", { title: "Old", time: "07:00" }), { client_id: "c1" }); maps.seenAt.set("trainings/T", "S0");   // she set 7:00 after this device last read it
  const local = W("T", { title: "New title" }); maps.trainings.set("T", local);
  await fns.cloudBackend.set("trainings", "T", JSON.parse(JSON.stringify(local)));
  let saved = sb.tables.ft_trainings.get("T").data; assert.strictEqual(saved.title, "New title"); assert.strictEqual(saved.time, "07:00", "her time survives his edit of the title");
  assert.strictEqual(maps.trainings.get("T").time, "07:00", "and the copy here learns it");
  maps.seenAt.set("trainings/T", "S0"); const mine = W("T", { title: "New title", time: "09:00" }); maps.trainings.set("T", mine); fns.touchState("T", "time");
  await fns.cloudBackend.set("trainings", "T", JSON.parse(JSON.stringify(mine)));
  saved = sb.tables.ft_trainings.get("T").data; assert.strictEqual(saved.time, "09:00", "his own change of it wins");
  maps.seenAt.set("trainings/T", "S0"); const none = W("T", { title: "New title" }); maps.trainings.set("T", none); fns.touchState("T", "time");
  await fns.cloudBackend.set("trainings", "T", JSON.parse(JSON.stringify(none)));
  saved = sb.tables.ft_trainings.get("T").data; assert.ok(!("time" in saved), "his removal too");
  await settle();
});

test("Today's circles: still to do with a time, earliest first; still to do with none, in the list's order; done at the end, the latest last; the time under the name", () => {
  setup(false); const T = fns.today(), [y, mo, d] = T.split("-").map(Number), at = (s) => new Date(y, mo - 1, d, 0, 0, s).getTime(), now = at(30);   // the finishes early today, whatever the hour (an hour ago was yesterday just after midnight)
  const people = [["a", "Ann"], ["b", "Bob"], ["c", "Cal"], ["d", "Dee"], ["e", "Eve"], ["f", "Fay"]].map(([id, name], i) => { const c = { id, name, unit: "lb", sort: i }; maps.clients.set(id, c); return c; });
  const w = (id, cid, extra) => maps.trainings.set(id, W(id, { clientId: cid, date: T, ...extra }));
  w("wa", "a", {}); w("wb", "b", { time: "17:30" }); w("wc", "c", { time: "07:00" }); w("wd", "d", { time: "06:00", completedAt: new Date(at(20)).toISOString() }); w("we", "e", { skippedAt: new Date(at(10)).toISOString() }); w("wf", "f", { time: "17:30" });
  const order = () => fns.todayPins(people, T).map((x) => x.c.name);
  assert.deepStrictEqual(order(), ["Cal", "Bob", "Fay", "Ann", "Eve", "Dee"], "7:00, then the two 5:30s in the list's order, then no time, then done: skipped first, finished after");
  maps.trainings.get("wc").completedAt = new Date(at(30)).toISOString(); assert.deepStrictEqual(order(), ["Bob", "Fay", "Ann", "Eve", "Dee", "Cal"], "Cal finishes: to the end");
  const pins = fns.todayPins(people, T); assert.strictEqual(pins[0].t.time, "17:30"); assert.strictEqual(pins.find((x) => x.c.name === "Ann").t.time, "", "no time: the workout's name stays under the circle");
  maps.trainings.set("wb2", W("wb2", { clientId: "b", date: T, title: "Pull", time: "06:00", createdAt: "2026-11-02T10:00:00.000Z" }));
  const bob = fns.todayOf(maps.clients.get("b"), T); assert.deepStrictEqual([bob.st, bob.title, bob.time], ["plan", "Pull", "06:00"], "two today: named and placed by the earlier time");
  assert.deepStrictEqual(order().slice(0, 2), ["Bob", "Fay"]);
});

test("the lists say the time before the count; a finished or skipped workout's row has none; the preview's day line too", () => {
  setup(false); maps.trainings.set("w1", W("w1", { time: "17:30" })); maps.trainings.set("w2", W("w2", { date: day(2), time: "06:00" })); maps.trainings.set("w3", W("w3", { time: "17:30", completedAt: new Date().toISOString() }));
  const make = document.createElement, made = []; document.createElement = (tag) => { const e = make(tag); made.push(e); return e; };
  const sec = (t, mode) => { made.length = 0; fns.workoutRow(t, mode, false); const s = made.find((e) => e.className === "sec"); return s && s.textContent; };
  try {
    const nb = (x) => x.replace(/ /g, "\u00a0"), timed = (a, b) => nb(a) + "\u00a0\u00b7 " + nb(b);   // (check round 2, D-4: each part whole, a break only after the dot)
    assert.strictEqual(sec(maps.trainings.get("w1"), "today"), timed(fns.fmtTime("17:30"), "1 exercise"));
    assert.strictEqual(sec(maps.trainings.get("w2"), "next"), timed(fns.fmtTime("06:00"), "1 exercise"), "(check round 1, B-1) Up next: the time in the words' place, the day in its column");
    assert.strictEqual(sec(W("w9", { date: day(2) }), "next"), "In 2 days \u00b7 1 exercise", "no time: as before");
    assert.strictEqual(sec(maps.trainings.get("w3"), "past"), "1 exercise", "finished: no time");
    const el = () => ({ textContent: "", className: "", replaceChildren(...k) { this.textContent = k.map((x) => x.textContent).join(""); } }), dayEl = el(); fns.pvFill(maps.trainings.get("w1"), el(), dayEl, el());   // (v405: today's line is put together, its word Today first)
    assert.ok(dayEl.textContent.endsWith("\u00a0\u00b7 " + fns.fmtTime("17:30").replace(/ /g, "\u00a0")), "(check round 7, K-2) the time whole, a break only after the dot: " + JSON.stringify(dayEl.textContent));
  } finally { document.createElement = make; }
  assert.match(fns.fmtTime("17:30"), /^5:30\s?PM$|^17:30$/, "the device's own clock");
});

test("a held workout's menu: Add Time right under Reschedule, Change Time once it has one; none on a finished one", () => {
  setup(false); maps.trainings.set("w1", W("w1"));
  assert.deepStrictEqual(fns.rowMenu("w1").map((x) => x.label).slice(0, 3), ["Reschedule", "Add Time", "Skip"]);
  fns.setTime("w1", "17:30"); assert.strictEqual(fns.rowMenu("w1")[1].label, "Change Time");
  maps.trainings.get("w1").completedAt = new Date().toISOString(); assert.ok(!fns.rowMenu("w1").some((x) => /Time/.test(x.label)));
});

test("Copy workout and a template's Use for client: every copy takes the time picked with its days, Copy's own workout's to start with", () => {
  setup(false); maps.clients.set("c2", { id: "c2", name: "Bob Stone", unit: "lb" }); maps.trainings.set("w1", W("w1", { time: "17:30" }));
  fns.copyDay("w1", "c2", () => true, () => {});
  const dp = fns.datePicker(); assert.ok(dp && dp.multi, "the several days"); assert.strictEqual(dp.multi.time, "17:30", "the workout's own time to start with");
  dp.onPick([day(1), day(3)], false, "08:15"); fns.closeDatePicker && fns.closeDatePicker();
  const copies = [...maps.trainings.values()].filter((t) => t.clientId === "c2"); assert.strictEqual(copies.length, 2); assert.ok(copies.every((t) => t.time === "08:15"), "each copy at the time picked");
  const none = fns.addTraining("c2", maps.trainings.get("w1"), day(4), true, ""); assert.ok(!("time" in maps.trainings.get(none)), "no time picked: none (a copy never takes the workout's time unasked)");
  const bad = fns.addTraining("c2", maps.trainings.get("w1"), day(5), true, "8:15"); assert.ok(!("time" in maps.trainings.get(bad)), "a time not in shape: none");
});

test("a backup keeps a time in shape and refuses one that is not", () => {
  const U = "1b4e28ba-2fa1-41d2-883f-0016d3cca427", WID = "2b4e28ba-2fa1-41d2-883f-0016d3cca427";
  const ok = (time) => { try { validateBackup({ app: "fiala-trainings", clients: { [U]: { id: U, name: "Jane" } }, trainings: { [WID]: { ...W(WID, { clientId: U }), ...(time === undefined ? {} : { time }) } } }, () => false); return true; } catch (_) { return false; } };
  assert.strictEqual(ok(undefined), true); assert.strictEqual(ok("17:30"), true); assert.strictEqual(ok(null), true);
  assert.strictEqual(ok("7:30"), false); assert.strictEqual(ok("25:00"), false); assert.strictEqual(ok(1730), false);
});

// ---------- check round 1 (21 Dec 2026; each fixed) ----------
test("(check round 1, A-1) a client's time waiting on a shared iPad goes with her other queues when the coach signs in there: his iPad takes the server's copies of her workout, then and after a relaunch", () => {
  const p = path.join(path.dirname(fileURLToPath(import.meta.url)), "workout-time-v390-r1-probe.mjs");
  const o = JSON.parse(execFileSync(process.execPath, [p], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
  assert.deepStrictEqual([o.pass, o.fail], [2, 0], JSON.stringify(o.logs).slice(0, 1500));
});
test("(check round 1, A-2) a workout with nothing in it yet offers no time (the app takes it away as it is left, and a time alone kept none); a name typed brings Add Time", () => {
  setup(false); const id = fns.addTraining("c1", null, day(0), true);
  assert.strictEqual(fns.canTime(maps.trainings.get(id)), false); assert.strictEqual(fns.setTime(id, "17:30"), false, "nothing set");
  assert.ok(!fns.rowMenu(id).some((x) => /Time/.test(x.label)), "nor in a held row's menu");
  maps.trainings.get(id).title = "Legs"; assert.strictEqual(fns.canTime(maps.trainings.get(id)), true, "named: Add Time"); assert.strictEqual(fns.setTime(id, "17:30"), true);
});
test("(check round 1, B-6, B-7) Add Time's first time is the next whole hour, 23:00 after 11 PM (never 0:00, the start of the workout's day); the wheel's AM and PM in the device's own words", () => {
  const at = (h, m) => { const d = new Date(2026, 11, 21, h, m); return fns.nextHour(d); };
  assert.deepStrictEqual([at(9, 10), at(0, 5), at(22, 59), at(23, 30)], ["10:00", "01:00", "23:00", "23:00"]);
  assert.deepStrictEqual(fns.apWords("en-US"), ["AM", "PM"]); assert.deepStrictEqual(fns.apWords("en-CA").map((x) => x.toLowerCase().replace(/\s/g, "")), ["a.m.", "p.m."], "Canada's English, as its line writes \"7:30 p.m.\"");
});

const probe = path.join(path.dirname(fileURLToPath(import.meta.url)), "workout-time-v390-probe.mjs");
const r = JSON.parse(execFileSync(process.execPath, [probe], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
test("in the browser: the line (a calendar and the day, a clock and the time or Add Time, on one line), the wheel and Remove Time, her day opening Reschedule", () => {
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.none, { words: "Add Time", sameTop: true, marginTop: "0px", purple: true, hidden: false }, "no time yet: Add Time in purple, level with the day");
  assert.strictEqual(r.k1, true, "(check round 7, K-1) Add Time: the box kept at its own width as the first time is written (the line moved 46 points at the largest Text Sizes)");
  assert.deepStrictEqual(r.added, { pop: true, tpick: true, cols: 3, remove: "Remove Time", time: r.nextHour, words: r.nextHourWords }, "a tap: the wheel, set at once to the next whole hour (Reminders' switch)");
  assert.deepStrictEqual(r.removed, { pop: false, time: null, words: "Add Time" });
  assert.deepStrictEqual(r.set, { words: r.fiveThirty, sameTop: true, purple: false });
  assert.deepStrictEqual(r.r2.named, { label: "Time", live: null }, "(check round 2, D-6) a dialog named Time, no live region reading its numbers out");
  assert.deepStrictEqual(r.r2.after, { live: "polite", label: null }, "and the pop-up as it was once it goes");
  assert.deepStrictEqual(r.r2.toggled, { up: false }, "(check round 2, D-2) its own button pressed again: it closes");
  assert.deepStrictEqual(r.r2.again, { up: true, tpick: true, w: 300, key: "t1", tint: true }, "and opens whole again (it was drawn broken: 167 points, no tint, no key)");
  assert.strictEqual(r.r2.rim, "none", "(check round 5, H-1) the wheel's rim unbroken: no pointer's gap");
  assert.ok(r.ringFit <= 1, "(check round 5, H-2) the keyboard's ring ends at the words when the wheel is down: " + r.ringFit);
  assert.ok(r.r2.wide.same, "(check rounds 2 and 6, D-3, J-1) at a 24-pixel root the time stays where it was as its wheel opens, turns to 12:55 PM and closes: the line never wraps or moves: " + JSON.stringify(r.r2.wide));
  assert.deepStrictEqual(r.r2.finished, { up: false }, "(check round 2, D-5) finished by a sync under it: the wheel goes");
  assert.ok(r.gaps[1] <= r.gaps[0] + 2, "(check round 4, G-1) the time as near its clock as the day to its calendar: " + JSON.stringify(r.gaps));
  assert.deepStrictEqual(r.quick.time !== "17:30" && !r.quick.up && r.quick.words === fns.fmtTime(r.quick.time), true, "(check round 4, G-3) a turn, then a tap outside 30 ms after: the turn kept, the words its time: " + JSON.stringify(r.quick));
  assert.deepStrictEqual(r.her, { dateOn: true, picker: "Reschedule", min: r.today, timeOn: true }, "her app: her day opens Reschedule from today on, her time its wheel");
  assert.deepStrictEqual(r.herDone, { dateOff: true, timeOff: true, timeShown: true }, "finished: both stay as they are");
});
test("in the browser: the copy sheet's Time under Repeat (the workout's own, at the right), its wheel, and the copies at that time; a held row's Add Time; Today's circles by time", () => {
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.copy.row, { words: r.fiveThirty, right: true, purpleWhenNone: true }, "the copies' time, as Repeat's value");
  assert.strictEqual(r.copy.wheel, true, "a tap: the same wheel over the days");
  assert.deepStrictEqual(r.copy.mac, { up: true, inside: true }, "(check round 4, G-2) in a Mac's window the wheel hangs from the time's right edge, inside the sheet (it hung 197 points past it, over Repeat's value)");
  assert.deepStrictEqual(r.copy.made, ["17:30", "17:30"], "each copy at it");
  assert.deepStrictEqual(r.hold, { labels: ["Reschedule", "Add Time", "Skip", "Preview", "Delete"], wheel: true, time: r.nextHour }, "held: Add Time under Reschedule, the wheel at the row");
  assert.strictEqual(r.copy.besideWheel, true, "(check round 1, B-4) a tap beside the time's words, on its row, opens it too, as Repeat's value");
  assert.deepStrictEqual(r.keys, { wheel: true, inWheel: true }, "(check round 1, B-2) Add Time picked from a held row's menu with the keyboard: the keyboard's place in the wheel");
  assert.deepStrictEqual(r.tplPage, [r.nextHour, r.nextHour], "(check round 2, C-1) a template's own page's Use: each workout at the time picked with its days, as the Templates list's Use for client");
  assert.strictEqual(r.keysBack, true, "(check round 2, D-1) Escape from a held row's wheel: the keyboard's place back on that row");
  assert.ok(r.narrow.length > 0 && r.narrow.every((x) => !x.cut), "(check round 2, D-4) at 320 points: a line with a time wraps after its dot, never cut: " + JSON.stringify(r.narrow));
  assert.ok(r.j2.was !== r.j2.want && r.j2.words === r.j2.want, "(check round 6, J-2) a page opened with a held row's wheel up for its workout says its own time, not the last page's: " + JSON.stringify(r.j2));
  assert.deepStrictEqual(r.f1, { menu: true, ring: true, near: true, wheelUp: true }, "(check round 3, F-1) a right-click on another row with a row's wheel up: that row's own menu, ringed, at it");
  assert.deepStrictEqual(r.f2, { col: true, same: true }, "(check round 3, F-2) Space on a column turns nothing (the browser scrolled it a page and nothing was kept)");
  assert.deepStrictEqual(r.circles, ["Ava " + r.sevenAm, "Jane " + r.fiveThirty, "Bob Legs", "Sam " + r.eightAm], "Today's circles: by time, no time after, done last");
});
