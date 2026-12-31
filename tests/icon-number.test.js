// The number on Fiala's icon (the owner's ask of 30 Dec 2026, "can I have the little notification number on the app icon", and, after the picture, "Yes, both"): on
// the coach's devices how many Notifications wait, on a client's what is new from the coach, where Allow Notifications is on. Fiala open: the page sets it
// (iconSay in app/main.js). Fiala closed: the worker counts one up for each alert with a line in there, never twice for one (iconUp in sw.js). Here the worker and
// the page each on its own, and one count against the other over many made-up days; further down both for real, in headless Chrome (icon-number-probe.mjs).
// Made-up people only.
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
import { makeSupabase } from "./fake-supabase.js";
import * as fn from "../supabase/functions/push/index.ts";
import { worker as bare } from "./push-world.js";
const here = path.dirname(fileURLToPath(import.meta.url)), app = await load(), { fns, maps } = app, clone = (x) => JSON.parse(JSON.stringify(x));
const uid = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0"), ago = (min) => new Date(Date.now() - min * 60e3).toISOString(), MIN = 60e3;

// ---------- the worker: Fiala closed ----------
// an alert as the push function words and sends it, about a made-up client's workout
const A = (kind, t, x = {}) => ({ event: uid(5000 + Math.floor(Math.random() * 1e6)), kind, client: "c1", name: "Jane Smith", todo: null, training: t, title: "Upper Body", ...x });
const DONE = (t, x) => fn.alertOf(A("done", t, { rows: [{ done: true, setsDone: 3, repsDone: ["8", "8", "8"] }], ...x })), SKIP = (t, x) => fn.alertOf(A("skip", t, { reason: "Knee is sore", ...x })), MOVE = (t, x) => fn.alertOf(A("move", t, { date: "2026-12-28", time: "17:30", had: "", ...x }));
const NOTE = (t, r, p = null, x) => fn.alertOf(A("note", t, { row: r, post: p, exercise: "Bench press", text: "Felt it in the left shoulder", ...x })), SAY = (t, r, p = null, x) => fn.herAlertOf(A("say", t, { row: r, post: p, exercise: "Bench press", text: "Try a wider grip", ...x }));
const several = (kind, n, c = "c1") => { const out = fn.gather(Array.from({ length: n }, (_, i) => A(kind, "g" + i, { client: c, date: "2026-12-28", time: "" }))); assert.strictEqual(out.length, 1); assert.deepStrictEqual(out[0].message.open, { k: "client", c }); return out[0].message; };
const worker = (o) => { const w = bare(o), push = w.push; w.push = (m) => { let t = 0; return Promise.race([push(m), new Promise((_, no) => { t = setTimeout(() => no(new Error("the worker is still held 8 s later")), 8000); })]).finally(() => clearTimeout(t)); }; return w; };   // (a worker never let go fails its test in words, not the whole run)
const said = (n = 3, x = {}) => ({ n, on: [], has: [], at: Date.now() - 60 * MIN, up: [], ...x });   // what the page last said, an hour ago
const total = (x) => (x.up || []).reduce((sum, u) => sum + u[1], x.n);   // the page's own count and what the worker has counted up since

test("the icon's number, Fiala closed: each alert with a line in the Notifications counts one up, once the alert itself is shown", async () => {
  for (const [why, m] of [["a finish", DONE("t1")], ["a skip", SKIP("t1")], ["a move", MOVE("t1")], ["a typed note", NOTE("t1", "r1")], ["a video or a picture", NOTE("t1", "r1", "p1", { media: "mp4" })], ["a client's: the coach's note", SAY("t1", "r1")], ["a client's: the coach's answer", SAY("t1", "r1", "a1")]]) {
    const w = worker({ badge: true, icon: said() }), was = clone(w.icon); await w.push(m); assert.deepStrictEqual([w.shown.length, w.badges, total(w.icon)], [1, [4], 4], why); assert.deepStrictEqual(w.order, ["shown", "number 4"], why + ": the alert first"); assert.deepStrictEqual({ ...w.icon, up: [] }, was, why + ": the page's own count stays as the page said it");
  }
  const w = worker({ badge: true, icon: said(0) }); for (const m of [DONE("t1"), NOTE("t1", "r1", "p1"), NOTE("t1", "r1", "p2"), SKIP("t2")]) await w.push(m); assert.deepStrictEqual(w.badges, [1, 2, 3, 4], "from none, one after another");
});

test("the icon's number, Fiala closed: what has no line in there changes no number (a test, Health & Safety, a reminder, \"Did you finish?\", new and moved workouts, a package)", async () => {
  const starts = Date.now() + 60 * MIN, H = (kind, x) => fn.herAlertOf({ event: uid(1), kind, client: "c1", todo: null, training: "t1", title: "Upper Body", today: "2026-12-30", ...x });
  for (const m of [{ ...fn.TEST, test: "abc-1" }, fn.TEST, fn.alertOf(A("health", undefined)), H("soon", { date: "2026-12-30", time: "17:30", lead: 60, left: 60, starts }), H("left", { n: 14, of: 25 }), H("new", { n: 1, date: "2026-12-31", last: "2026-12-31" }), H("shift", { n: 1, date: "2026-12-31", last: "2026-12-31", had: "" }), H("pack", { k: "s", n: 1, renew: false }), { title: "Later", body: "A kind of a later version's", tag: "x", open: { k: "birthday", c: "c1" } }]) {
    assert.ok(m && m.body, JSON.stringify(m)); const w = worker({ badge: true, icon: said() }), was = clone(w.icon); await w.push(m); assert.deepStrictEqual([w.shown.length, w.badges, w.icon], [1, [], was], m.body);
  }
});

