// v374, check round 9 (I-1 to I-4): an Agree from before a client was made a child again (a teen given the app at a wrong 13, found to be under
// 13 after all: coach_make_child marks that stamp again, and drops the agreement so a parent agrees anew; pg/child.mjs) opens nothing of what
// her own app logged since, while a Don't Allow from before still refuses (I-1); a restore keeps as a child's only a child or a record still
// shut with no sign-in of its own, so a teen shut by a late Don't Allow after he gave her the app keeps her email, phone, notes and her finishes'
// time zones (I-2); New Client's Return goes to the next field shown, and for a child Last name is the last (I-3, v374-r9-probe.mjs); History,
// Workouts, Bests and a lift's page never open on a record whose records can't be used, and leave it when it shuts while open (I-4). All fail on
// the code before round 9. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("r9p", { id: "r9p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", phone: "+13105550100", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };
const MADE = (at, again) => ({ kind: "child", answer: "made", at, by: "coach", ...(again ? { again: true } : {}) });
const ANS = (answer, at) => ({ kind: "child", answer, at, got: at, by: "parent", name: "Jane Smith", via: "app" });
const own = (id, cid, date, extra) => ({ id, clientId: cid, title: "Her own", date, createdAt: date + "T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 1, weights: [30], repsDone: [8], logSeq: 1 }], ...(extra || {}) });

test("v374 round 9 (I-1): made a child again after a wrong 13: Jane's Agree from before opens nothing her own app logged since; an Agree after it opens; a Don't Allow from before still refuses", () => {
  try {
    coach();
    const base = { name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: (Y - 1) + "-11-01T10:00:00.000Z", parent: { id: "r9p" } };   // 13 since Jan 1, by the date put right last November
    maps.clients.set("r9a", { id: "r9a", ...base, choices: { log: [MADE((Y - 4) + "-05-01T10:00:00.000Z"), ANS("agree", (Y - 4) + "-05-02T10:00:00.000Z"), MADE((Y - 1) + "-11-01T10:00:00.000Z", true)] } });
    maps.trainings.set("r9t", own("r9t", "r9a", (Y - 1) + "-06-01"));   // logged at 12, in the app he gave her at a wrong 13
    const c = maps.clients.get("r9a");
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), fns.childWords(c).state], [false, false, "closed"], "the old Agree never covered it: shut");
    c.choices.log.push(ANS("agree", (Y - 1) + "-11-20T10:00:00.000Z"));
    assert.strictEqual(fns.canPlan(c), true, "an Agree after she was made a child again: open");
    maps.clients.set("r9d", { id: "r9d", ...base, choices: { log: [MADE((Y - 4) + "-05-01T10:00:00.000Z"), ANS("decline", (Y - 4) + "-05-02T10:00:00.000Z"), MADE((Y - 1) + "-11-01T10:00:00.000Z", true)] } });
    const d = maps.clients.get("r9d");
    assert.deepStrictEqual([fns.canPlan(d), fns.childWords(d).state, fns.childWords(d).title], [false, "declined", "Jane didn’t agree"], "a Don't Allow from before still refuses");
  } finally { quiet(); app.reset(); }
});

