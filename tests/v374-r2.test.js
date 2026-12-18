// v374, check round 2 (B-1 to B-12): what round 1's fixes and the child pages still let through. B-1: a record only read as under 13 keeps its
// files until he chooses; B-4: nothing of a waiting child's counts on the Clients list or in Package Reminders; B-7: no automatic finish over a
// waiting child's workouts, and no time zone on any child's finish; B-8: a restore brings back none of a child's notes, finishes' time zones or gym
// workout; B-3, B-11: a record of 13 still shut keeps the child card; B-12: a child's parent changed needs no proof of age (client-child.sql).
// The rest in the real page: v374-r2-probe.mjs. All fail on the code before round 2's fixes. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { laToday } from "../app/util.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear(), pad = (n) => String(n).padStart(2, "0"), now = new Date();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const purges = () => ({ photos: (JSON.parse(localStorage.getItem("fiala.photos.pending") || "null") || {}).purge || [], videos: (JSON.parse(localStorage.getItem("fiala.videos.v1") || "null") || {}).purge || [] });
// A birthday counted from the earlier of this computer's day and Los Angeles's, as the app counts an age (DAYS in main.js: the stricter day):
// from the computer's own day, "13 today" east of Los Angeles was 12 there until midnight in Los Angeles (failed in Kiritimati, on v382 too).
const early = [fns.today(), laToday()].sort()[0].split("-").map(Number);
const bday = (yrs, dd = 0) => { const d = new Date(early[0] - yrs, early[1] - 1, early[2] + dd, 12); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const iso = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const dayAgo = (h) => { const d = new Date(Date.now() - h * 3600e3); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
const JANE = { id: "r2p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" };
const logged = (id, cid, extra) => ({ id, clientId: cid, title: "Her own", date: "2026-11-20", createdAt: "2026-11-19T10:00:00.000Z", completedAt: "2026-11-20T18:00:00.000Z", completedBy: "client", skippedAt: null, inPerson: true, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [50, 50, 50], repsDone: [8, 8, 8], setsDone: 3, done: true, logSeq: 3, loggedAt: "2026-11-20T17:50:00.000Z" }], ...(extra || {}) });

test("v374 round 2 (B-1): a record only read as under 13 (a date stored before v373, her own sign-in, no parent chosen) keeps her photo and video files; a child the server made has them emptied", () => {
  try {
    coach(); maps.clients.set(JANE.id, { ...JANE });
    maps.clients.set("r2b1a", { id: "r2b1a", name: "Dana Example", first: "Dana", last: "Example", email: "dana@example.com", phone: "+1 555 0111", unit: "lb", birthday: (Y - 10) + "-04-02", photo: "v3", choices: { health: { state: "legacy", at: "2026-11-25T10:00:00Z" } } });
    maps.clients.set("r2b1k", { id: "r2b1k", name: "Mia Smith", first: "Mia", unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: JANE.id } });
    fns.kidsPass(); const p = purges();
    assert.deepStrictEqual([fns.childOf(maps.clients.get("r2b1a")), p.photos.includes("r2b1a"), p.videos.includes("r2b1a"), p.videos.includes("coach/r2b1a")], [true, false, false, false], "read as under 13, never made a child: nothing emptied before he chooses");
    assert.deepStrictEqual([p.photos.includes("r2b1k"), p.videos.includes("r2b1k")], [true, true], "a child the server made (a parent linked, no sign-in of her own): emptied once");
  } finally { quiet(); app.reset(); }
});

test("v374 round 2 (B-4): the Clients list's count and Package Reminders count nothing a waiting child logged herself; once a parent agrees, they do", () => {
  try {
    coach(); maps.clients.set(JANE.id, { ...JANE });
    const plan = { id: "pk1", kind: "sessions", name: "10 sessions", size: 10, startedOn: "2026-11-01" };
    maps.clients.set("r2b4", { id: "r2b4", name: "Mia Smith", first: "Mia", unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: JANE.id }, choices: { log: [] }, plan });
    maps.trainings.set("r2b4t", logged("r2b4t", "r2b4"));
    const c = maps.clients.get("r2b4");
    assert.deepStrictEqual([fns.canPlan(c), fns.packWords(c), fns.remindNow(c, { sessions: 9, days: 3 })], [false, "0 of 10", null], "waiting: her own finish counts nowhere");
    c.choices = { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "coach" } };
    const r = fns.remindNow(c, { sessions: 9, days: 3 });
    assert.deepStrictEqual([fns.canPlan(c), fns.packWords(c), !!r], [true, "1 of 10", true], "agreed: it counts (the contrast)");
  } finally { quiet(); app.reset(); }
});