test("the icon's number, Fiala closed: never twice for one line", async () => {
  const w = worker({ badge: true, icon: said(3, { on: ["w/t1", "n/t2/r1/", "n/t2/r1/p1"] }) });
  await w.push(DONE("t1")); assert.deepStrictEqual(w.badges, [], "a missed workout done after all, or one moved and then done: its line changes, the number not");
  await w.push(NOTE("t2", "r1")); await w.push(NOTE("t2", "r1", "p1")); assert.deepStrictEqual(w.badges, [], "a note written anew before it was read: one line");
  const m = NOTE("t2", "r1", "p2"); await w.push(m); await w.push(m); assert.deepStrictEqual(w.badges, [4], "the same alert sent again"); await w.push(MOVE("t5")); await w.push(MOVE("t5")); await w.push(DONE("t5")); assert.deepStrictEqual(w.badges, [4, 5], "moved twice, then done: one line");
  const g = several("skip", 3); await w.push(g); await w.push(g); assert.deepStrictEqual(w.badges, [4, 5, 8], "three skipped in one go, their alert sent again"); await w.push(several("move", 2)); assert.deepStrictEqual(w.badges, [4, 5, 8, 10], "two more later: news of their own");
});

test("the icon's number, Fiala closed: what was read there before its alert came is not counted again; ten minutes on, the same thing is news", async () => {
  const has = ["done/t1", "n/t2/r1/", "skip/t3", "client/c1", "client/c1"];
  for (const [min, want] of [[0, 0], [2, 0], [9.9, 0], [10.1, 1], [600, 1]]) for (const m of [DONE("t1"), NOTE("t2", "r1"), SKIP("t3")]) {
    const now = Date.now(), w = worker({ badge: true, now, icon: said(3, { has, at: now - min * MIN }) }); await w.push(m); assert.deepStrictEqual(w.badges, want ? [4] : [], m.body + ", " + min + " minutes on");
  }
  const now = Date.now(), fresh = () => worker({ badge: true, now, icon: said(3, { has, at: now - MIN }) });
  { const w = fresh(); await w.push(DONE("t3")); assert.deepStrictEqual(w.badges, [4], "read as skipped, then done after all: news"); } { const w = fresh(); await w.push(NOTE("t2", "r1", "p9")); assert.deepStrictEqual(w.badges, [4], "another note there"); }
  for (const h of [-1, -24]) { const w = worker({ badge: true, now, icon: said(3, { has, at: now - h * 60 * MIN }) }); await w.push(DONE("t1")); assert.deepStrictEqual(w.badges, [4], "the device's clock set back by " + -h + " h since: what the page had then says nothing about now"); }
  { const w = fresh(); await w.push(several("skip", 2)); assert.deepStrictEqual(w.badges, [], "both on the page already"); } { const w = fresh(); await w.push(several("skip", 5)); assert.deepStrictEqual(w.badges, [6], "five, two of them there already"); } { const w = fresh(); await w.push(several("skip", 5, "c2")); assert.deepStrictEqual(w.badges, [8], "another client's five"); }
});

test("the icon's number, Fiala closed: two alerts in the same moment count two; where the page has said no number (alerts off, signed out, not opened since) none begins; a browser that shows none is left alone", async () => {
  { const w = worker({ badge: () => tick(20), icon: said() }); await Promise.all([DONE("t1"), SKIP("t2"), NOTE("t3", "r1")].map((m) => w.push(m))); assert.deepStrictEqual(w.badges, [4, 5, 6]); assert.strictEqual(total(w.icon), 6); assert.strictEqual(w.shown.length, 3); }
  { const w = worker({ badge: true }); await w.push(DONE("t1")); assert.deepStrictEqual([w.shown.length, w.badges, w.icon], [1, [], null]); }
  { const w = worker({ ua: "Mozilla/5.0 (Linux; Android 15) Chrome/159.0", icon: said() }), was = clone(w.icon); await w.push(DONE("t1")); assert.deepStrictEqual([w.shown.length, w.icon], [1, was]); }
  { const w = worker({ icon: said() }); await w.push(DONE("t1")); assert.strictEqual(w.shown.length, 1, "no navigator at all"); }
});

test("the icon's number, Fiala closed: a store that never answers, one that throws, a number the device refuses: the alert is shown all the same, at once, and the next one counts", async () => {
  { const w = worker({ badge: true, icon: said(), open: "never" }), t0 = Date.now(); await w.push(DONE("t1")); assert.strictEqual(w.shown.length, 1); assert.ok(w.shown[0].ms < 500, "not held up: " + w.shown[0].ms); const took = Date.now() - t0; assert.ok(took >= 2500 && took < 4500, "the worker let go after 3 s: " + took); assert.deepStrictEqual(w.badges, []); }
  { const w = worker({ badge: true, icon: said(), open: "never" }), t0 = Date.now(); await Promise.all([DONE("t1"), SKIP("t2"), MOVE("t3")].map((m) => w.push(m))); const took = Date.now() - t0; assert.strictEqual(w.shown.length, 3); assert.ok(took < 4500, "three at once: each let go after its own 3 s, not one after the other: " + took); }
  { let n = 0; const w = worker({ badge: true, icon: said(), open: () => (n++ ? 0 : "never") }); await w.push(DONE("t1")); await w.push(SKIP("t2")); assert.deepStrictEqual([w.shown.length, w.badges], [2, [4]], "one that never answered holds up no later one"); }
  { let no = true; const w = worker({ badge: () => { if (no) throw new DOMException("no", "NotAllowedError"); }, icon: said() }); await w.push(DONE("t1")); no = false; await w.push(SKIP("t2")); assert.deepStrictEqual([w.shown.length, w.badges, total(w.icon)], [2, [4, 5], 5]); }
  { const w = worker({ badge: true, icon: { n: 3 } }); await w.push(DONE("t1")); assert.deepStrictEqual([w.shown.length, w.badges], [1, []], "a note of the page's in another shape: nothing said"); }
});

