// The clients' phone alerts (the "Build them" of 29 Dec 2026, after the coach's own): a reminder before a workout that has a time, workouts the coach adds
// or moves, a note, a video or a picture of the coach's, the package running out, "Did you finish?" an hour after the last set. The database notes them and knows whose devices each goes to
// (supabase/alerts.sql, checked on a real Postgres: checks-v316/tools/pg/hers.mjs); the push function words each one and sends it to those
// devices alone; the worker writes a day and a time as that phone does. Then the app's side: the switches, what the coach's app tells of the packages, and, on the
// real page in headless Chrome (alerts-hers-probe.mjs), the Notifications page and the taps.
import path from "node:path";
import { readFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
import { makeSupabase } from "./fake-supabase.js";
import { setClockPick } from "../app/util.js";
import { hereZone } from "../app/model.js";
import * as fn from "../supabase/functions/push/index.ts";
import { env, PHONE, MAC, CHROME, dev, KEY, ask, net, quietly, worker } from "./push-world.js";
import { good, sentence } from "./caps.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load(); const { fns, maps } = app;
const AWAY = hereZone() === "Pacific/Auckland" ? "Asia/Tokyo" : "Pacific/Auckland";   // another zone than this computer's, wherever the tests run; hereZone: its name as the app says it ("Asia/Kolkata", where the engine still says Calcutta)
const uid = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0"), JANE = uid(901), T = "2026-12-29";
const base = (n, kind, x) => ({ event: uid(n), kind, client: JANE, todo: null, today: T, ...x });
const SOON = (n, x = {}) => base(n, "soon", { training: uid(800 + n), title: "Upper Body", date: T, time: "09:40", lead: 60, left: 60, person: false, virtual: false, ...x });
const LEFT = (n, x = {}) => base(n, "left", { training: uid(800 + n), title: "Upper Body", n: 14, of: 25, ...x });
const NEW = (n, x = {}) => base(n, "new", { n: 1, training: uid(800 + n), title: "Upper Body", date: "2026-12-31", last: "2026-12-31", time: "17:30", had: "", ...x });
const SHIFT = (n, x = {}) => base(n, "shift", { n: 1, training: uid(800 + n), title: "Upper Body", date: "2027-01-01", last: "2027-01-01", time: "17:30", had: "09:00", ...x });
const SAY = (n, x = {}) => base(n, "say", { training: uid(800 + n), title: "Upper Body", row: "r1", post: "p" + n, gym: false, exercise: "Bench Press", text: "Great set.", media: "", ...x });
const PACK = (n, x = {}) => base(n, "pack", { k: "s", n: 2, renew: false, ...x });
const said = (a) => { const m = fn.herAlertOf(a); return [m.title, m.body]; };

// ---------- the words ----------
test("a client's alerts, word for word as in the pictures of 23 to 29 Dec 2026", () => {
  assert.deepStrictEqual(said(SOON(1)), ["Workout in 1 Hour", "Upper Body \u00b7 Today at 9:40 AM"]);
  assert.deepStrictEqual(said(SOON(1, { person: true })), ["Session with Michal in 1 Hour", "Upper Body \u00b7 In Person \u00b7 9:40 AM"]);
  assert.deepStrictEqual(said(NEW(1, { n: 8, last: "2027-01-23" })), ["Michal", "Added 8 workouts \u00b7 Dec 31 to Jan 23"]);
  assert.deepStrictEqual(said(NEW(1)), ["Michal", "Added Upper Body \u00b7 Thu, Dec 31 at 5:30 PM"]);
  assert.deepStrictEqual(said(SHIFT(1)), ["Michal", "Moved Upper Body \u00b7 to Fri, Jan 1 at 5:30 PM"]);
  assert.deepStrictEqual(said(SAY(1, { text: "Great set. Keep your elbows a little closer next time." })), ["Michal", "Note on Bench Press: Great set. Keep your elbows a little closer next time."]);
  assert.deepStrictEqual(said(SAY(1, { exercise: "Lat Pulldown", text: "", media: "mp4" })), ["Michal", "Video on Lat Pulldown"]);
  assert.deepStrictEqual([said(SAY(1, { exercise: "Dumbbell bench press" }))[1], said(SAY(1, { exercise: " single-leg rdl ", text: "", media: "mp4" }))[1]], ["Note on Dumbbell Bench Press: Great set.", "Video on Single-Leg RDL"], "a name kept in small letters, as the app shows it (v415's capitals)");
  const code = readFileSync(path.join(here, "..", "app", "main.js"), "utf8"); assert.ok(code.includes('"Virtual" : "In Person"') && !code.includes('"Virtual" : "In person"'), "In Person or Virtual, as the app's own label has it");
  assert.deepStrictEqual(said(PACK(1)), ["2 Sessions Left", "Your package is almost used up. Message Michal about the next one."]);
  assert.deepStrictEqual(said(LEFT(1)), ["Did you finish Upper Body?", "14 of 25 sets done"]);
});

test("an alert's title is written as Apple's own are (\"Rings Resume Tomorrow\": capitals, no full stop), a question put to the client as the app's own cards ask one, and what stands under a title as a sentence", () => {
  const leads = [0, 5, 10, 15, 30, 60, 120, 1440].flatMap((lead) => [SOON(1, { lead, left: lead, ...(lead === 1440 ? { date: "2026-12-30" } : {}) }), SOON(1, { lead, left: 107, person: true })]);
  const packs = [["s", 1], ["s", 2], ["d", 1], ["d", 3]].flatMap(([k, n]) => [PACK(1, { k, n, renew: false }), PACK(1, { k, n, renew: true })]), heads = [...new Set([...leads, ...packs].map((a) => said(a)[0]))];
  assert.ok(heads.length >= 14, heads.join(" | ")); assert.deepStrictEqual(heads.filter((h) => !good(h) || /[.!]$/.test(h)), [], "small letters on a title");
  for (const a of packs) assert.ok(/^[A-Z][^.]* [a-z]/.test(said(a)[1]) && /\.$/.test(said(a)[1]), said(a)[1]);
  assert.ok(sentence(said(LEFT(1))[0]), "\"Did you finish Upper Body?\" (the owner's \"Yeah that looks good\" of 29 Dec 2026)");
});

test("\"Did you finish?\": how far they got, every set done, one set or two, a workout with no name; no day or time for the worker to write", () => {
  assert.deepStrictEqual([[25, 25], [1, 25], [1, 1], [2, 2], [3, 3], [1, 2]].map(([n, of]) => said(LEFT(1, { n, of }))[1]), ["All 25 sets done", "1 of 25 sets done", "1 of 1 set done", "2 of 2 sets done", "All 3 sets done", "1 of 2 sets done"]);
  assert.strictEqual(said(LEFT(1, { title: "  " }))[0], "Did you finish your workout?"); assert.ok(!("when" in fn.herAlertOf(LEFT(1))));
});

test("the reminder says how long is left: each time of the list as picked, what is really left when it comes late; a workout with no name, a virtual session", () => {
  const head = (lead, left = lead, x = {}) => said(SOON(1, { lead, left, ...(lead === 1440 ? { date: "2026-12-30" } : {}), ...x }))[0];
  assert.deepStrictEqual([0, 5, 10, 15, 30, 60, 120, 1440].map((l) => head(l)), ["Workout Now", "Workout in 5 Minutes", "Workout in 10 Minutes", "Workout in 15 Minutes", "Workout in 30 Minutes", "Workout in 1 Hour", "Workout in 2 Hours", "Workout Tomorrow"]);
  assert.deepStrictEqual([[60, 59], [60, 58], [60, 47], [120, 107], [30, 16], [5, 1], [5, 0], [0, -4], [1440, 1438]].map(([l, r]) => head(l, r)), ["Workout in 1 Hour", "Workout in 1 Hour", "Workout in 47 Minutes", "Workout in 1 Hour 47 Minutes", "Workout in 16 Minutes", "Workout in 1 Minute", "Workout Now", "Workout Now", "Workout Tomorrow"]);
  assert.deepStrictEqual([[1440, 545], [1440, 180], [1440, 179], [1440, 61]].map(([l, r]) => head(l, r, { date: T })), ["Workout in 9 Hours", "Workout in 3 Hours", "Workout in 2 Hours 59 Minutes", "Workout in 1 Hour 1 Minute"], "asked for a day ahead and come on the day itself: never \"tomorrow\"");
  assert.deepStrictEqual(said(SOON(1, { date: "2026-12-30", lead: 1440, left: 1440 })), ["Workout Tomorrow", "Upper Body \u00b7 Tomorrow at 9:40 AM"]);
  assert.deepStrictEqual(said(SOON(1, { title: "  " })), ["Workout in 1 Hour", "Workout \u00b7 Today at 9:40 AM"]); assert.deepStrictEqual(said(SOON(1, { title: "", person: true })), ["Session with Michal in 1 Hour", "In Person \u00b7 9:40 AM"]);
  assert.deepStrictEqual(said(SOON(1, { person: true, virtual: true })), ["Session with Michal in 1 Hour", "Upper Body \u00b7 Virtual \u00b7 9:40 AM"]);
});

test("added and moved: today and tomorrow by name, one day or several, a time taken off, no name; the year only when it is far off", () => {
  assert.strictEqual(said(NEW(1, { date: T, time: "" }))[1], "Added Upper Body \u00b7 Today"); assert.strictEqual(said(NEW(1, { date: "2026-12-30", time: "07:05", title: "" }))[1], "Added a workout \u00b7 Tomorrow at 7:05 AM");
  assert.strictEqual(said(NEW(1, { n: 2, date: "2026-12-30", last: "2026-12-30" }))[1], "Added 2 workouts \u00b7 Tomorrow"); assert.strictEqual(said(NEW(1, { n: 3, date: "2027-01-05", last: "2027-01-05" }))[1], "Added 3 workouts \u00b7 Tue, Jan 5");
  assert.strictEqual(said(SHIFT(1, { date: T, time: "" }))[1], "Moved Upper Body \u00b7 to today, no time"); assert.strictEqual(said(SHIFT(1, { date: "2026-12-30", time: "", had: "" }))[1], "Moved Upper Body \u00b7 to tomorrow");
  assert.strictEqual(said(SHIFT(1, { title: "" }))[1], "Moved a workout \u00b7 to Fri, Jan 1 at 5:30 PM"); assert.strictEqual(said(SHIFT(1, { n: 4 }))[1], "Moved 4 workouts"); assert.strictEqual(said(SHIFT(1, { date: "2099-12-01", time: "" , had: "" }))[1], "Moved Upper Body \u00b7 to Tue, Dec 1, 2099");
});

test("notes, videos and pictures, the gym's too; the package by sessions and by days, renewing or not", () => {
  assert.strictEqual(said(SAY(1, { media: "jpg", text: "See?" }))[1], "Picture on Bench Press: See?"); assert.strictEqual(said(SAY(1, { media: "webm", text: "" , exercise: " " }))[1], "Video on Exercise"); assert.strictEqual(said(SAY(1, { gym: true, exercise: "Gym & equipment", text: "Nice rack" }))[1], "Gym note: Nice rack");
  assert.ok([...said(SAY(1, { text: "\u{1F3CB}".repeat(400) }))[1]].length === 300, "one push carries 4 KB: cut by whole characters");
  assert.deepStrictEqual([[1, "s", false], [2, "s", true], [3, "d", false], [1, "d", false], [3, "d", true], [1, "d", true]].map(([n, k, renew]) => said(PACK(1, { n, k, renew })).join(" | ")), [
    "1 Session Left | Your package is almost used up. Message Michal about the next one.", "2 Sessions Left | Your package is almost used up. The next one starts by itself.",
    "3 Days Left | Your package is almost over. Message Michal about the next one.", "Package Ends Today | Message Michal about the next one.",
    "Package Renews in 3 Days | The next one starts by itself.", "Package Renews Tomorrow | The next one starts by itself."]);
  assert.strictEqual(fn.herAlertOf(base(1, "other", {})), null, "a kind this copy does not know: no alert"); assert.strictEqual(fn.alertOf(SAY(1)), null); assert.strictEqual(fn.herAlertOf({ ...SAY(1), kind: "note" }), null, "the coach's kinds and the clients' never stand in for each other");
});

test("what a tap opens goes with each, and whose it is, so a phone that has changed hands since opens nothing of it", () => {
  assert.deepStrictEqual(fn.herAlertOf(SOON(1)).open, { k: "soon", c: JANE, t: uid(801) }); assert.deepStrictEqual(fn.herAlertOf(NEW(2)).open, { k: "new", c: JANE, t: uid(802), d: NEW(2).date }); assert.deepStrictEqual(fn.herAlertOf(SHIFT(3)).open, { k: "shift", c: JANE, t: uid(803), d: SHIFT(3).date });
  assert.deepStrictEqual(fn.herAlertOf(SAY(4)).open, { k: "say", c: JANE, t: uid(804), r: "r1", p: "p4" }); assert.deepStrictEqual(fn.herAlertOf(SAY(4, { post: null })).open, { k: "say", c: JANE, t: uid(804), r: "r1", p: null }); assert.deepStrictEqual(fn.herAlertOf(PACK(5)).open, { k: "pack", c: JANE }); assert.deepStrictEqual(fn.herAlertOf(LEFT(6)).open, { k: "left", c: JANE, t: uid(806) });
  for (const a of [SOON(1), NEW(2), SHIFT(3), SAY(4), PACK(5), LEFT(6)]) assert.strictEqual(fn.herAlertOf(a).tag, a.event);
});

// ---------- whose devices ----------
const DONE = (n, x = {}) => ({ event: uid(n), kind: "done", client: JANE, name: "Jane Smith", todo: null, training: uid(800 + n), title: "Upper Body", rows: [], ...x });
test("each alert goes to its own addresses alone, for as long as the database says: the coach's to the coach, each client's to that client", async () => {
  const w = net({ alerts: [DONE(1, { to: [PHONE] }), SOON(2, { to: [MAC], ttl: 3480 }), SAY(3, { to: [CHROME], client: uid(902) }), NEW(4, { to: [MAC], ttl: 20 })], devices: [dev(PHONE), dev(MAC), dev(CHROME)] });
  const { out, lines } = await quietly(async () => (await fn.handle(ask(), env, w.net)).json()); assert.deepStrictEqual(out, { alerts: 4, devices: 3, sent: 4, busy: 0, gone: 0, refused: 0 });
  const got = (url) => w.sent.filter((s) => s.url === url).map((s) => [s.message.body, s.o.headers.TTL]);
  assert.deepStrictEqual(got(PHONE), [["Finished Upper Body \u00b7 0 of 0 exercises", "86400"]]); assert.deepStrictEqual(got(CHROME), [["Note on Bench Press: Great set.", "86400"]]);
  assert.deepStrictEqual(got(MAC), [["Upper Body \u00b7 Today at 9:40 AM", "3480"], ["Added Upper Body \u00b7 Thu, Dec 31 at 5:30 PM", "60"]], "a reminder is worth showing until the workout starts, a minute at least");
  assert.deepStrictEqual(w.said().args.p_sent, [1, 2, 3, 4].map((n) => ({ event: uid(n), again: [] }))); assert.ok(!/Bench|Upper|Jane|phone-1/.test(lines.join()), lines.join());
});

test("a client's alert with no addresses goes nowhere, whatever the database sent; one device busy or gone is that client's own matter", async () => {
  for (const to of [undefined, null, [], "x"]) { const w = net({ alerts: [SAY(1, { to })], devices: [dev(PHONE)] }); await quietly(() => fn.handle(ask(), env, w.net)); assert.deepStrictEqual(w.sent, [], JSON.stringify(to)); }
  const w = net({ alerts: [SAY(1, { to: [PHONE, MAC] }), DONE(2, { to: [CHROME] }), NEW(3, { to: [PHONE] })], devices: [dev(PHONE), dev(MAC), dev(CHROME)], answer: (url) => (url === PHONE ? 503 : url === MAC ? 410 : 201) });
  await quietly(() => fn.handle(ask(), env, w.net)); assert.deepStrictEqual(w.said().args.p_sent, [{ event: uid(1), again: [PHONE] }, { event: uid(2), again: [] }, { event: uid(3), again: [PHONE] }]); assert.deepStrictEqual(w.said().args.p_gone, [MAC]);
  const later = net({ alerts: [SAY(1, { to: [PHONE, MAC], todo: [MAC] })], devices: [dev(PHONE), dev(MAC)] }); await quietly(() => fn.handle(ask(), env, later.net)); assert.deepStrictEqual(later.sent.map((x) => x.url), [MAC], "waiting for one of them: that one alone");
});

test("a database from before the clients' alerts: the coach's go as before, asked for with the same key; a client's never to those devices", async () => {
  const w = net({ alerts: [DONE(1), SAY(2)], devices: [dev(PHONE), dev(CHROME)], rules: 1 }); const { out } = await quietly(async () => (await fn.handle(ask(), env, w.net)).json());
  assert.deepStrictEqual(w.rpc.map((c) => [c.name, c.args.p_key]), [["push_take2", KEY], ["push_take", KEY], ["push_done", KEY]]); assert.strictEqual(out.sent, 2);
  for (const url of [PHONE, CHROME]) assert.deepStrictEqual(w.sent.filter((s) => s.url === url).map((s) => [s.message.title, s.o.headers.TTL]), [["Jane Smith", "86400"]], url + ": the coach's alone");
});

// ---------- the worker writes the day and the time ----------
test("on the phone: the same words as the server's, by the phone's own day, 12 or 24-hour; an older worker keeps the server's", async () => {
  const here = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, t0 = here(0);
  const list = [SOON(1, { date: t0 }), SOON(1, { date: here(1), lead: 1440, left: 1440 }), SOON(1, { person: true }), NEW(1, { date: here(3) }), NEW(1, { date: t0, time: "" }), NEW(1, { n: 2, date: here(1), last: here(1) }), NEW(1, { n: 5, date: here(2), last: here(40) }), SHIFT(1, { date: here(5) }), SHIFT(1, { date: t0 }), SHIFT(1, { date: here(1), time: "", had: "09:00" }), SHIFT(1, { date: here(400), time: "" , had: "" })].map((a) => ({ ...a, today: t0 }));   // (the last one more than a year ahead: its year is written by both, also in the hours when the new year has come on the phone and not in Los Angeles, whose year the server goes by)
  for (const a of list) { const m = fn.herAlertOf(a), w = worker({ clock: "12" }); await w.push(m); assert.strictEqual(w.shown[0].body, m.body, JSON.stringify(m.when)); assert.strictEqual(w.shown[0].title, m.title); assert.deepStrictEqual(w.shown[0].data.open, m.open); assert.strictEqual(w.shown[0].silent, false, "with its sound, on a Mac too"); }
  for (const [a, words] of [[SOON(1, { date: t0, today: t0, time: "17:30" }), "Upper Body \u00b7 Today at 17:30"], [SOON(1, { person: true, time: "17:30" }), "Upper Body \u00b7 In Person \u00b7 17:30"], [SHIFT(1, { date: here(1), today: t0, time: "08:05" }), "Moved Upper Body \u00b7 to tomorrow at 08:05"]]) { const w = worker({ clock: "24" }); await w.push(fn.herAlertOf(a)); assert.strictEqual(w.shown[0].body, words); }
  // worded in the evening for the next day, shown the morning after: by the phone's day
  { const w = worker({ clock: "12" }); await w.push(fn.herAlertOf(NEW(1, { date: t0, today: here(-1) }))); assert.strictEqual(w.shown[0].body, "Added Upper Body \u00b7 Today at 5:30 PM"); }
  // odd facts: the server's words stand
  for (const when of [{ a: "x", d: "", t: "" }, { a: "x", d: "soon", t: "17:30", n: 1 }, { a: "x", d: "", s: t0, e: "later" }, { a: "x", d: "", s: "", e: t0 }]) { const w = worker(); await w.push({ title: "Michal", body: "as sent", when }); assert.strictEqual(w.shown[0].body, "as sent", JSON.stringify(when)); }
  setClockPick(null);
});

test("an alert waits for nothing from the server: on Android and in a computer's Chrome its picture comes with the worker, the app's very icon; an iPhone's alerts as they were", async () => {
  const icon = "data:image/png;base64," + readFileSync(new URL("../icon-192.png", import.meta.url)).toString("base64"), shown = async (ua) => { const w = worker({ ua }); await w.push(fn.herAlertOf(SOON(1))); return w.shown[0].icon; };
  const KIT = "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 ";
  for (const ua of ["Mozilla/5.0 (Linux; Android 10; K) " + KIT + "Mobile Safari/537.36", "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/30.0 Chrome/136.0.0.0 Mobile Safari/537.36", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) " + KIT + "Safari/537.36"]) assert.ok((await shown(ua)) === icon, "the icon's own bytes, nothing to load: " + ua);
  for (const ua of ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15", null]) assert.strictEqual(await shown(ua), "./icon-192.png", String(ua));
});

test("a reminder that reaches the phone late (it was off, or had no signal) says what is left then, in its title too; an older database's keeps the server's (check round 1)", async () => {
  const start = new Date(2026, 11, 30, 17, 30).getTime(), sent = (lead, x = {}) => fn.herAlertOf(SOON(1, { date: "2026-12-30", today: lead === 1440 ? T : "2026-12-30", time: "17:30", lead, left: lead, starts: start, ...x }));
  const shown = async (m, before) => { const w = worker({ clock: "12", now: start - before * 60000 }); await w.push(m); return [w.shown[0].title, w.shown[0].body].join(" | "); };
  const day = sent(1440), two = sent(120), hour = sent(60, { person: true }); assert.deepStrictEqual([day.title, two.title, hour.title], ["Workout Tomorrow", "Workout in 2 Hours", "Session with Michal in 1 Hour"]);
  assert.deepStrictEqual([await shown(day, 1440), await shown(day, 1100), await shown(day, 545), await shown(day, 130)], ["Workout Tomorrow | Upper Body \u00b7 Tomorrow at 5:30 PM", "Workout Tomorrow | Upper Body \u00b7 Tomorrow at 5:30 PM", "Workout in 9 Hours | Upper Body \u00b7 Today at 5:30 PM", "Workout in 2 Hours 10 Minutes | Upper Body \u00b7 Today at 5:30 PM"]);
  assert.deepStrictEqual([await shown(two, 119), await shown(two, 15), await shown(two, -3), await shown(hour, 41)], ["Workout in 2 Hours | Upper Body \u00b7 Today at 5:30 PM", "Workout in 15 Minutes | Upper Body \u00b7 Today at 5:30 PM", "Workout Now | Upper Body \u00b7 Today at 5:30 PM", "Session with Michal in 41 Minutes | Upper Body \u00b7 In Person \u00b7 5:30 PM"]);
  for (const lead of [0, 5, 10, 15, 30, 60, 120, 1440]) for (const left of [lead, lead - 2, lead - 3, 545, 181, 179, 61, 59, 1, 0]) { const on = new Date(start - left * 60000), today = fns.localIso(on), m = sent(lead, { left, today }); assert.strictEqual((await shown(m, left)).split(" | ")[0], m.title, "the worker's words are the function's: " + lead + ", " + left); }
  const old = sent(120, { starts: undefined }); assert.ok(!("m" in old.when)); assert.strictEqual((await shown(old, 15)).split(" | ")[0], "Workout in 2 Hours");
  for (const x of [{ h: "" }, { h: 7 }, { m: "soon" }, { m: 0 }, { m: 1e30 }]) assert.strictEqual((await shown({ ...two, when: { ...two.when, ...x } }, 15)).split(" | ")[0], "Workout in 2 Hours", JSON.stringify(x));
});

test("home from a trip, Fiala not opened since: the server still goes by the clock it last heard, so the reminder comes hours early or late; its title says what is left by the phone's own (check round 2, RA-4)", async () => {
  const was = process.env.TZ, LA = "America/Los_Angeles", NY = "America/New_York";
  const shown = async (zone, at, a) => { process.env.TZ = zone; const w = worker({ clock: "12", now: Date.parse(at) }); await w.push(fn.herAlertOf(a)); return [w.shown[0].title, w.shown[0].body].join(" | "); };
  const work = (date, time, starts, x = {}) => SOON(1, { date, today: date, time, starts: Date.parse(starts), ...x });
  try {
    assert.strictEqual(await shown(LA, "2026-12-30T21:30:00Z", work("2026-12-30", "17:30", "2026-12-30T22:30:00Z", { person: true })), "Session with Michal in 4 Hours | Upper Body \u00b7 In Person \u00b7 5:30 PM", "the server by New York's clock, the phone in Los Angeles");
    assert.strictEqual(await shown(LA, "2026-12-30T15:30:00Z", work("2026-12-30", "17:30", "2026-12-30T16:30:00Z")), "Workout in 10 Hours | Upper Body \u00b7 Today at 5:30 PM", "by Prague's");
    assert.strictEqual(await shown(NY, "2026-12-30T14:00:00Z", work("2026-12-30", "07:00", "2026-12-30T15:00:00Z")), "Workout Now | Upper Body \u00b7 Today at 7:00 AM", "by Los Angeles's, the phone in New York: its hour is past there");
    assert.strictEqual(await shown(LA, "2026-12-30T14:00:00Z", work("2026-12-31", "09:00", "2026-12-31T14:00:00Z", { today: "2026-12-30", lead: 1440, left: 1440 })), "Workout Tomorrow | Upper Body \u00b7 Tomorrow at 9:00 AM");
    assert.strictEqual(await shown(LA, "2026-12-30T14:00:00Z", work("2026-12-30", "09:00", "2026-12-31T14:00:00Z", { today: "2026-12-30", lead: 1440, left: 1440 })), "Workout in 3 Hours | Upper Body \u00b7 Today at 9:00 AM", "asked for a day ahead, today there");
    for (const zone of [LA, NY, "Europe/Prague", "Asia/Tokyo", "Asia/Kolkata", "UTC"]) { process.env.TZ = zone; const start = new Date(2026, 11, 30, 17, 30); assert.strictEqual(await shown(zone, new Date(start - 60 * 6e4).toISOString(), work("2026-12-30", "17:30", start.toISOString())), "Workout in 1 Hour | Upper Body \u00b7 Today at 5:30 PM", zone + ", the clock the server goes by"); }
    { process.env.TZ = LA; const m = fn.herAlertOf(work("2026-12-30", "17:30", "2026-12-30T22:30:00Z")), at = Date.parse("2026-12-30T21:30:00Z"); assert.strictEqual(m.when.o, "2026-12-30T17:30"); for (const o of [undefined, "", 7, "soon", "2026-12-30", "2026-12-30T5:30"]) { const w = worker({ clock: "12", now: at }); await w.push({ ...m, when: { ...m.when, o } }); assert.strictEqual(w.shown[0].title, "Workout in 1 Hour", JSON.stringify(o) + ": the server's moment stands"); } }
  } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
});

// ---------- the switches: kept on the server, the last answer and what is still to say on the device ----------
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, clone = (x) => JSON.parse(JSON.stringify(x)), ALL = { soon: true, lead: 60, left: true, new: true, say: true, pack: true };
const HERS = "fiala.push.hers", kept = () => JSON.parse(localStorage.getItem(HERS) || "null");
const start = (clientMode, sb) => {
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); app.reset(); setClockPick(null);
  app.set({ sb, backend: clientMode ? fns.clientBackend : fns.cloudBackend, signedIn: true, signingOut: null, offline: false, syncedOnce: true, clientMode, myClientId: clientMode ? "c1" : null, sessionEmail: clientMode ? "jane@example.com" : "coach@example.com", tab: "workouts", view: { name: "clients" }, renderedTraining: null });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", email: "jane@example.com", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [] });
};
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const phone = (rule) => {                                            // a client's phone, and the server's rule: the switches as it keeps them
  const sb = makeSupabase(), srv = { set: { ...ALL }, calls: [] }; if (rule !== null) sb.rpcs.client_alerts = rule || (async (a) => { srv.calls.push([a.p_set, a.p_zone]); Object.assign(srv.set, a.p_set || {}); return { ...srv.set }; });
  start(true, sb); return srv;
};
const no = (code, message = "made-up") => async () => { throw Object.assign(new Error(message), { code }); }, lost = no("fetch", "Failed to fetch");   // (the stand-in's own code for a throw with none is P0001, a refusal for good)

test("the client's switches: asked for at a sign-in, all on until one is turned off, an odd answer never believed", async () => {
  const srv = phone(); assert.strictEqual(fns.herKept(), null, "nothing known before the server has answered"); assert.deepStrictEqual(fns.herOn(), ALL); assert.strictEqual(await fns.herSay(), true);
  assert.deepStrictEqual(srv.calls, [[null, null]], "nothing to say, no alerts on this device: no zone"); assert.deepStrictEqual(kept(), { who: "jane@example.com", set: ALL, zone: "" }); assert.deepStrictEqual(fns.herOn(), ALL);
  for (const [set, want] of [[{ soon: false, lead: 0 }, { ...ALL, soon: false, lead: 0 }], [{ left: false }, { ...ALL, left: false }], [{ soon: "off", lead: 45, left: "no", new: null, say: 0, pack: true, more: true }, ALL]]) { phone(async () => set); await fns.herSay(); assert.deepStrictEqual(fns.herOn(), want, JSON.stringify(set)); }
  for (const bad of [null, "yes", [], {}, 7]) { phone(async () => bad); assert.strictEqual(await fns.herSay(), false, JSON.stringify(bad)); assert.strictEqual(fns.herKept(), null); }
  app.set({ clientMode: false }); assert.strictEqual(await fns.herSay(), false, "never from the coach's app"); app.set({ clientMode: true, signedIn: false }); assert.strictEqual(await fns.herSay(), false);
});

test("a server from before the clients' alerts: no row, asked once a start; no answer: asked again after a sync, five times at most", async () => {
  let n = 0; phone(async () => { n++; throw Object.assign(new Error("Could not find the function"), { code: "PGRST202" }); }); await fns.herSay(); await fns.herSay(); fns.herAfter(); await tick(5); assert.strictEqual(n, 1); assert.strictEqual(fns.herKept(), null);
  let k = 0; phone(async () => { k++; return lost(); }); await fns.herSay(); for (let i = 0; i < 9; i++) { fns.herAfter(); await tick(5); } assert.strictEqual(k, 5); assert.strictEqual(fns.herKept(), null);
  // it had answered before: that answer stands while there is no signal, and goes with the rule
  phone(); await fns.herSay(); app.get().sb.rpcs.client_alerts = lost; await fns.herSay(); assert.deepStrictEqual(fns.herKept().set, ALL); app.get().sb.rpcs.client_alerts = no("PGRST202"); await fns.herSay(); assert.strictEqual(kept(), null);
});

test("a switch turned with no signal stays as turned, also across a relaunch, and goes with the next sync; only that switch, so another device's stand", async () => {
  const srv = phone(); await fns.herSay(); srv.calls.length = 0; const rule = app.get().sb.rpcs.client_alerts; app.get().sb.rpcs.client_alerts = lost;
  fns.herPut({ new: false }); await tick(5); fns.herPut({ lead: 15 }); await tick(5); assert.deepStrictEqual(kept().want, { new: false, lead: 15 }); assert.deepStrictEqual(kept().set, ALL); assert.deepStrictEqual(fns.herOn(), { ...ALL, new: false, lead: 15 });
  srv.set.say = false;                                               // on their iPad meanwhile
  const store = localStorage.getItem(HERS); start(true, app.get().sb); localStorage.setItem(HERS, store); app.get().sb.rpcs.client_alerts = rule; assert.deepStrictEqual(fns.herOn(), { ...ALL, new: false, lead: 15 }, "a relaunch");
  fns.herAfter(); await tick(5); assert.deepStrictEqual(srv.calls, [[{ new: false, lead: 15 }, null]]); assert.deepStrictEqual(kept(), { who: "jane@example.com", set: { ...ALL, new: false, lead: 15, say: false }, zone: "" }); fns.herAfter(); await tick(5); assert.strictEqual(srv.calls.length, 1, "nothing left to say");
});

test("turned again while the first is on its way: the last one stands, one request at a time", async () => {
  const srv = phone(); await fns.herSay(); srv.calls.length = 0; const rule = app.get().sb.rpcs.client_alerts; let go; const wait = new Promise((r) => { go = r; }), order = [];
  app.get().sb.rpcs.client_alerts = async (a) => { order.push(clone(a.p_set)); if (order.length === 1) await wait; return rule(a); };
  fns.herPut({ pack: false }); await tick(2); fns.herPut({ say: false }); fns.herPut({ pack: true }); await tick(5); assert.strictEqual(order.length, 1); go(); await tick(20);
  assert.deepStrictEqual(order, [{ pack: false }, { pack: true, say: false }]); assert.deepStrictEqual(srv.set, { ...ALL, say: false }); assert.deepStrictEqual(kept(), { who: "jane@example.com", set: { ...ALL, say: false }, zone: "" });
  // refused for good: as the server last said it, never sent again and again
  app.get().sb.rpcs.client_alerts = no("P0001", "not allowed"); fns.herPut({ new: false }); await tick(5); assert.deepStrictEqual(kept().want, undefined); assert.strictEqual(fns.herOn().new, true); app.get().sb.rpcs.client_alerts = rule; srv.calls.length = 0; fns.herAfter(); await tick(5); assert.deepStrictEqual(srv.calls, []);
});

test("the switches are that sign-in's alone: gone with a sign-out, another account's never read, an answer that comes after the sign-out dropped", async () => {
  phone(); await fns.herSay(); app.set({ sessionEmail: "tom@example.com" }); assert.strictEqual(fns.herKept(), null, "Tom signs in on Jane's phone"); assert.deepStrictEqual(fns.herOn(), ALL);
  app.set({ sessionEmail: "Jane@Example.com" }); assert.ok(fns.herKept(), "the same address in other letters"); fns.pushGone(); assert.strictEqual(kept(), null, "a sign-out's end");
  let go; const wait = new Promise((r) => { go = r; }), rule = app.get().sb.rpcs.client_alerts; app.get().sb.rpcs.client_alerts = async (a) => { await wait; return rule(a); }; const asked = fns.herSay(); fns.pushGone(); go(); assert.strictEqual(await asked, false); assert.strictEqual(kept(), null);
  app.set({ signingOut: Promise.resolve() }); assert.strictEqual(await fns.herSay(), false, "not while a sign-out is on its way"); app.set({ signingOut: null });
});

test("the time zone goes to the server only while alerts are on here, with the address, and again when the phone has moved", async () => {
  const srv = phone(), was = { ...fns.pushHooks }, zone = hereZone(), sub = { endpoint: "https://web.push.apple.com/made-up-1", toJSON: () => ({ endpoint: "https://web.push.apple.com/made-up-1", keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }), unsubscribe: async () => true };
  const N = globalThis.Notification; globalThis.Notification = { permission: "granted" }; app.get().sb.rpcs.push_save = async () => null; app.get().sb.rpcs.push_drop = async () => null; fns.pushHooks.here = () => true; fns.pushHooks.reg = () => ({ pushManager: { getSubscription: async () => sub } });
  try {
    await fns.herSay(); assert.deepStrictEqual(srv.calls, [[null, null]]); localStorage.setItem("fiala.push.saved", JSON.stringify({ ep: sub.endpoint, who: "jane@example.com", saved: false })); await fns.notifLook(); await tick(10);
    assert.deepStrictEqual(srv.calls, [[null, null], [null, zone]], "the address saved: the zone with it"); assert.strictEqual(kept().zone, zone); await fns.notifLook(); await tick(10); assert.strictEqual(srv.calls.length, 2, "said already");
    localStorage.setItem(HERS, JSON.stringify({ ...kept(), zone: AWAY })); fns.herAfter(); await tick(5); assert.deepStrictEqual(srv.calls[2], [null, zone], "home from a trip");
  } finally { for (const k of Object.keys(fns.pushHooks)) delete fns.pushHooks[k]; Object.assign(fns.pushHooks, was); if (N === undefined) delete globalThis.Notification; else globalThis.Notification = N; }
});

// a client's phone with alerts, and the server's rows: an address each, and the time zone it keeps only while one of theirs stands (push.sql, and alerts_sweep in alerts.sql)
const withPush = async (f) => {
  await fns.pushGone(); const srv = phone(), was = { ...fns.pushHooks }, N = globalThis.Notification, rule = app.get().sb.rpcs.client_alerts, d = { srv, rows: new Set(), asked: [], hold: {}, zone: "", held: null, here: hereZone(), drops: () => JSON.parse(localStorage.getItem("fiala.push.drops") || "null") }; let n = 0;
  const mk = () => { const ep = "https://web.push.apple.com/made-up-" + ++n; return { endpoint: ep, toJSON: () => ({ endpoint: ep, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }), unsubscribe: async () => { d.held = null; return true; } }; };
  const held = async (k) => { const h = d.hold[k]; delete d.hold[k]; if (h) await h; };   // the next one alone comes late
  Object.assign(app.get().sb.rpcs, { push_save: async (a) => { d.asked.push("save"); await held("save"); d.rows.add(a.p_endpoint); if (d.lose) { d.lose = false; return lost(); } return null; }, push_drop: async (a) => { d.asked.push("drop"); await held("drop"); d.rows.delete(a.p_endpoint); if (!d.rows.size) d.zone = ""; return null; }, client_alerts: async (a) => { if (d.deaf) return lost(); if (a.p_zone && d.rows.size) d.zone = a.p_zone; return rule(a); } });
  globalThis.Notification = { permission: "granted" }; fns.pushHooks.here = () => true; fns.pushHooks.reg = () => ({ pushManager: { getSubscription: async () => d.held, subscribe: async () => (d.held = d.held || mk()) } });
  try { await fns.herSay(); fns.notifOnNow(); await tick(20); await f(d); }
  finally { await fns.pushGone(); for (const k of Object.keys(fns.pushHooks)) delete fns.pushHooks[k]; Object.assign(fns.pushHooks, was); if (N === undefined) delete globalThis.Notification; else globalThis.Notification = N; localStorage.removeItem("fiala.push.drops"); localStorage.removeItem("fiala.push.saved"); }
};
const later = () => { let go; const wait = new Promise((r) => { go = r; }); return [wait, go]; };

test("Allow Notifications turned off while the page is saying the address again, and that save lands last: taken off the server all the same, the time zone with it (check round 2, RB-1)", async () => {
  await withPush(async (d) => {
    assert.deepStrictEqual([d.rows.size, d.zone], [1, d.here], "on: the address and the zone"); const [wait, go] = later(); d.hold.save = wait; const look = fns.notifLook(); await tick(5); fns.notifOffNow(); await tick(10);
    assert.deepStrictEqual([d.rows.size, d.asked.slice(-2)], [0, ["save", "drop"]]); go(); await look; await tick(10); assert.deepStrictEqual([d.rows.size, d.zone, d.drops()], [0, "", null], "the policy: deleted when you turn it off"); assert.strictEqual(fns.notifState().sub, null);
  });
  // ...its answer lost on the way back, as such a line loses them (check round 3, SB-3)
  await withPush(async (d) => {
    const [wait, go] = later(); d.hold.save = wait; d.lose = true; const look = fns.notifLook(); await tick(5); fns.notifOffNow(); await tick(10); assert.strictEqual(d.rows.size, 0); go(); await look; await tick(10);
    assert.deepStrictEqual([d.rows.size, d.zone, d.drops(), d.asked.slice(-3)], [0, "", null, ["save", "drop", "drop"]], "taken off once more");
  });
});

test("off and on again, the switches' request lost at that moment: the zone is told with the next sync, or the reminders would come by Los Angeles's clock (check round 2, RB-2)", async () => {
  await withPush(async (d) => {
    fns.notifOffNow(); await tick(10); assert.strictEqual(d.zone, "", "the server forgets it with the address"); d.deaf = true; fns.notifOnNow(); await tick(20); assert.deepStrictEqual([d.rows.size, d.zone], [1, ""]);
    d.deaf = false; fns.herAfter(); await tick(10); assert.deepStrictEqual([d.zone, kept().zone], [d.here, d.here]); const n = d.srv.calls.length; fns.herAfter(); await tick(5); assert.strictEqual(d.srv.calls.length, n, "said once");
  });
  // the same with no Off here (check round 3, SB-4): turned off in the phone's own Settings, the address found dead by the next alert, then allowed again; and an Off with this page's own question still out, answered after it
  const again = async (d) => { d.deaf = true; fns.notifOnNow(); await tick(20); assert.deepStrictEqual([d.rows.size, d.zone], [1, ""]); d.deaf = false; fns.herAfter(); await tick(10); assert.deepStrictEqual([d.zone, kept().zone], [d.here, d.here]); };
  await withPush(async (d) => { d.held = null; globalThis.Notification.permission = "denied"; await fns.notifLook(); await tick(10); d.rows.clear(); d.zone = ""; globalThis.Notification.permission = "granted"; await fns.notifLook(); await tick(10); await again(d); });
  await withPush(async (d) => {
    const sb = app.get().sb, rule = sb.rpcs.client_alerts, [wait, go] = later(); sb.rpcs.client_alerts = async (a) => { const r = await rule(a); await wait; return r; }; const q = fns.herSay(); await tick(5); fns.notifOffNow(); await tick(10); go(); await q; await tick(10); sb.rpcs.client_alerts = rule; d.zone = ""; await again(d);
  });
  // off AND on again within that one answer: the zone it says went through was told before the new address was saved, so it is told once more (check round 4)
  await withPush(async (d) => {
    const sb = app.get().sb, rule = sb.rpcs.client_alerts, [wait, go] = later(); let first = true; sb.rpcs.client_alerts = async (a) => { const r = await rule(a); if (first) { first = false; await wait; } return r; };
    const q = fns.herSay(); await tick(5); fns.notifOffNow(); await tick(10); fns.notifOnNow(); await tick(20); assert.deepStrictEqual([d.rows.size, d.zone], [1, ""], "the new address saved, that question still out"); const n = d.srv.calls.length;
    go(); await q; await tick(20); assert.deepStrictEqual([d.zone, kept().zone, d.srv.calls.length - n], [d.here, d.here, 1]); fns.herAfter(); await tick(5); assert.strictEqual(d.srv.calls.length - n, 1, "said once");
  });
});

test("alerts on on two devices whose clocks differ: the one picked up says its own time zone again, once an hour at most, and until it has gone through (check round 4, TA-2)", async () => {
  await withPush(async (d) => {
    const real = Date.now, n = d.srv.calls.length, back = async () => { fns.rulesAgain(); await tick(5); const quiet = d.srv.calls.length; fns.herAfter(); await tick(10); return quiet; };
    try {
      d.zone = AWAY; await back(); assert.deepStrictEqual([d.zone, d.srv.calls.length - n], [AWAY, 0], "told less than an hour ago: nothing more"); for (let k = 0; k < 3; k++) fns.herAfter(); await tick(10);
      Date.now = () => real() + 61 * 6e4; fns.herAfter(); await tick(10); assert.strictEqual(d.srv.calls.length - n, 0, "a computer left open at home says nothing by itself"); d.deaf = true; assert.strictEqual(await back(), n, "with the return's own sync, not before it: the line is there by then");
      assert.strictEqual(d.zone, AWAY); d.deaf = false; fns.herAfter(); await tick(10); assert.deepStrictEqual([d.zone, kept().zone, d.srv.calls.length - n], [d.here, d.here, 1], "lost on the way: with the next sync"); await back(); await back(); assert.strictEqual(d.srv.calls.length - n, 1, "once an hour");
      Date.now = () => real() + 123 * 6e4; d.zone = AWAY; await back(); assert.deepStrictEqual([d.zone, d.srv.calls.length - n], [d.here, 2]); fns.notifOffNow(); await tick(10); Date.now = () => real() + 190 * 6e4; await back(); assert.strictEqual(d.zone, "", "alerts off here: no zone"); assert.match((await import("node:fs")).readFileSync(path.join(here, "../app/main.js"), "utf8"), /else if \(S\.clientMode && notifSub && !winLost\(\) && [^;]*\) zoneUntold\(\);/, "and a window that has lost Fiala writes nothing (v316)");
    } finally { Date.now = real; }
  });
});

test("Allow Notifications turned on and the address's save, or only its answer, lost: it is said again after a sync, five minutes apart, the time zone with it (check round 4, TA-1)", async () => {
  await withPush(async (d) => {
    const real = Date.now, saves = () => d.asked.filter((x) => x === "save").length, state = () => [d.rows.size, d.zone, fns.notifState().saved]; fns.notifOffNow(); await tick(10); assert.deepStrictEqual(state(), [0, "", false]);
    try {
      d.lose = true; fns.notifOnNow(); await tick(20); assert.deepStrictEqual(state(), [1, "", false], "saved there, its answer lost: no zone told"); const n = saves(); d.lose = true; fns.herAfter(); await tick(20); assert.deepStrictEqual([...state(), saves() - n], [1, "", false, 1], "said again, lost again");
      for (let k = 0; k < 4; k++) { fns.herAfter(); await tick(5); } assert.strictEqual(saves() - n, 1, "not with every sync"); Date.now = () => real() + 301e3; fns.herAfter(); await tick(20); assert.deepStrictEqual([...state(), kept().zone, saves() - n], [1, d.here, true, d.here, 2]);
      Date.now = () => real() + 900e3; fns.herAfter(); await tick(20); assert.strictEqual(saves() - n, 2, "saved: said no more"); fns.notifOffNow(); await tick(10); const [wait, go] = later(); d.hold.save = wait; fns.notifOnNow(); await tick(20); const m = saves(); fns.herAfter(); await tick(10); assert.strictEqual(saves() - m, 0, "its first save still out"); go(); await tick(20); assert.deepStrictEqual(state(), [1, d.here, true]);
      fns.notifOffNow(); await tick(10); const off = saves(), reg = fns.pushHooks.reg; let looks = 0; fns.pushHooks.reg = () => { looks++; return reg(); }; Date.now = () => real() + 9e6; fns.herAfter(); await tick(10); assert.deepStrictEqual([...state(), saves() - off, looks], [0, "", false, 0, 0], "turned off: nothing said, nothing looked at");
    } finally { Date.now = real; }
  });
});

test("a sign-out that fails: the address is said again, and once more when the sign-out's own drop lands after it; an Allow waits for no other address's drop (check round 2, RB-4)", async () => {
  await withPush(async (d) => {
    const saves = () => d.asked.filter((x) => x === "save").length, n = saves(); await fns.pushLeaving(); assert.strictEqual(d.rows.size, 0); fns.pushStay(); await tick(20); assert.deepStrictEqual([d.rows.size, saves() - n, fns.notifState().saved], [1, 1, true], "the drop in time: said again, once");
    const [wait, go] = later(); d.hold.drop = wait; fns.pushLeaving(); await tick(5); fns.pushStay(); await tick(20); assert.strictEqual(d.rows.size, 1); go(); await tick(20); assert.deepStrictEqual([d.rows.size, saves() - n, fns.notifState().saved], [1, 3, true], "the drop landed last: the server had none, the page said on");
    // an address of long ago still to be taken off, its answer not coming: the new one is saved meanwhile
    fns.notifOffNow(); await tick(10); localStorage.setItem("fiala.push.drops", JSON.stringify({ who: "jane@example.com", eps: ["https://web.push.apple.com/old"] })); d.hold.drop = later()[0]; fns.dropsAgain(); await tick(5); fns.notifOnNow(); await tick(20); assert.deepStrictEqual([[...d.rows].length, fns.notifState().busy], [1, false]);
    // the browser hands back the very address just turned off, its own drop still out: that drop lands first, then the save, or the server ends with none
    const same = d.held, [slow, land] = later(), m = saves(); d.hold.drop = slow; fns.notifOffNow(); await tick(10); d.held = same; fns.notifOnNow(); await tick(20); assert.deepStrictEqual([saves() - m, fns.notifState().saved], [0, false], "waits for it"); land(); await tick(20);
    assert.deepStrictEqual([[...d.rows], saves() - m, fns.notifState().saved], [[same.endpoint], 1, true]);
  });
});

// ---------- package reminders: the coach's app tells the server how the packages stand ----------
const TPL = "00000000-0000-4000-8000-0000000000f1";
const coach = ({ remind = { on: true, to: "both", sessions: 2, days: 3 }, rule } = {}) => {
  const sb = makeSupabase(), said = []; sb.rpcs.coach_packages = rule || (async (a) => { said.push(clone(a.p_list)); return null; }); start(false, sb);
  maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates", createdAt: "2026-01-01T00:00:00.000Z", remind }); return { sb, said, plan: (id, plan, x) => maps.clients.set(id, { id, name: id, email: id + "@example.com", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", plan, ...x }) };
};
const SESS = (x) => ({ id: "pa", name: "In-home 10", kind: "sessions", size: 10, startedOn: day(-60), adjust: 8, ...x }), told = (list, id) => list.find((x) => x.c === id) || null;