test("v374 round 2 (B-7): no automatic finish over a waiting child's workout; a child's finish (his, or the app's once a parent agreed) carries no time zone; an adult's does", () => {
  try {
    coach(); maps.clients.set(JANE.id, { ...JANE });
    maps.clients.set("r2b7", { id: "r2b7", name: "Lia Smith", first: "Lia", unit: "lb", birthday: (Y - 10) + "-03-04", dobAt: iso(20), parent: { id: JANE.id }, choices: { log: [] } });
    const open = (id, cid) => ({ id, clientId: cid, title: "Upper", date: dayAgo(40), createdAt: iso(100), completedAt: null, skippedAt: null, inPerson: true, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [50, 50, 50], repsDone: [8, 8, 8], setsDone: 3, done: true, logSeq: 3, loggedAt: iso(40) }] });
    maps.trainings.set("r2b7t", open("r2b7t", "r2b7"));
    fns.autoFinishPass();
    assert.deepStrictEqual([maps.trainings.get("r2b7t").completedAt, maps.trainings.get("r2b7t").completedBy || null], [null, null], "waiting for a parent: not finished by the app");
    maps.clients.get("r2b7").choices = { child: { state: "agreed", at: iso(10), by: "parent", name: "Jane Smith", via: "coach" } };
    fns.autoFinishPass(); { const t = maps.trainings.get("r2b7t"); assert.deepStrictEqual([t.completedBy, "completedZone" in t], ["auto", false], "agreed: finished by the app, with no time zone"); }
    maps.trainings.set("r2b7h", { ...open("r2b7h", "r2b7"), date: fns.today(), rows: [{ id: "r1", label: "1", name: "Squat", sets: 3 }] });
    app.set({ view: { name: "training", id: "r2b7h" } }); fns.setFinished(true);
    assert.deepStrictEqual([!!maps.trainings.get("r2b7h").completedAt, "completedZone" in maps.trainings.get("r2b7h")], [true, false], "his own finish of a child's workout: no time zone either");
    maps.clients.set("r2b7a", { id: "r2b7a", name: "Sam Rivera", first: "Sam", unit: "lb", email: "sam@example.com" });
    maps.trainings.set("r2b7x", { ...open("r2b7x", "r2b7a"), date: fns.today(), rows: [{ id: "r1", label: "1", name: "Squat", sets: 3 }] });
    app.set({ view: { name: "training", id: "r2b7x" } }); fns.setFinished(true);
    assert.ok(maps.trainings.get("r2b7x").completedZone && maps.trainings.get("r2b7x").completedZone.zone, "an adult's finish keeps its time zone (the contrast)");
  } finally { quiet(); app.reset(); }
});

test("v374 round 2 (B-8): a backup from before a client was made a child brings back none of his notes about her, no time zone on her finishes, and no gym workout", () => {
  try {
    const AT = "2026-12-11T10:00:00.000Z", L = "1b4e28ba-2fa1-41d2-883f-0016d3cca4b1", P = "3b4e28ba-2fa1-41d2-883f-0016d3cca4b2", T1 = "5b4e28ba-2fa1-41d2-883f-0016d3cca4b3", G = fns.gymIdOf(L);
    coach();
    const jane = { id: P, name: "Jane Smith", first: "Jane", last: "Smith", unit: "lb", email: "jane@example.com", kids: [{ id: L, first: "Lia" }] };
    const liaNow = { id: L, name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", birthday: (Y - 10) + "-03-04", dobAt: AT, parent: { id: P }, notes: { log: [], kept: [], keptGone: [] }, choices: { log: [] } };
    const wNow = { id: T1, clientId: L, title: "Upper", date: "2026-12-01", createdAt: "2026-11-30T10:00:00.000Z", completedAt: "2026-12-01T18:00:00.000Z", completedBy: "client", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", weights: [50, 50], repsDone: [8, 8], setsDone: 2, done: false, logSeq: 4, loggedAt: "2026-12-01T17:50:00.000Z" }] };
    for (const [m, r] of [[maps.clients, jane], [maps.clients, liaNow], [maps.trainings, wNow]]) { m.set(r.id, JSON.parse(JSON.stringify(r))); maps.seenAt.set((m === maps.clients ? "clients/" : "trainings/") + r.id, "S1"); }
    const file = { app: "fiala-trainings", format: 1,
      clients: { [P]: { ...jane, kids: undefined }, [L]: { id: L, name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", email: "lia@example.com", phone: "+1 555 0177", notes: { log: [{ id: "n1", at: "2026-11-20T10:00:00.000Z", text: "Knee hurt today" }] }, birthday: (Y - 10) + "-03-04", dobAt: AT } },
      trainings: { [T1]: { ...wNow, title: "Upper body", completedZone: { zone: "Europe/Paris", at: "2026-12-01T18:00:00.000Z" } }, [G]: { id: G, clientId: L, kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-11-20T10:00:00.000Z", rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0 }] } } };
    fns.applyRestore(fns.planRestore(JSON.parse(JSON.stringify(file))));
    const l = maps.clients.get(L), w = maps.trainings.get(T1);
    assert.deepStrictEqual([l.email || null, l.phone || null, (l.notes && l.notes.log) || null, w.title, w.completedZone || null, maps.trainings.has(G)], [null, null, [], "Upper body", null, false], "a child stays a child: her notes as here, no time zone, no gym workout");
  } finally { quiet(); app.reset(); }
});

test("v374 round 2 (B-3, B-11): at 13, a record still shut keeps the child card's words: after a Don't Allow, and with no parent's answer while it holds what she logged under 13", () => {
  try {
    coach(); maps.clients.set(JANE.id, { ...JANE });
    maps.clients.set("r2b3", { id: "r2b3", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: bday(13), dobAt: "2026-06-11T10:00:00.000Z", parent: { id: JANE.id }, choices: { child: { state: "declined", at: "2026-06-11T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" } } });
    { const c = maps.clients.get("r2b3"); assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), fns.childWords(c).state], [false, false, "declined"], "a Don't Allow at 12, 13 now: shut, the declined words"); }
    maps.clients.set("r2b11", { id: "r2b11", name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", birthday: bday(13, 1), dobAt: "2026-11-30T10:00:00.000Z", parent: { id: JANE.id }, choices: { log: [{ kind: "child", answer: "made", at: "2026-11-25T10:00:00.000Z", by: "coach" }] } });
    maps.trainings.set("r2b11t", logged("r2b11t", "r2b11"));
    const c = maps.clients.get("r2b11"); fns.kidsPass();
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), (maps.clients.get(JANE.id).kids || []).map((k) => k.id + (k.logged ? "+" : ""))], [true, false, ["r2b11+"]], "the day before 13: a child, waiting, the parent asked about what she logged");
    c.birthday = bday(13); fns.kidsPass();
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), fns.childWords(c).state, fns.childWords(c).btn], [false, false, "closed", "Delete Client"], "13 with no answer: what she logged under 13 stays unused; Delete Client");
    maps.trainings.delete("r2b11t");
    assert.strictEqual(fns.canPlan(c), true, "nothing she logged under 13: her record opens at 13 (his own planning only; the contrast)");
  } finally { quiet(); app.reset(); }
});