test("v374 round 9 (I-2): a teen shut by a late Don't Allow after he gave her the app: a restore keeps her email, phone, her note and her finish's time zone", () => {
  try {
    coach();
    const P = "3b4e28ba-2fa1-41d2-883f-0016d3cca4c2", K = "1b4e28ba-2fa1-41d2-883f-0016d3cca4c1", W = "5b4e28ba-2fa1-41d2-883f-0016d3cca4c3";
    const jane = { id: P, name: "Jane Smith", first: "Jane", last: "Smith", unit: "lb", email: "jane@example.com", phone: "+13105550100" };
    const mia = { id: K, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", email: "mia@example.com", phone: "+13105550111", birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", parent: { id: P }, choices: { log: [MADE((Y - 3) + "-06-01T18:00:00.000Z")] } };   // made a child at 11, no answer, 13 since last New Year: open, given the app
    const zone = { zone: "America/Los_Angeles", at: (Y - 1) + "-06-10T19:00:00.000Z" };
    const w = { id: W, clientId: K, title: "Her own", date: (Y - 1) + "-06-10", createdAt: (Y - 1) + "-06-09T10:00:00.000Z", completedAt: (Y - 1) + "-06-10T19:00:00.000Z", completedBy: "client", skippedAt: null, completedZone: zone, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 3, weights: [30, 30, 30], repsDone: [8, 8, 8], done: true, logSeq: 3, clientNote: "Felt good", clientNoteBy: "client" }] };
    maps.clients.set(P, JSON.parse(JSON.stringify(jane))); maps.seenAt.set("clients/" + P, "S1");
    maps.clients.set(K, JSON.parse(JSON.stringify(mia))); maps.seenAt.set("clients/" + K, "S2");
    maps.trainings.set(W, JSON.parse(JSON.stringify(w))); maps.seenAt.set("trainings/" + W, "S3");
    const file = { app: "fiala-trainings", format: 1, clients: { [P]: jane, [K]: mia }, trainings: { [W]: w } };   // his backup from before
    maps.clients.get(K).choices.log.push({ kind: "child", answer: "decline", at: (Y - 2) + "-12-30T03:00:00.000Z", got: (Y - 1) + "-08-01T17:00:00.000Z", by: "parent", name: "Jane Smith", via: "app", late: true, id: "q1" });   // given at 12, landed after he gave her the app
    assert.strictEqual(fns.canPlan(maps.clients.get(K)), false, "(the setup: shut by Jane's Don't Allow)");
    fns.applyRestore(fns.planRestore(JSON.parse(JSON.stringify(file))));
    const m = maps.clients.get(K), t = maps.trainings.get(W);
    assert.deepStrictEqual([m.email, m.phone, t.rows[0].clientNote || null, JSON.stringify(t.completedZone || null)], ["mia@example.com", "+13105550111", "Felt good", JSON.stringify(zone)], "her own sign-in, her note and her finish's time zone kept");
  } finally { quiet(); app.reset(); }
});

test("v374 round 9 (I-4): History, Workouts, Bests and a lift's page never open on a record his app keeps shut, and leave it when it shuts while open", () => {
  try {
    coach();
    maps.clients.set("r9b", { id: "r9b", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", parent: { id: "r9p" }, choices: { log: [MADE((Y - 3) + "-06-01T18:00:00.000Z")] } });   // made a child at 11, no answer, nothing of hers logged: open at 13
    maps.trainings.set("r9w", { id: "r9w", clientId: "r9b", title: "Upper", date: (Y - 1) + "-03-03", createdAt: (Y - 1) + "-03-03T10:00:00.000Z", completedAt: (Y - 1) + "-03-03T18:00:00.000Z", completedBy: "coach", skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 3, weights: [40, 40, 40], repsDone: [8, 8, 8], done: true }] });
    app.set({ view: { name: "client", id: "r9b" } });
    assert.notStrictEqual(fns.showBests(), false, "(the setup: open, Bests opens)");
    maps.clients.get("r9b").choices.log.push({ kind: "child", answer: "decline", at: (Y - 2) + "-12-30T03:00:00.000Z", got: Y + "-01-02T17:00:00.000Z", by: "parent", name: "Jane Smith", via: "app", late: true });   // Jane's Don't Allow, given at 12, lands
    fns.render();
    assert.strictEqual(fns.settingsPage().open, false, "the open Bests page leaves her records");
    app.set({ view: { name: "client", id: "r9b" } });
    assert.deepStrictEqual([fns.showHistory(), fns.showWorkouts("month"), fns.showBests(), fns.showLift("squat")], [false, false, false, false], "none opens on a shut record");
  } finally { quiet(); fns.leaveSettings(); app.reset(); }
});

test("v374 round 9 (I-3): New Client for a child: Return on Last name puts the keyboard away, its key says done; for an adult it goes to Email (v374-r9-probe.mjs)", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r9-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.deepStrictEqual(P.errs, [], "no page errors");
  assert.deepStrictEqual([P.adult.emailRow, P.adult.lastReturn.focus, P.adult.lastReturn.hint], [true, "ncEmail", "next"], "an adult: next, to Email");
  assert.deepStrictEqual([P.child.emailRow, P.child.phoneRow, P.child.parentRow, P.child.lastReturn.prevented, P.child.lastReturn.hint], [false, false, true, true, "done"], "a child: done");
  assert.ok(P.child.lastReturn.focus !== "ncLast" && P.child.lastReturn.focus !== "ncEmail", "the keyboard put away: " + P.child.lastReturn.focus);
});