// ---------- the page: Fiala open ----------
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, TPL = "00000000-0000-4000-8000-0000000000f1", EP = "https://web.push.apple.com/this-one", MARK = "fiala.push.saved";
const ex = (id, name, x) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb", ...x });
const W = (id, x) => ({ id, clientId: "c1", title: "Full Body", date: day(2), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex(id + "r", "Squat")], ...x });
const C = (id, name, x) => ({ id, name, email: id + "@example.com", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] }, ...x });
const finished = (min) => ({ date: day(0), completedAt: ago(min), completedBy: "client" }), moved = (min) => ({ movedAt: ago(min), movedBy: "client", movedFrom: { date: day(1), time: "", to: day(2) + " " } });
// a device with alerts on: what the browser offers, its pointer cache, the number on its icon
const device = async (hers, { on = true, api = true, perm = "granted", cache = null, badge = null } = {}) => {
  await tick(5);                                                    // (what the last one had still to say)
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); app.reset(); localStorage.removeItem(MARK); localStorage.removeItem("fiala.window"); localStorage.removeItem("fiala.seen.coach.v1"); fns.herForget && fns.herForget();
  const d = { store: new Map(), said: [], calls: 0, sub: on ? { endpoint: EP, toJSON: () => ({ endpoint: EP, keys: { p256dh: "k", auth: "a" } }), unsubscribe: async () => { d.sub = null; return true; } } : null };
  const c = { match: async (k) => { d.calls++; return d.store.has(k) ? new Response(d.store.get(k)) : undefined; }, put: async (k, r) => { d.store.set(k, await r.text()); }, delete: async (k) => d.store.delete(k) };
  d.cache = c; Object.defineProperty(globalThis, "caches", { configurable: true, value: { open: cache || (async () => c) } }); globalThis.Notification = { permission: perm };
  for (const [k, f] of [["setAppBadge", async (n) => { d.said.push(n); if (badge) await badge(n); }], ["clearAppBadge", async () => { d.said.push(0); if (badge) await badge(0); }]]) Object.defineProperty(navigator, k, { configurable: true, writable: true, value: api ? f : undefined });
  const sb = makeSupabase(); sb.rpcs.push_save = async () => true; sb.rpcs.push_drop = async () => true; Object.assign(fns.pushHooks, { here: () => true, reg: () => ({ pushManager: { getSubscription: async () => d.sub, subscribe: async () => (d.sub = { endpoint: EP, toJSON: () => ({ endpoint: EP, keys: {} }), unsubscribe: async () => { d.sub = null; return true; } }) } }) });
  const email = hers ? "c1@example.com" : "coach@example.com"; if (on) localStorage.setItem(MARK, JSON.stringify({ ep: EP, who: email, saved: true }));
  app.set({ sb, backend: hers ? fns.clientBackend : fns.cloudBackend, signedIn: true, signingOut: null, offline: false, syncedOnce: true, syncedAt: Date.now() - 1000, clientMode: hers, myClientId: hers ? "c1" : null, sessionEmail: email, tab: "workouts", view: hers ? { name: "client", id: "c1" } : { name: "clients" }, renderedTraining: null });
  d.kept = () => (d.store.has("/icon") ? JSON.parse(d.store.get("/icon")) : null); d.look = async () => { await fns.notifLook(); await tick(450); }; d.end = () => { app.reset(); Object.assign(fns.pushHooks, was); delete globalThis.caches; delete globalThis.Notification; delete navigator.setAppBadge; delete navigator.clearAppBadge; localStorage.removeItem(MARK); app.set({ sb: null }); };
  return d;
};
const was = { here: fns.pushHooks.here, reg: fns.pushHooks.reg };
const GYM = "67796d00" + "c1".slice(8), PLAIN5 = ["n/t4/a1/p1", "n/t4/a2/", "w/t1", "w/t2", "w/t3"];
const news = () => {                                                // the coach's: five things of two clients, and one of a paused client's, which is not listed
  for (const c of [C("c1", "Jane Smith"), C("c2", "Tom Brown"), C("c3", "Paused One", { paused: true })]) maps.clients.set(c.id, c);
  for (const t of [W("t1", finished(3)), W("t2", { date: day(0), skippedAt: ago(5), skipReason: "Knee is sore" }), W("t3", moved(7)), W("t4", { rows: [ex("a1", "Squat", { posts: [{ id: "p1", at: ago(9), by: "client", text: "Left knee felt off" }] }), ex("a2", "Row", { clientNote: "Too heavy", clientNoteBy: "client", clientNoteAt: ago(11) })] }), W("u1", { clientId: "c2" }), W("v1", { clientId: "c3", ...finished(4) })]) maps.trainings.set(t.id, t);
};