test("the packages told after a sync: who has one running low or used up, once a start and then only when it changed; never Templates, a child or someone with no package", async () => {
  const { sb, said, plan } = coach(); plan("low", SESS()); plan("fine", SESS({ adjust: 5 })); plan("used", SESS({ adjust: 10, whenDone: "pause" })); plan("none", null); plan("month", { id: "pm", kind: "monthly", startedOn: day(-20), until: day(7) });
  plan("kid", SESS(), { birthday: day(-3000), parent: { id: "low" }, choices: { child: { state: "agreed" } } });
  fns.packsTell(); await tick(10); assert.strictEqual(said.length, 1); assert.deepStrictEqual(said[0].map((x) => x.c), ["low", "month", "used"], "in one order, however the records came");
  assert.deepStrictEqual(told(said[0], "low"), { c: "low", held: false, k: "s", n: 2, on: day(-1), renew: true, mark: "pk/pa/" + day(-60) + "/1/s" }, "due at once, on every clock"); assert.deepStrictEqual(told(said[0], "used"), { c: "used", held: true }); assert.deepStrictEqual(told(said[0], "month"), { c: "month", held: false, k: "d", n: 3, on: day(5), renew: false, mark: "pk/pm/" + day(7) + "/d" });
  fns.packsTell(); await tick(10); assert.strictEqual(said.length, 1, "the same: nothing sent"); maps.clients.get("low").plan.adjust = 9; fns.packsTell(); await tick(10); assert.strictEqual(said.length, 2); assert.strictEqual(told(said[1], "low").n, 1);
  for (const [k, v] of [["clientMode", true], ["offline", true], ["syncedOnce", false], ["signedIn", false]]) { const was = app.get()[k]; app.set({ [k]: v }); maps.clients.get("low").plan.adjust = 7 + said.length; fns.packsTell(); await tick(5); app.set({ [k]: was }); assert.strictEqual(said.length, 2, k); }
  assert.ok(sb.log.filter((x) => x.rpc === "coach_packages").length === 2);
});