test("v374 round 2 (B-12): client-child.sql: a child's parent changed needs no proof of age (a child with no date in the year she turns 13); a client being made one still does", () => {
  const sql = fs.readFileSync(new URL("../supabase/client-child.sql", import.meta.url), "utf8");
  assert.ok(sql.includes("if not (coalesce(ft_under13(v_new), false) or (p_birthday is null and coalesce(ft_child(v_data), false))) then raise exception 'not under 13'; end if;"), "the rule's check");
});

const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r2-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v374 round 2 in the real page (v374-r2-probe.mjs): no Add note on a child's workout (B-2), no red dot in the bar's copy (B-5), the child card at 13 (B-3, B-11), a package's days open (B-6), the parent row asks first (B-10), the conversion question first and its words (B-1, B-9)", () => {
  assert.ok(!P.error, P.error);
  assert.deepStrictEqual(P.b2, { view: "training", addNote: false, sheet: false, adult: true }, "B-2: " + JSON.stringify(P.b2));
  assert.deepStrictEqual(P.b5, { page: false, copy: false }, "B-5");
  assert.deepStrictEqual(P.b3, { canPlan: false, card: true, title: "Jane didn’t agree", btn: "Delete Client", gym: false, coaching: false, dot: false, sub: "13 years old · Jane Smith’s child", teen: false, email: false, change: false, childList: true, val: "Jane didn’t agree", del: true, consent: false }, "B-3: " + JSON.stringify(P.b3));
  assert.deepStrictEqual({ ...P.b11, text: null }, { canPlan: false, card: true, title: "Mia is 13 now", text: null, btn: "Delete Client", shown: 0, gym: false, coaching: false, dot: false, sub: "13 years old · Jane Smith’s child", val: "No answer", del: true, agree: false }, "B-11: " + JSON.stringify(P.b11));
  assert.ok(/No parent or guardian answered while Mia was under 13/.test(P.b11.text), P.b11.text);
  assert.deepStrictEqual(P.b6, { days: true, alert: null, chips: 0 }, "B-6: " + JSON.stringify(P.b6));
  assert.deepStrictEqual(P.b10, { ask: "Change Leo’s parent or guardian?", pick: false, calls: 0, parent: "Chris Lee", state: "agreed" }, "B-10: " + JSON.stringify(P.b10));
  assert.deepStrictEqual({ ...P.b1, text: null }, { card: true, btn: "Choose Parent or Guardian", ask: "Ava is under 13", text: null, pick: false }, "B-1: " + JSON.stringify(P.b1));
  assert.ok(/and so are Ava’s notes, videos, photo, health details and goals, and your private notes about Ava\./.test(P.b1.text), "B-9: " + P.b1.text);
  assert.deepStrictEqual(P.errs, [], "no errors");
});