test("the icon's number, Fiala open, the coach's: as many as the tray says; each thing read takes one off by itself, the last one the number", async () => {
  const d = await device(false); try {
    news(); await d.look(); assert.strictEqual(fns.inboxItems().length, 5); assert.deepStrictEqual(d.said, [5]);
    assert.deepStrictEqual(clone(d.kept().on).sort(), PLAIN5); assert.deepStrictEqual(clone(d.kept().has).sort(), ["client/c1", "client/c1", "done/t1", "move/t3", "n/t4/a1/p1", "n/t4/a2/", "skip/t2"]); assert.ok(Math.abs(d.kept().at - Date.now()) < 2000);
    const c = maps.clients.get("c1"), read = async (k) => { assert.strictEqual(fns.readItem("c1", fns.ibKey(fns.inboxItems().find((x) => x.k === k))), true); await tick(450); };
    await read("done"); assert.deepStrictEqual(d.said, [5, 4], "one read with a swipe, nothing drawn"); await read("note"); assert.deepStrictEqual(d.said, [5, 4, 3]); await read("skip"); assert.deepStrictEqual(d.said, [5, 4, 3, 2]);
    fns.markNoteSeen(c, fns.inboxItems().find((x) => x.x).x.id); await tick(450); assert.deepStrictEqual(d.said, [5, 4, 3, 2, 1], "a new note opened"); fns.clearUnread(c); await tick(450); assert.deepStrictEqual(d.said, [5, 4, 3, 2, 1, 0]); assert.deepStrictEqual([d.kept().n, d.kept().on], [0, []]);
    assert.ok(d.kept().has.includes("done/t1") && d.kept().has.includes("n/t4/a1/p1"), "read now, their alerts may still be on their way");
    maps.trainings.get("u1").completedAt = ago(0); maps.trainings.get("u1").completedBy = "client"; fns.render(); await tick(450); assert.deepStrictEqual(d.said.splice(0), [5, 4, 3, 2, 1, 0, 1], "a sync brought one more");
    maps.trainings.set("o1", W("o1", { date: day(-40), createdAt: ago(41 * 1440), completedAt: ago(40 * 1440), completedBy: "client" })); fns.render(); await tick(450); fns.markWorkoutsSeen(c, ["o1"]); await tick(450); assert.deepStrictEqual(d.said.splice(0), [2, 1], "a finish weeks old, read at last");
    // what has no alert is in it too: a workout missed (its line, should it be done after all, is the same one), a gym video, a finish day the client changed
    maps.trainings.set("m1", W("m1", { date: day(-2), createdAt: ago(9 * 1440) })); maps.trainings.set(GYM, { ...W(GYM), kind: "gym", title: "Gym & equipment", date: "", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0, posts: [{ id: "g1", at: ago(1), by: "client", video: { secs: 9, w: 9, h: 16, type: "mp4" } }] }] });
    fns.render(); await tick(450); assert.deepStrictEqual(fns.inboxItems().map((it) => it.k).sort(), ["done", "miss", "vid"]); assert.deepStrictEqual(d.said, [3]); assert.deepStrictEqual(clone(d.kept().on).sort(), ["n/" + GYM + "/gym/g1", "w/m1", "w/u1"]);
    // what the worker goes by follows each change, the number the same or not: a finish read on the Mac, whose alert is still to come here; one read as another comes; one more missed as the last one is read; a finish day the client changed, which has no line
    const more = async () => { fns.render(); await tick(450); return d.kept(); }; c.seenFinished.push("r1"); maps.trainings.set("r1", W("r1", finished(2))); assert.ok((await more()).has.includes("done/r1")); fns.clearUnread(maps.clients.get("c2")); maps.trainings.set("u2", W("u2", { clientId: "c2", ...finished(1) })); assert.ok((await more()).on.includes("w/u2") && !d.kept().on.includes("w/u1"));
    const { has } = d.kept(); fns.readItem("c1", fns.ibKey(fns.inboxItems().find((x) => x.k === "miss"))); maps.trainings.set("m2", W("m2", { date: day(-1), createdAt: ago(9 * 1440) })); await more(); assert.deepStrictEqual([d.kept().has, d.kept().on.includes("w/m2"), d.kept().on.includes("w/m1")], [has, true, false], "its line alone, or the one read, done after all, was no news"); assert.deepStrictEqual([...new Set(d.said)], [3], "the number the same");
    Object.assign(maps.trainings.get("r1"), { dayPicked: true, dayMovedAt: ago(0), dayMovedBy: "client" }); assert.strictEqual((await more()).n, 4); assert.strictEqual(d.said.at(-1), 4); assert.strictEqual(d.kept().on.length, 3);
  } finally { d.end(); }
});

test("the icon's number, Fiala open, a client's: what is new from the coach, as the red number on their Coaching tab; paused, none", async () => {
  const d = await device(true); try {
    maps.clients.set("c1", C("c1", "Jane Smith")); const at = (min) => ago(min);
    maps.trainings.set("t1", W("t1", { rows: [ex("a1", "Squat", { clientNote: "Slower down", clientNoteBy: "coach", clientNoteAt: at(30), answers: [{ id: "a-1", at: at(20), text: "Looks good" }, { id: "a-2", at: at(10), video: { secs: 9, w: 9, h: 16, type: "mp4" } }] }), ex("a2", "Row", { clientNote: "My own", clientNoteBy: "client", clientNoteAt: at(5), posts: [{ id: "p1", at: at(5), by: "client", text: "Mine" }] })] }));
    await d.look(); const c = maps.clients.get("c1"); assert.strictEqual(fns.herUnread(c).length, 3); assert.deepStrictEqual(d.said, [3]); assert.deepStrictEqual(clone(d.kept().on).sort(), ["n/t1/a1/", "n/t1/a1/a-1", "n/t1/a1/a-2"]); assert.deepStrictEqual(clone(d.kept().has).sort(), ["n/t1/a1/", "n/t1/a1/a-1", "n/t1/a1/a-2"], "the coach's alone, never the client's own");
    fns.readItem("c1", fns.herUnread(c)[0].id); await tick(450); assert.deepStrictEqual(d.said, [3, 2]); c.paused = true; fns.render(); await tick(450); assert.deepStrictEqual(d.said, [3, 2, 0], "paused: nothing there to open"); c.paused = false; fns.render(); await tick(450); assert.deepStrictEqual(d.said, [3, 2, 0, 2]);
    fns.clearUnread(c); await tick(450); assert.deepStrictEqual(d.said, [3, 2, 0, 2, 0]);
  } finally { d.end(); }
});