test("Coach only, or off: no reminder goes to a client; whose package is used up and on hold is told all the same (no alert of workouts they cannot open)", async () => {
  for (const remind of [{ on: false, to: "both" }, { on: true, to: "coach" }, undefined]) { const { said, plan } = coach({ remind: remind || null }); plan("low", SESS()); plan("used", SESS({ adjust: 10, whenDone: "pause" })); fns.packsTell(); await tick(10); assert.deepStrictEqual(said, [[{ c: "used", held: true }]], JSON.stringify(remind)); }
  { const { said } = coach(); fns.packsTell(); await tick(10); assert.deepStrictEqual(said, [[]], "nothing to say is said once: what stands there may be older"); }
});

test("a Time package is told ahead of its day, and what the server's clock counts from there is what the app itself says on each day", () => {
  const Real = Date, at = (n, f) => { const noon = new Real(); noon.setHours(12, 0, 0, 0); noon.setDate(noon.getDate() + n); const off = noon.getTime() - Real.now(); class Fake extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + off); } static now() { return Real.now() + off; } } globalThis.Date = Fake; try { return f(); } finally { globalThis.Date = Real; } };
  let seed = 11; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; }, days = (a, b) => Math.round((Real.parse(b + "T12:00:00Z") - Real.parse(a + "T12:00:00Z")) / 864e5); let seen = 0, due = 0, wrong = 0; const first = [];
  for (let k = 0; k < 260; k++) {
    const { plan } = coach({ remind: { on: true, to: "both", sessions: 1 + rnd(3), days: 1 + rnd(9) } }), renew = rnd(2) === 0, unit = ["days", "weeks", "months"][rnd(3)], length = unit === "days" ? 5 + rnd(30) : unit === "weeks" ? 1 + rnd(5) : 1 + rnd(2), startedOn = day(-rnd(40));
    plan("c", { id: "pm", kind: "monthly", startedOn, length, unit, whenDone: renew ? "renew" : "pause", ...(renew && rnd(4) ? {} : { until: day(rnd(35)) }), ...(rnd(3) ? {} : { size: 4 + rnd(6), inPerson: true }) });
    const r = fns.remindOf(), c = maps.clients.get("c"), next = at(0, () => fns.packNext(c, r)); if (!next) continue; seen++; assert.strictEqual(next.k, "d");
    for (let n = 0; n < 40; n++) { const [iso, now] = at(n, () => [fns.today(), fns.remindNow(c, r)]); if (now && now.mark !== next.mark) break; const is = days(next.on, iso) >= 0, left = next.n - days(next.on, iso); if (left < 1) { if (now) { wrong++; first.push([maps.clients.get("c").plan, r, next, n, now]); } break; } if (is) due++; if (is !== !!now || (now && (now.n !== left || now.renew !== next.renew))) { wrong++; if (first.length < 3) first.push([maps.clients.get("c").plan, r, next, n, now]); break; } }
  }
  assert.ok(seen > 120 && due > 200, "enough to mean something: " + seen + ", " + due); assert.strictEqual(wrong, 0, JSON.stringify(first));
});