test("the icon's number: an alert counted up while Fiala was closed stays on top of the page's own count until its thing is here or a sync begun after it is in, at a start, on a return and with no signal: never down and up again, and what is read meanwhile is off at once", async () => {
  const d = await device(false), late = (...up) => d.store.set("/icon", JSON.stringify({ ...d.kept(), up })), look = async () => { fns.render(); await tick(450); }, u1 = () => maps.trainings.get("u1"); try {
    news(); await d.look(); assert.deepStrictEqual(d.said, [5]); const at = Date.now(), up = ["n/u1/u1r/", 1, at]; late(up);
    await look(); assert.deepStrictEqual(d.said, [5, 6], "the copy is from before the alert"); assert.deepStrictEqual([d.kept().n, d.kept().up], [5, [up]]); app.set({ syncedOnce: false, syncedAt: 0 }); await look(); assert.deepStrictEqual(d.said, [5, 6], "a start, the first sync still to come");
    fns.clearUnread(maps.clients.get("c1")); await tick(450); assert.deepStrictEqual(d.said, [5, 6, 1], "five read with no signal: off at once, the one that is not here yet stays"); assert.deepStrictEqual([d.kept().n, d.kept().up], [0, [up]]);
    app.set({ syncedOnce: true, syncedAt: at }); await look(); assert.deepStrictEqual(d.said, [5, 6, 1], "a sync begun in that very moment may not have a note, whose alert goes out at once"); Object.assign(u1().rows[0], { clientNote: "Tight hip", clientNoteBy: "client", clientNoteAt: ago(0) }); await look(); assert.deepStrictEqual(d.said, [5, 6, 1, 1], "it had it: its own line now, not counted twice"); assert.deepStrictEqual([d.kept().n, d.kept().on, d.kept().up], [1, ["n/u1/u1r/"], []]);
    // a finish, a skip or a move has stood on the server for a minute when its alert goes out: a sync begun shortly before the alert has it, though several in one go name no workout to know them by
    const b = at - 100000, begun = async (ms) => { app.set({ syncedAt: b + ms }); await look(); return d.said.slice(4); }; late(["c/abc", 3, b + 60000], ["w/gone", 1, b + 70000], ["n/gone/x/", 1, b + 60000]);
    assert.deepStrictEqual(await begun(10000), [6], "three skipped in one go, one more, and a note; a sync begun a while before them"); assert.deepStrictEqual(await begun(10001), [6, 3], "less than a minute before the first alert: the three were there"); assert.deepStrictEqual(await begun(20001), [6, 3, 2], "and the one more"); assert.deepStrictEqual(await begun(60000), [6, 3, 2], "the note not yet"); assert.deepStrictEqual(await begun(60001), [6, 3, 2, 1], "begun after them all: the page's own count, whatever became of them"); assert.deepStrictEqual(d.kept().up, []);
    late(["w/x", 1, Date.now() + 9e6]); await look(); assert.deepStrictEqual(d.said.slice(4), [6, 3, 2, 1, 1], "the device's clock set back since: no wait for a moment that is still to come"); assert.deepStrictEqual(d.kept().up, []);
    // a read begun just before the alert has brought the thing, and it is read at once, its conversation on screen: a post is known by its id, nothing is left of it; a note's words may be older ones, written anew since
    const soon = Date.now() - 1; app.set({ syncedAt: soon - 900 }); u1().rows[0].posts = [{ id: "p9", at: ago(0), by: "client", text: "Is this right?" }]; fns.clearUnread(maps.clients.get("c2")); late(["n/u1/u1r/p9", 1, soon], ["n/u1/u1r/", 1, soon]); await look(); assert.deepStrictEqual([d.said.at(-1), d.kept().n, d.kept().up], [1, 0, [["n/u1/u1r/", 1, soon]]]);
  } finally { d.end(); }
});

test("the icon's number is said once, not at every minute's drawing", async () => {
  const d = await device(false); try { news(); await d.look(); const { at } = d.kept(); for (let n = 0; n < 3; n++) { fns.render(); await tick(420); } assert.deepStrictEqual(d.said, [5]); assert.strictEqual(d.kept().at, at, "nothing new to note"); } finally { d.end(); }
});

test("the icon's number: just signed in, nothing is said before the first sync has something to count; none said while a sign-out is on its way, and none after one that came in the middle of a count", async () => {
  const slow = (d) => { const c = { match: async (k) => { const v = d.store.get(k); await tick(60); return v ? new Response(v) : undefined; }, put: async (k, r) => { d.puts = (d.puts || 0) + 1; const v = await r.text(); await tick(60); d.store.set(k, v); }, delete: async (k) => d.store.delete(k) }; Object.defineProperty(globalThis, "caches", { configurable: true, value: { open: async () => c } }); };
  { const d = await device(false); try { app.set({ syncedOnce: false, syncedAt: 0 }); await d.look(); fns.render(); await tick(450); assert.deepStrictEqual([d.said, d.kept()], [[], null], "no number, and no nought either: the last one stands until something is known"); news(); app.set({ syncedOnce: true, syncedAt: Date.now() }); fns.render(); await tick(450); assert.deepStrictEqual(d.said, [5]); } finally { d.end(); } }
  { const d = await device(false); try { news(); await d.look(); app.set({ signedIn: false }); fns.clearUnread(maps.clients.get("c1")); fns.iconNow(); await tick(450); assert.deepStrictEqual(d.said, [5], "nobody signed in"); } finally { d.end(); } }
  { const d = await device(false); try { news(); await d.look(); app.set({ signingOut: Promise.resolve() }); fns.clearUnread(maps.clients.get("c1")); fns.iconNow(); await tick(450); assert.deepStrictEqual(d.said, [5], "a sign-out on its way"); app.set({ signingOut: null }); fns.pushLeaving(); fns.iconNow(); fns.render(); await tick(450); assert.deepStrictEqual(d.said, [5], "its address being dropped"); fns.pushStay(); await tick(900); assert.deepStrictEqual(d.said, [5, 0], "it did not go through: the number goes on"); } finally { d.end(); } }
  for (const [at, had] of [[20, true], [20], [90], [150]]) { const d = await device(false); try { news(); await fns.notifLook(); if (had) d.store.set("/icon", JSON.stringify({ n: 7, on: [], has: [], up: [], at: Date.now() - 6e6 })); slow(d); fns.iconNow(); await tick(at); const n = d.said.length, puts = d.puts; fns.pushGone(); await tick(5); assert.ok(d.said.length > n && !d.said.at(-1), at + " ms into a count: gone at once, Fiala may be closed the next moment"); await tick(600); assert.strictEqual(d.puts, puts, at + " ms into a count: nothing written down after it"); const l = d.said.slice(n); assert.ok(l.length > 0 && !l.some(Boolean), at + " ms into a count: " + d.said); assert.strictEqual(d.kept(), null, at + " ms into a count: nothing left for the worker"); } finally { d.end(); } }
});

test("the icon's number goes with Allow Notifications: none where alerts are off, nor asked for; there as they are turned on, gone at once as they are turned off, at a sign-out, and where the device took the permission back", async () => {
  const wait = () => tick(450), signs = async (why, go) => { const d = await device(false); try { news(); await d.look(); assert.deepStrictEqual(d.said, [5], why); await go(d); await wait(); assert.strictEqual(d.said.at(-1), 0, why); assert.strictEqual(d.kept(), null, why + ": nothing for the worker to count on"); const n = d.said.length; fns.render(); await wait(); assert.strictEqual(d.said.slice(n).filter(Boolean).length, 0, why + ": and none after"); assert.strictEqual(d.kept(), null, why); } finally { d.end(); } };
  { const d = await device(false, { on: false }); try { news(); await d.look(); d.calls = 0; fns.render(); fns.clearUnread(maps.clients.get("c1")); await wait(); assert.deepStrictEqual([d.said, d.calls, d.kept()], [[], 0, null], "never allowed here"); await fns.notifOnNow(); await wait(); assert.deepStrictEqual(d.said, [0], "just allowed, all read: none to show"); } finally { d.end(); } }
  { const d = await device(false, { on: false }); try { news(); await d.look(); await fns.notifOnNow(); await wait(); assert.deepStrictEqual(d.said, [5], "just allowed"); } finally { d.end(); } }
  await signs("turned off", () => fns.notifOffNow()); await signs("signed out", () => fns.pushGone()); await signs("the sign-in page, whichever way it came up", () => fns.showLogin("")); await signs("the permission taken back", async (d) => { globalThis.Notification.permission = "denied"; fns.render(); });
  await signs("the browser gave the address up by itself", async (d) => { d.sub = null; await fns.notifLook(); }); await signs("another account's address, found at a sign-in", async () => { localStorage.setItem(MARK, JSON.stringify({ ep: EP, who: "another@example.com", saved: true })); await fns.notifLook(); });
});

test("a browser that shows no number, a store that throws or never answers, a number refused: nothing else in Fiala notices, and the next one is said", async () => {
  { const d = await device(false, { api: false }); try { news(); await d.look(); fns.render(); await tick(450); assert.deepStrictEqual([d.said, d.kept()], [[], null]); await fns.notifOffNow(); } finally { d.end(); } }
  { const d = await device(false, { cache: () => { throw new DOMException("denied", "SecurityError"); } }); try { news(); await d.look(); fns.render(); await tick(450); assert.deepStrictEqual(d.said, []); fns.iconGone(); await tick(5); assert.deepStrictEqual([...new Set(d.said)], [0]); } finally { d.end(); } }
  { let stuck = true; const d = await device(false, { cache: async () => (stuck ? new Promise(() => {}) : d.cache) }); try { news(); await d.look(); assert.deepStrictEqual(d.said, []); stuck = false; await tick(4900); fns.render(); await tick(600); assert.deepStrictEqual(d.said, [5], "one that never answered is left after 5 s, and the next count gets its turn"); } finally { d.end(); } }
  { let no = true; const d = await device(false, { badge: () => { if (no) throw new DOMException("no", "NotAllowedError"); } }); try { news(); await d.look(); assert.deepStrictEqual(d.said, [5]); no = false; fns.render(); await tick(450); assert.deepStrictEqual(d.said, [5, 5], "refused: said again with the next drawing"); } finally { d.end(); } }
});

test("the icon's number from a start's first moment: by the device's own record until the browser has said whether it has an address here (the sign-in still being checked, no signal, a worker slow to start), so what is read in those seconds is off it too; none once the browser has said no, at the next start with no signal too, nor by a record that is another's or marked off, nor where no number was kept", async () => {
  const drawn = async () => { fns.render(); await tick(450); }, kept = (d) => d.store.set("/icon", JSON.stringify({ n: 7, on: [], has: [], up: [], at: Date.now() - 6e6 }));
  for (const [why, reg] of [["not asked yet", null], ["no answer yet", () => new Promise(() => {})], ["no worker in 4 s", () => null], ["no word of the address", () => ({ pushManager: { getSubscription: async () => { throw new DOMException("no", "AbortError"); } } })]]) {
    const d = await device(false); try { kept(d); if (reg) { fns.pushHooks.reg = reg; fns.notifLook(); await tick(5); } news(); app.set({ syncedOnce: false, syncedAt: 0 }); await drawn(); assert.deepStrictEqual(d.said, [5], why); fns.clearUnread(maps.clients.get("c1")); await tick(450); assert.deepStrictEqual(d.said, [5, 0], why + ": read"); } finally { d.end(); } }
  { const d = await device(false); try { d.sub = null; kept(d); news(); await drawn(); assert.deepStrictEqual(d.said, [5]); await fns.notifLook(); await tick(20); assert.deepStrictEqual([d.said.at(-1), d.kept()], [0, null], "no address here after all"); await drawn(); assert.deepStrictEqual([d.said.slice(1).some(Boolean), d.kept()], [false, null]); } finally { d.end(); } }
  for (const [why, was] of [["its address lost, as the browser said at an earlier start", null], ["what was kept can't be read", "{\"n\":"]]) { const d = await device(false); try { if (was) d.store.set("/icon", was); news(); await drawn(); assert.deepStrictEqual([d.said, d.store.get("/icon") || null], [[], was], why + ": none by the device's own record alone"); await fns.notifLook(); await tick(450); assert.deepStrictEqual([d.said, d.kept().n], [[5], 5], why + ": said once the browser has the address"); } finally { d.end(); } }
  for (const [why, mark] of [["another's", { ep: EP, who: "another@example.com", saved: true }], ["marked off", { ep: EP, who: "coach@example.com", saved: false, off: true }], ["never allowed here", null]]) { const d = await device(false); try { kept(d); if (mark) localStorage.setItem(MARK, JSON.stringify(mark)); else localStorage.removeItem(MARK); news(); await drawn(); assert.deepStrictEqual([d.said, d.calls, d.kept().n], [[], 0, 7], why); } finally { d.end(); } }
});