test("a session the coach finishes, or takes back, is told once it is saved, not at the next sync: the coach's phone may go straight into a pocket (check round 1)", async () => {
  const { sb, said, plan } = coach(), pause = () => new Promise((r) => setTimeout(r, 400)); plan("low", SESS({ adjust: 7 })); for (const id of ["low", TPL]) sb.seed("ft_clients", id, maps.clients.get(id));
  sb.seed("ft_trainings", "w1", { id: "w1", clientId: "low", title: "Upper", date: day(0), createdAt: "2026-11-01T10:00:00.000Z", inPerson: true, completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Row", sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] }, { client_id: "low" });
  await fns.syncDownNow(); await settle(); await tick(20); assert.deepStrictEqual(said, [[]], "three left: nothing to say yet");
  app.set({ view: { name: "training", id: "w1" } }); fns.setFinished(true); await settle(); await pause(); assert.strictEqual(said.length, 2); assert.strictEqual((told(said[1], "low") || {}).n, 2, "the eighth of ten");
  fns.setFinished(false); await settle(); await pause(); assert.deepStrictEqual(said[2], [], "taken back"); maps.trainings.get("w1").title = "Lower"; fns.scheduleSave("trainings", "w1"); await settle(); await pause(); assert.strictEqual(said.length, 3, "its name is no news of the package");
});

test("after Renew: told once the new package is saved, before the workouts planned for it are announced; a server without the rule is asked once a start, no answer again at the next sync", async () => {
  const { sb, said, plan } = coach(); plan("used", SESS({ adjust: 10, whenDone: "pause" })); sb.seed("ft_clients", "used", maps.clients.get("used")); await fns.syncDownNow(); await settle(); await tick(20); assert.deepStrictEqual(told(said.at(-1), "used"), { c: "used", held: true });
  const c = maps.clients.get("used"); c.plan = { ...c.plan, packs: 2 }; maps.planTouched.add("used"); fns.scheduleSave("clients", "used"); assert.strictEqual(said.length, 1, "not before the server has it"); await settle(); await new Promise((r) => setTimeout(r, 400)); assert.strictEqual(said.length, 2); assert.ok(!(told(said[1], "used") || {}).held);
  let n = 0; const old = coach({ rule: async () => { n++; throw Object.assign(new Error("Could not find the function"), { code: "PGRST202" }); } }); old.plan("low", SESS()); fns.packsTell(); await tick(10); maps.clients.get("low").plan.adjust = 9; fns.packsTell(); await tick(10); assert.strictEqual(n, 1); fns.rulesAgain(); fns.packsTell(); await tick(10); assert.strictEqual(n, 2, "back on screen: asked once more (check round 1)"); fns.packsTell(); await tick(10); assert.strictEqual(n, 2);
  let k = 0; const weak = coach({ rule: async () => { k++; return lost(); } }); weak.plan("low", SESS()); fns.packsTell(); await tick(10); fns.packsTell(); await tick(10); assert.strictEqual(k, 2);
});

// ---------- the page and the taps, on the real page in headless Chrome: five parts, two at a time ----------
const part = (name) => new Promise((res) => execFile(process.execPath, [path.join(here, "alerts-hers-probe.mjs"), name], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 26 }, (e, out) => { try { res(JSON.parse(String(out).trim().split("\n").pop())); } catch (x) { res({ error: String((e && e.message) || x).slice(0, 600) }); } }));
const [[P, X], [K, B, F]] = await Promise.all([["page", "states"], ["kinds", "tab", "closed"]].map(async (names) => { const r = []; for (const n of names) r.push(await part(n)); return r; }));
const spot = (h) => [h.view, h.tab, h.up + (h.page ? " " + h.page : "") + (h.sheet ? " " + h.sheet : "")].join(" "), on = (h, want, why) => assert.strictEqual(spot(h), want, (why || "") + " " + JSON.stringify(h));
const HOME = "client/c1 workouts vClient", COACHING = "client/c1 notes vClient", NOTES = "client/c1 notes vCoachNotes cnotes", PREVIEW = "client/c1 workouts vClient pvSheet", CHAT = "client/c1 notes vPost post", LEFTAT = "training/t5 workouts vTraining", BASE = { allow: true, soon: true, left: true, new: true, say: true, pack: true };

test("Settings: Notifications on a card of its own under Personal Details, Health Details and Health & Safety, once the server has said how the switches stand; none before, none without its rule", () => {
  assert.ok(!P.error, P.error); const at = (cards) => cards.findIndex((c) => c.includes("Notifications"));
  assert.strictEqual(at(P.before[0]), -1); assert.strictEqual(P.before[1], false); assert.strictEqual(at(P.noRule[1]), -1); assert.strictEqual(P.noRule[2], true); assert.deepStrictEqual(P.askedOnce, [false, 0, 1, true], "asked once a start, and once more back on screen (check round 1)"); assert.strictEqual(P.ruleSince[0], 1); assert.ok(at(P.ruleSince[1]) >= 0, "there since: the row comes with no new start"); assert.strictEqual(P.ruleSince[2], 0, "and nothing more is asked");
  assert.deepStrictEqual(P.row[1].slice(0, 3), [["Personal Details", "Health Details", "Health & Safety"], ["Notifications"], ["Goals", "Units & Time", "Appearance"]]);
});

test("the page, word for word as in the pictures of 23 and 29 Dec 2026: Allow Notifications alone until it is on, then a group each with its line under it; no test alert there", () => {
  assert.deepStrictEqual(P.off.words, ["Notifications", "Allow Notifications", "Get alerts on this iPhone, even when Fiala is closed."]); assert.deepStrictEqual(P.off.sw, { allow: false }); assert.deepStrictEqual(P.off.title, ["Notifications", "Settings"]);
  assert.deepStrictEqual(P.allowed.words, ["Notifications", "Allow Notifications", "Get alerts on this iPhone, even when Fiala is closed.", "Workouts", "Workout Reminders", "Alert", "1 hour before", "Finish Reminders", "Only workouts with a time get a reminder before they start. Add a time on the workout\u2019s page. A finish reminder comes an hour after your last set, if the workout is still open.",
    "From Michal", "New Workouts", "Notes & Videos", "Package Reminders", "Get an alert when Michal adds workouts to your plan or sends you a note or video, and when your package is running out."]); assert.deepStrictEqual(P.allowed.sw, BASE);
  assert.deepStrictEqual(P.allowed.log.map((x) => x[0]), ["push_save", "client_alerts"]); assert.deepStrictEqual(P.allowed.log[1][1], { p_set: null, p_zone: P.allowed.zone }, "the reminders come by the phone's own clock");
  assert.deepStrictEqual(P.slow.map((x) => (Array.isArray(x) ? x.map((c) => [c[0], c[1].p_zone]) : x)), [[["client_alerts", null], ["push_save", undefined]], [["client_alerts", P.allowed.zone]], P.allowed.zone], "allowed while the page's own question was out: the zone right after its answer (check round 1)");
  assert.deepStrictEqual(P.apart, { hers: [false, true], row: P.apart.row, his: [true, false] }); assert.deepStrictEqual(P.apart.row.slice(0, 2), [["My Number", "Email"], ["Notifications"]]);
});

test("a switch each, at once and to the server; Alert's list with the one in force ticked; no Alert row without reminders", () => {
  const z = P.allowed.zone; assert.deepStrictEqual(P.newOff, [{ ...BASE, new: false }, [["client_alerts", { p_set: { new: false }, p_zone: z }]]]); assert.deepStrictEqual(P.newOn, [BASE, [["client_alerts", { p_set: { new: true }, p_zone: z }]]]);
  assert.deepStrictEqual(P.leftOff, [{ ...BASE, left: false }, [["client_alerts", { p_set: { left: false }, p_zone: z }]]]); assert.deepStrictEqual(P.leftOn, [BASE, [["client_alerts", { p_set: { left: true }, p_zone: z }]]]);
  assert.deepStrictEqual(P.menu.map((x) => x[0]), ["At time of workout", "5 minutes before", "10 minutes before", "15 minutes before", "30 minutes before", "1 hour before", "2 hours before", "1 day before"]); assert.deepStrictEqual(P.menu.filter((x) => x[1]).map((x) => x[0]), ["1 hour before"]);
  assert.deepStrictEqual(P.lead, [["30 minutes before", "30"], [["client_alerts", { p_set: { lead: 30 }, p_zone: z }]]]);
  assert.strictEqual(P.soonOff[0], true); assert.deepStrictEqual(P.soonOff[1], { ...BASE, soon: false }); assert.deepStrictEqual(P.soonOn[0], [true, "30 minutes before"]);
});

test("no signal: the switch stays as tapped, its words say so, the next sync brings it over; tapped twice, the last stands; refused, as the server has it; Off says no zone any more", () => {
  const later = "Your last change isn\u2019t saved yet. It\u2019s sent once this iPhone is back online.", plain = "Get alerts on this iPhone, even when Fiala is closed.";
  assert.deepStrictEqual(P.noSignal, [{ ...BASE, say: false }, later, true]); assert.deepStrictEqual(P.still, [1, later]); assert.deepStrictEqual([P.sent[0], P.sent[1], P.sent[3], P.quiet], [{ ...BASE, say: false }, plain, false, 0]);
  assert.deepStrictEqual([P.twice[0].pack, P.twice[1], P.twice[2].pack, P.twice[4]], [true, 1, true, true]); assert.deepStrictEqual(P.refused, [{ ...BASE, say: false }, [plain, true]]);
  assert.deepStrictEqual(P.allowOff, { sw: { allow: false }, log: ["push_drop"], next: [["client_alerts", { p_set: null, p_zone: null }]] }); on(P.backTo, "client/c1 workouts vSettings settings"); on(P.again, "client/c1 workouts vNotif notif"); assert.deepStrictEqual(P.elsewhere, { ...BASE, new: false, say: false }, "turned off on another of their devices"); assert.deepStrictEqual(P.leftOpen, [true, false, "1 day before", 1], "and with the page left open meanwhile: as the app comes back on screen (check round 1)");
});

test("Allow Notifications off with no signal: the address is taken off the server after the first sync that can, once, as the policy says; never another account's (check round 1)", () => {
  const [ep, first, kept, again, still, then, gone, after] = P.offLost; assert.deepStrictEqual(first, [["push_drop", ep]]); assert.deepStrictEqual(kept, { who: "jane@example.com", eps: [ep] }); assert.deepStrictEqual([again, still], [[ep], [ep]], "still no signal"); assert.deepStrictEqual([then, gone, after], [[ep], null, []]);
  const call = 'POST /rest/v1/rpc/push_drop {"p_endpoint":"https://web.push.apple.com/gone"}'; assert.strictEqual(F.drops[0][0][0], call, "said after a sync"); assert.deepStrictEqual(F.drops[0][1].eps, ["https://web.push.apple.com/gone"], "the server in trouble: kept"); assert.deepStrictEqual(F.drops[1], [[call], null]); assert.deepStrictEqual(F.drops[2][0], []);
});

test("a tap on each kind: the reminder's workout in its preview, or itself once begun or done; the conversation; new and moved workouts lit on Workouts, however far on; the package at the top. Back is one step", () => {
  assert.ok(!K.error, K.error); on(K.soon[0], PREVIEW); assert.strictEqual(K.soon[0].preview, "Upper Body"); on(K.soon[1], HOME, "closed");
  for (const [k, title, id] of [["begun", "Conditioning", "t2"], ["over", "Lower Body", "t3"]]) { on(K[k][0], "training/" + id + " workouts vTraining", k); assert.strictEqual(K[k][0].title, title); on(K[k][1], HOME, k + ", Back"); }
  on(K.say[0], CHAT); assert.ok(/Michal: Great set\.$/.test(K.say[0].chat), K.say[0].chat); on(K.say[1], NOTES, "Back"); on(K.say[2], COACHING, "Back again"); on(K.card[0], CHAT); assert.ok(/Michal: Keep your heels down$/.test(K.card[0].chat), K.card[0].chat); on(K.card[1], NOTES, "Back"); on(K.card[2], COACHING, "Back again");
  for (const [k, id] of [["fresh", "n4"], ["far", "n22"], ["shift", "n1"], ["today", "t1"]]) { on(K[k][0], HOME, k); assert.strictEqual((K[k][0].lit || {}).id, id, k); assert.ok(Math.abs(K[k][0].lit.mid - 406) < 80, k + " in the middle: " + JSON.stringify(K[k][0].lit)); }
  // (a frame either way: the new row's light runs from its first frame on; on a busy Mac 3 of 144 plays read a hundredth back, on v414 as on the next one, 30 Dec 2026. Begun anew it would read 0.02)
  { const [a, b, same, end] = K.redrawn; assert.ok(a && a[0] === "n4" && a[1] > 0.2 && a[1] < 0.8, JSON.stringify(K.redrawn)); assert.strictEqual(same, false, "the list drawn anew"); assert.ok(b && b[0] === "n4" && b[1] >= a[1] - 0.03 && b[1] - a[1] < 0.25, "the tap's own sync draws the list anew: still lit, from where it was: " + JSON.stringify(K.redrawn)); assert.strictEqual(end, null); }
  assert.deepStrictEqual(K.oneLight, [["n4"], ["n22"]], "two alerts tapped within the second: one light");
  on(K.pack[0], HOME); assert.strictEqual(K.pack[0].y, 0); assert.strictEqual(K.pack[0].lit, null);
  on(K.fromWork[0], PREVIEW, "from another workout"); on(K.fromWork[1], CHAT); on(K.fromWork[2], NOTES); on(K.fromWork[3], COACHING);
});

test("\"Did you finish?\": the workout itself, at the exercise they stopped at; at Finish workout with every set done; as it is once finished; Back to Workouts", () => {
  const at = (h, why, card = "4") => { on(h, LEFTAT, why); assert.strictEqual(h.title, "Upper Body"); assert.deepStrictEqual(h.cur && h.cur[0], card, why); assert.ok(Math.abs(h.cur[1]) <= 24 || (h.end && h.cur[1] > 0 && h.cur[1] < 250), (why || "") + " its card right under the bar, or as far up as the page's end lets it: " + JSON.stringify(h.cur)); assert.ok(h.y > 300, "the finished ones above it: " + h.y); };
  at(K.left[0], "from Coaching"); on(K.left[1], HOME, "Back");
  on(K.leftAll[0], LEFTAT); assert.strictEqual(K.leftAll[0].cur, null); assert.ok(K.leftAll[0].finish && K.leftAll[0].finish[0] === "Finish Workout" && K.leftAll[0].finish[1] > 100 && K.leftAll[0].finish[2] <= 812, "in sight: " + JSON.stringify(K.leftAll[0].finish)); on(K.leftAll[1], HOME, "Back");
  on(K.leftOver[0], LEFTAT, "finished since"); assert.strictEqual(K.leftOver[0].finish, null); on(K.leftOver[1], HOME, "Back"); on(K.leftGone, HOME, "deleted since");
  on(X.leftFar[0], HOME, "their other device, with the plan and none of the sets (check round 3, SB-2)"); at(X.leftFar[1], "...the workout itself with the sync"); on(X.leftFar[2], HOME, "Back"); on(X.leftNone[0], HOME); on(X.leftNone[1], PREVIEW, "every set taken back: to do again"); on(X.leftDark, PREVIEW, "no signal: what this device knows");
  at(K.leftThere[0], "on that workout already, up at its top"); on(K.leftThere[1], LEFTAT + " postSheet", "a note being written: left as it is"); assert.strictEqual(K.leftThere[1].y, 0); on(K.leftThere[2], HOME, "Back");
  assert.deepStrictEqual(F.left[0], ["vTraining"], "Fiala closed: nothing else drawn before it"); at(F.left[1], "Fiala closed"); at(F.left[2], "one exercise more done on another device: there once the first sync is drawn", "5"); on(F.left[3], HOME, "Back");
});

test("a phone that keeps the app's steps (Android's own Back, any browser's tab): after a tap on an alert that Back is one step, to their page (from a note to their Notes page first), wherever it was tapped; no step left over, never out of the app once the page has been touched", () => {
  assert.ok(!B.error, B.error); const want = { soon: [PREVIEW, 1, HOME], left: [LEFTAT, 1, HOME], say: [CHAT, 2, NOTES, COACHING], fresh: [HOME, 0] }, steps = (h, was) => [h.place - was.place, h.depth], over = { page: HOME, preview: PREVIEW, work: "training/t2 workouts vTraining" };
  assert.strictEqual(B.all.length, 16); for (const { from, k, moved, was, open, there, back, more } of B.all) {
    const why = k + " from " + from; assert.ok(moved, why); on(was, HOME, why); assert.strictEqual(was.depth, 0, why); if (over[from]) on(open, over[from], why); else assert.strictEqual(open.page, "settings", why);
    on(there, want[k][0], why); if (k === "soon") assert.strictEqual(there.preview, "Upper Body", why); assert.deepStrictEqual(steps(there, was), [want[k][1], want[k][1]], why + ": its steps"); if (!back) continue;
    on(back, want[k][2], why + ", Back"); assert.deepStrictEqual(steps(back, was), k === "say" ? [1, 1] : [0, 0], why + ", Back: no step left"); if (!more) continue;
    on(more, want[k][3], why + ", Back twice"); assert.deepStrictEqual(steps(more, was), [0, 0], why + ", Back twice: no step left");
  }
  { const [was, there, back, more] = B.two; on(there, CHAT, "a note's alert over the reminder's preview"); assert.deepStrictEqual(steps(there, was), [2, 2]); on(back, NOTES); assert.deepStrictEqual(steps(back, was), [1, 1]); on(more, COACHING); assert.deepStrictEqual(steps(more, was), [0, 0]); }
  { const [was, there, back] = B.start; on(there, "training/t1 workouts vTraining", "its Start workout"); assert.deepStrictEqual(steps(there, was), [1, 1]); on(back, HOME); assert.deepStrictEqual(steps(back, was), [0, 0]); }
  { const [seen, before, synced, after, back] = F.anew; assert.deepStrictEqual(seen, ["vClient"]); on(before, PREVIEW, "Fiala closed, in a window of its own"); assert.strictEqual(before.preview, "Upper Body"); assert.strictEqual(synced, false, "before the first sync"); on(after, PREVIEW); assert.strictEqual(after.preview, "Upper Body B", "as the server has it"); assert.deepStrictEqual([after.depth, after.place], [before.depth, before.place]); on(back, HOME); assert.deepStrictEqual([back.depth, back.place], [0, before.place - 1]); }
});

test("a tapped alert that waits for its sync moves nothing under a finger, nor a page they have scrolled since: a workout being dragged lands on the day under it (check round 2, RB-3)", () => {
  const [was, over, after, later] = X.drag; assert.ok(over.up, "lifted: " + JSON.stringify(X.drag)); assert.deepStrictEqual([over.strip, over.lit], [was.strip, null], "the week stands still under the drag"); assert.strictEqual(after.day, X.dragTo, "dropped where the finger was"); assert.strictEqual(later.lit, "n1", "shown once the finger is up"); assert.notStrictEqual(later.strip, was.strip);
  assert.deepStrictEqual(X.underSwipe.slice(0, 2), [[0, null], [0, null]], "a row half swiped"); assert.strictEqual(X.underSwipe[2][1], "n1"); assert.deepStrictEqual(X.readOn, [260, "n1"], "read on meanwhile: lit where it is, the page not moved");
});

test("over what was open: there already, left as it is; a sheet closes, words half typed are kept, a weight saved; \"Nice work\" and the coach's Congratulations give way and move nothing later", () => {
  assert.ok(!X.error, X.error); on(X.there[0], PREVIEW); on(X.there[1], CHAT); assert.strictEqual(X.there[2], "Half an ans"); assert.strictEqual(X.overPreview[0], "Day 4"); on(X.overPreview[1], PREVIEW); assert.strictEqual(X.overPreview[1].preview, "Upper Body");
  assert.strictEqual(X.overNote[0], "postSheet"); on(X.overNote[1], CHAT); assert.strictEqual(X.overNote[2], "Felt heavy"); on(X.weight[0], HOME); assert.deepStrictEqual(X.weight[1], ["135", "", ""]);
  for (const k of ["nice", "congrats"]) { assert.strictEqual(X[k][0], "vCelebrate", k); on(X[k][1], CHAT, k); on(X[k][2], CHAT, k + ", its time gone by"); }
});

test("whose it is, and what is not theirs to open: another account's alert, the coach's kinds, a later version's; a page closed; a day the app was closed on", () => {
  X.whose.slice(0, 5).forEach((h, i) => on(h, "training/t2 workouts vTraining", "case " + i)); X.whose.slice(5).forEach((h) => on(h, "clients workouts vClients", "in the coach's app"));
  on(X.paused[0], HOME); assert.strictEqual(X.paused[0].lit, null); on(X.paused[1], COACHING); on(X.used, HOME); on(X.closedDay, HOME); assert.strictEqual(X.closedDay.lit, null);
});

test("not on the phone yet: their page at once, the thing itself as the sync brings it, unless they have gone on", () => {
  on(X.late[0], HOME); assert.strictEqual(X.late[0].lit, null); on(X.late[1], HOME); assert.strictEqual((X.late[1].lit || {}).id, "z9"); on(X.lateNote[0], COACHING); on(X.lateNote[1], CHAT); assert.ok(/One more thing$/.test(X.lateNote[1].chat)); on(X.goneOn, "training/t2 workouts vTraining");
});

test("moved while the phone was away: nothing lit on the old day; the row on its new one with the sync, in the middle; at once when the phone knows the day (check round 1)", () => {
  on(X.moved[0], HOME); assert.strictEqual(X.moved[0].lit, null, "the old day stands on the phone: " + JSON.stringify(X.moved[0].lit)); for (const h of [X.moved[1], X.movedHere, X.movedAgain]) { on(h, HOME); assert.strictEqual((h.lit || {}).id, "n1"); assert.ok(Math.abs(h.lit.mid - 406) < 80, JSON.stringify(h.lit)); }
});

test("far down a long plan: Up next opened in one drawing, as far as it needs; for one skipped since it stays folded, nothing lit (check round 1)", () => {
  const [short, lit, drawn, rows] = X.far; assert.strictEqual((lit || {}).id, "n22"); assert.ok(drawn <= 3, "drawn " + drawn + " times: once for every five rows before"); assert.ok(short < 6 && rows >= 25, short + " rows, then " + rows); assert.deepStrictEqual(X.skipped, [short, null, short]);
});

test("a note this phone has not heard of yet, with one of the app's own questions due: the note opens as the server brings it, and the question comes once they are back on their own page (check round 1)", () => {
  assert.ok(!F.question[0].asking, "the question came first"); on(F.question[0], CHAT); assert.ok(/One more thing$/.test(F.question[0].chat), F.question[0].chat); on(F.question[1], NOTES); assert.ok(!F.question[2], "not over the Notes page, as over any page of theirs"); on(F.question[3], COACHING); assert.strictEqual(F.question[4], true, "asked once back");
});

test("Fiala closed or away: it opens straight on the thing, nothing else drawn before it; once a tap; an old one, or another account's, opens nothing", () => {
  assert.ok(!F.error, F.error); assert.deepStrictEqual(F.first[1], ['POST /rest/v1/rpc/client_alerts {"p_set":null,"p_zone":null}'], "asked once at a start"); assert.deepStrictEqual(F.first[2].set, ALL);
  assert.deepStrictEqual(F.soon[0], ["vClient"]); on(F.soon[1], PREVIEW); assert.strictEqual(F.closedOn, "settings"); assert.deepStrictEqual(F.say[0], ["vPost"]); on(F.say[1], CHAT); on(F.say[2], NOTES); on(F.say[3], COACHING); assert.deepStrictEqual(F.far[0], ["vClient"]); on(F.far[1], HOME); assert.ok(F.far[1].y > 1000);
  on(F.again, HOME); assert.ok(F.again.y === 0); on(F.tooOld, HOME); on(F.other, HOME); assert.deepStrictEqual(F.news[0], ["vClient"]); assert.strictEqual((F.news[1].lit || {}).id, "z9"); on(F.away, CHAT);
});

test("no signal: what the phone holds, the Notifications row with it; a reload lands back on the page before the server answers; signed out: what was tapped once they are in", () => {
  on(F.noSignal[0], PREVIEW); assert.deepStrictEqual(F.noSignal[1], [true, false]); on(F.reload[0], "client/c1 workouts vNotif notif"); assert.strictEqual(F.reload[1], false); assert.strictEqual(F.reload[2], "notif");
  assert.strictEqual(F.login[0], "vLogin"); on(F.login[1], CHAT); assert.ok(/Keep your heels down$/.test(F.login[1].chat));
});

test("the sign-in over, found out by the library at the start: what was tapped and a switch not sent yet wait for the same person; a sign-out by hand sends the switch first and leaves nothing (check round 1)", () => {
  const [before, up, kept, after, calls, served, last] = F.ended; assert.deepStrictEqual(before.want, { say: false }); assert.strictEqual(up, "vLogin"); assert.deepStrictEqual(kept, before); on(after, CHAT); assert.ok(/Michal: Great set\.$/.test(after.chat), after.chat);
  assert.deepStrictEqual(calls, ['POST /rest/v1/rpc/client_alerts {"p_set":{"say":false},"p_zone":null}']); assert.strictEqual(served.say, false); assert.deepStrictEqual([last.set.say, last.want], [false, undefined]);
  assert.deepStrictEqual(F.byHand, [{ pack: false }, true, "vLogin", false, null]);
});