test("the icon's number never stands for good: a record that can't be read or is in another shape, a device with no room for one, an address the server refuses, a client whose record the coach took away", async () => {
  for (const odd of ["{\"n\":", "null", "7", "{}", JSON.stringify({ n: 5, up: 3 }), JSON.stringify({ n: 5, on: 1, up: { a: 1 } }), JSON.stringify({ n: 5, up: ["w/t9", null, [], ["w/t9"]] })]) { const d = await device(false); try {
    news(); d.store.set("/icon", odd); await d.look(); assert.deepStrictEqual(d.said, [5], odd); assert.deepStrictEqual([d.kept().n, d.kept().on.length, d.kept().up], [5, 5, []], odd + ": written anew"); } finally { d.end(); } }
  { let full = false; const d = await device(false); const put = d.cache.put; d.cache.put = async (...a) => { if (full) throw new DOMException("no room", "QuotaExceededError"); return put(...a); }; try {
    news(); await d.look(); assert.deepStrictEqual(d.said, [5]); full = true; fns.clearUnread(maps.clients.get("c1")); await tick(450); assert.deepStrictEqual(d.said, [5, 0], "said all the same"); assert.strictEqual(d.kept(), null, "and no old record for the worker to count on"); } finally { d.end(); } }
  { const d = await device(false, { on: false }), sb = app.get().sb; try { news(); sb.rpcs.push_save = async () => { await tick(1000); throw Object.assign(new Error("bad address"), { code: "P0001" }); }; const on = fns.notifOnNow(); await tick(100); fns.render(); await tick(500); assert.deepStrictEqual(d.said, [5]); await on; await tick(450); assert.deepStrictEqual([d.said.at(-1), d.kept(), localStorage.getItem(MARK)], [0, null, null], "allowed, then its address refused by the server for good: no alerts here, no number"); } finally { d.end(); } }
  { const d = await device(true), sb = app.get().sb; let gone = false; const t = W("t1", { rows: [ex("a1", "Squat", { answers: [{ id: "a-9", at: ago(20), text: "Looks good" }] })] }), sent = { clients: [{ id: "c1", data: C("c1", "Jane Smith") }], trainings: [{ id: "t1", data: t, updated_at: "2026-12-30T10:00:00Z" }] }; sb.rpcs.client_my_data = async () => (gone ? { clients: [], trainings: [] } : clone(sent)); try {
    await fns.syncDownNow(); await d.look(); assert.deepStrictEqual(d.said, [1]); gone = true; await fns.syncDownNow(); await tick(450); assert.deepStrictEqual([maps.clients.size, d.said, d.kept().n], [0, [1, 0], 0], "not linked any more: nothing there to open"); } finally { d.end(); } }
});

// ---------- one count against the other: whatever happens while Fiala is closed, the worker ends on the number the page then says ----------
test("the icon's number, 500 made-up days in each view: what the worker has counted up while Fiala was closed is what the page says once it is open again, before its sync and after", async () => {
  let z = 11; const rnd = (n) => { z = (z * 48271) % 2147483647; return z % n; }, of = (l) => l[rnd(l.length)], tally = {}; let ms = Date.now() - 90000; const at = () => new Date(ms += 1).toISOString();
  for (let run = 0; run < 1000; run++) {
    const hers = run % 2 === 1; app.reset(); app.set({ signedIn: true, clientMode: hers, myClientId: hers ? "c1" : null, view: { name: "clients" } });
    for (const id of hers ? ["c1"] : ["c1", "c2"]) maps.clients.set(id, C(id, "Client " + id)); const works = [], line = (t) => fns.inboxItems().some((it) => it.t === t && !it.x);
    for (let i = 0; i < 9; i++) { const t = W("w" + run + "-" + i, { clientId: hers || rnd(2) ? "c1" : "c2", date: day(of([-3, -1, 0, 1, 2, 5])), rows: [ex("a" + i, "Squat"), ex("b" + i, "Row")] }); maps.trainings.set(t.id, t); works.push(t); }
    // what a client (or, in their view, the coach) does, and the alert it brings
    const named = new Set(), open = (t) => !t.completedAt && !t.skippedAt && !named.has(t.id), name = (t) => "Client " + t.clientId, to = (t) => { const d = day(2 + rnd(9)); Object.assign(t, { movedFrom: { date: t.date === d ? day(1) : t.date, time: "", to: d + " " }, date: d, movedAt: at(), movedBy: "client" }); };
    const ACTS = {
      done: () => { const t = of(works.filter(open)); if (!t) return null; t.completedAt = at(); t.completedBy = "client"; t.rows[0].done = true; return [t, "done/" + t.id, () => DONE(t.id, { client: t.clientId, name: name(t) })]; },
      skip: () => { const t = of(works.filter(open)); if (!t) return null; t.skippedAt = at(); return [t, "skip/" + t.id, () => SKIP(t.id, { client: t.clientId, name: name(t) })]; },
      move: () => { const t = of(works.filter(open)); if (!t) return null; to(t); return [t, "move/" + t.id, () => MOVE(t.id, { client: t.clientId, name: name(t), date: t.date, time: "" })]; },
      several: () => { const c = of([...maps.clients.keys()]), l = works.filter((t) => t.clientId === c && open(t) && !line(t)).slice(0, 2 + rnd(3)), k = of(["skip", "move"]); if (l.length < 2) return null; for (const t of l) if (k === "skip") t.skippedAt = at(); else to(t); return [l, "client/" + c, () => several(k, l.length, c)]; },   // (known, left: such an alert names no workout, so one of them done or moved again before Fiala is opened counts once more: `named` keeps the days free of it)
      typed: () => { const t = of(works), r = of(t.rows); Object.assign(r, { clientNote: "Words " + ms, clientNoteBy: hers ? "coach" : "client", clientNoteAt: at() }); return [t, "n/" + t.id + "/" + r.id + "/", () => (hers ? SAY : NOTE)(t.id, r.id, null, { client: t.clientId, name: name(t) })]; },
      post: () => { const t = of(works), r = of(t.rows), id = "p" + ms; if (hers) (r.answers = r.answers || []).push({ id, at: at(), text: "Good" }); else (r.posts = r.posts || []).push({ id, at: at(), by: "client", text: "Is this right?" }); return [t, "n/" + t.id + "/" + r.id + "/" + id, () => (hers ? SAY : NOTE)(t.id, r.id, id, { client: t.clientId, name: name(t) })]; },
    }, act = () => { for (;;) { const k = of(hers ? ["typed", "post"] : Object.keys(ACTS)), a = ACTS[k](); if (a) { tally[k] = (tally[k] || 0) + 1; return a; } } };
    const read = (n) => { for (let i = 0; i < n; i++) { const c = maps.clients.get("c1"), l = hers ? fns.herUnread(c) : fns.inboxItems(); if (!l.length) return; const it = of(l); if (hers) fns.readItem("c1", it.id); else fns.readItem(it.c.id, fns.ibKey(it)); } };
    // Fiala open: some of it older, some of it from the last minutes, whose alerts are still on their way; some of it read; then it is closed
    for (let i = rnd(5); i > 0; i--) act(); read(rnd(4)); const late = Array.from({ length: rnd(4) }, act).map((a) => a[2]); read(rnd(5)); const t0 = Date.now(), rec = { ...clone(fns.iconMine()), at: t0 }; assert.strictEqual(rec.n, hers ? fns.herUnread(maps.clients.get("c1")).length : fns.inboxItems().length);
    const then = JSON.stringify([...maps.trainings.values()]), w = worker({ badge: true, now: t0, icon: rec }), way = late.map((m) => [t0 + 1000 + rnd(9 * MIN), m()]);
    for (let i = rnd(7); i > 0; i--) { const [l, key, m] = act(); if (Array.isArray(l)) for (const t of l) named.add(t.id); way.push([t0 + (rec.has.includes(key) ? 11 * MIN : key[0] === "n" ? 1000 : 61000) + rnd(600 * MIN), m()]); }   // (a note's alert goes out at once, the others a minute later at the soonest)
    for (const [ms1, m] of way.sort((a, b) => a[0] - b[0])) { w.now = ms1; await w.push(m); }
    const say = () => "day " + run + ": " + JSON.stringify({ rec, way: way.map(([ms1, m]) => [Math.round((ms1 - t0) / MIN), m.body, m.open]), up: w.icon.up, page: fns.iconMine().on }), page = () => { const m = fns.iconMine(); return total({ n: m.n, up: fns.iconLate(w.icon, m, w.now + 1000) }); }, n = total(w.icon);
    assert.strictEqual(n, fns.iconMine().n, say()); if (w.badges.length) assert.strictEqual(w.badges.at(-1), n);
    // opened again: with the copy it was closed with, then once a sync has brought the rest, the page says that same number
    const now = [...maps.trainings.values()]; app.set(run % 3 ? { syncedOnce: true, syncedAt: t0 } : { syncedOnce: false, syncedAt: 0 }); for (const t of JSON.parse(then)) maps.trainings.set(t.id, t); assert.strictEqual(page(), n, "its old copy, " + say()); for (const t of now) maps.trainings.set(t.id, t); app.set({ syncedOnce: true, syncedAt: w.now - 45000 }); assert.strictEqual(page(), n, "a sync begun shortly before the last alert, " + say()); app.set({ syncedAt: w.now + 1 }); assert.strictEqual(page(), n, "one begun after it, " + say());
    for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  }
  app.reset(); for (const k of ["done", "skip", "move", "several", "typed", "post"]) assert.ok(tally[k] > 150, k + " " + tally[k]);
});

// ---------- both for real: the page, the worker and Chrome's own delivery of an alert, in headless Chrome (icon-number-probe.mjs) ----------
const run = (who) => new Promise((done) => execFile(process.execPath, [path.join(here, "icon-number-probe.mjs"), who], { encoding: "utf8", timeout: 90000 }, (e, so, se) => {
  try { if (e) throw e; const x = JSON.parse(String(so).trim().split("\n").pop()); if (x.error) throw new Error(x.error); done(x); } catch (x) { done({ err: who + ": " + String((se || "") + (x.message || x)).slice(-600) }); }
}));
const hisReal = await run("coach"), hersReal = await run("client");   // (one Chrome at a time)
for (const [view, r, words] of [["the coach's", hisReal, "Finished Upper Body \u00b7 1 of 1 exercise"], ["a client's", hersReal, "Note on Row: Try a wider grip"]]) {
  const ok = () => assert.strictEqual(r.err, undefined, r.err), once = (l) => l.filter((x, i) => !/^page /.test(x) || l[i - 1] !== x);   // (the same number said again: with a sync in, or taken off at once and, once a count on its way has ended, again)
  test("the icon's number for real (" + view + "): Fiala open, its own page's number; closed, an alert counts one up once it is shown, a test alert none; opened again, the same number, never a lower one on the way", () => {
    ok(); assert.deepStrictEqual([r.open[0], once(r.open[1])], [2, ["page 2"]]); assert.deepStrictEqual(r.closed, [words, "worker 3", fn.TEST.body]); assert.deepStrictEqual([r.again[0], once(r.again[1]), r.again[2]], [3, ["page 3"], []]);
  });
  test("the icon's number for real (" + view + "): started with no signal" + (view === "a client's" ? ", more than an hour after the last time," : "") + " it stands as the worker left it, though the page still lists one less, said before the browser has been asked for the device's address; one read there and Fiala put away in those first seconds, the number goes with it; the signal back, the page's own", () => {
    ok(); assert.strictEqual(r.how, view === "a client's" ? "remembered" : null, "with the sign-in's hour over, on the device's own copy alone"); assert.deepStrictEqual([r.noSignal[0], once(r.noSignal[1]), r.asked], [3, [words, "worker 4", "page 4"], false]); assert.deepStrictEqual(r.readThere, [2, ["page 3"]]); assert.deepStrictEqual([r.signal[0], once(r.signal[1]), r.signal[2]], [3, ["page 3"], []]);
  });
  test("the icon's number for real (" + view + "): one read and Fiala put away in the same moment, the number goes with it; its alert, late, is no news; back on screen it is said again", () => {
    ok(); assert.deepStrictEqual(r.away, ["page 2"]); assert.deepStrictEqual(r.late, [words]); assert.deepStrictEqual(r.back, [2, ["page 2"]]);
  });
  test("the icon's number for real (" + view + "): Allow Notifications pressed off, none and none counted up; on again, there; another window with Fiala, this one says nothing and takes nothing away", () => {
    ok(); assert.deepStrictEqual([once(r.off[0]), r.off[1]], [["page 0", words], null]); assert.deepStrictEqual(r.on, ["page 2"]); assert.deepStrictEqual(r.lost, [[], true]);
  });
  test("the icon's number for real (" + view + "): signed out, none, and an alert that still comes begins none; a sign-in that ended while Fiala was closed, none from the next start on", () => { ok(); assert.deepStrictEqual([once(r.over[0]), r.over[1]], [["page 0"], null]); assert.deepStrictEqual([once(r.signedOut[0]), r.signedOut[1]], [["page 0"], null]); assert.deepStrictEqual(r.after, [words]); });
}
