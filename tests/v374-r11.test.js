// v374, check round 11 (K-1 to K-4): an Agree stops standing only when the server made her a child again after he gave her the app (again) and
// her own app logged after it: his own Complete set on an exercise of hers writes its time too, and voided Agrees a Change Parent had left
// standing (K-1; the server's side, which reads her own sign-in, not a row's time: pg/child.mjs); the Coaching pages, the conversation sheet and
// the message banner refuse or leave a record shut (K-2); a restore judges a child with her sign-in as here (K-3); a record shut during the
// preview's slide closes it once the slide lands (K-4, v374-r11-probe.mjs). All fail on the code before round 11. Made-up people only.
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
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("k1p", { id: "k1p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" }); maps.clients.set("k1q", { id: "k1q", name: "Dan Lee", first: "Dan", last: "Lee", email: "dan@example.com", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };
const MADE = (at, again) => ({ kind: "child", answer: "made", at, by: "coach", ...(again ? { again: true } : {}) });
const ANS = (answer, at) => ({ kind: "child", answer, at, got: at, by: "parent", name: "Jane Smith", via: "app" });
const LATE_NO = () => ({ kind: "child", answer: "decline", at: (Y - 2) + "-12-30T03:00:00.000Z", got: Y + "-01-02T17:00:00.000Z", by: "parent", name: "Jane Smith", via: "app", late: true });

test("v374 round 11 (K-1): Jane agreed, he trained her on an exercise she logged in her app before (his set writes its time), then Change Parent to Dan, no answer, 13 now: Jane's Agree still stands", () => {
  try {
    coach();
    maps.clients.set("k1k", { id: "k1k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: (Y - 2) + "-03-01T10:00:00.000Z", parent: { id: "k1q" }, choices: { log: [MADE((Y - 2) + "-03-01T10:00:00.000Z"), ANS("agree", (Y - 2) + "-03-05T10:00:00.000Z"), MADE((Y - 1) + "-05-01T10:00:00.000Z")] } });
    maps.trainings.set("k1t", { id: "k1t", clientId: "k1k", title: "Her own", date: (Y - 3) + "-06-01", createdAt: (Y - 3) + "-06-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 2, weights: [30, 35], repsDone: [8, 8], logSeq: 1, loggedAt: (Y - 2) + "-09-10T18:00:00.000Z" }] });   // hers at 10, his second set on it after Jane's Agree
    const c = maps.clients.get("k1k");
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, true], "open: Jane's Agree covered what she logged");
  } finally { quiet(); app.reset(); }
});

test("v374 round 11 (K-2): her Coaching pages refuse a shut record and leave it when it shuts while open (the banner: v374-r11-probe.mjs)", () => {
  try {
    coach();
    maps.clients.set("k2k", { id: "k2k", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", email: "ava@example.com", birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", parent: { id: "k1p" }, choices: { log: [MADE((Y - 3) + "-06-01T18:00:00.000Z")] } });   // open at 13, given the app
    maps.trainings.set("k2w", { id: "k2w", clientId: "k2k", title: "Upper", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 0, weights: [], repsDone: [] }] });
    app.set({ view: { name: "client", id: "k2k" } });
    assert.notStrictEqual(fns.showSub("cnotes", false), false, "(the setup: her Notes open)");
    maps.clients.get("k2k").choices.log.push(LATE_NO()); fns.render();
    assert.strictEqual(fns.settingsPage().open, false, "left when her record shut");
    assert.strictEqual(fns.showSub("cnotes", false), false, "refused while shut");
  } finally { quiet(); try { fns.bnHide(); } catch (_) {} fns.leaveSettings(); app.reset(); }
});

test("v374 round 11 (K-3): a shut teen with her own sign-in, only the year kept, in the year she turns 13: a restore of a backup from before he gave her the app keeps her email", () => {
  try {
    coach();
    const P = "3b4e28ba-2fa1-41d2-883f-0016d3cca4c2", K = "1b4e28ba-2fa1-41d2-883f-0016d3cca4c1";
    const jane = { id: P, name: "Jane Smith", first: "Jane", last: "Smith", unit: "lb", email: "jane@example.com" };
    const mia = { id: K, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", email: "mia@example.com", minorUntil: Y + 5, parent: { id: P }, choices: { log: [MADE((Y - 2) + "-06-01T18:00:00.000Z"), { ...LATE_NO(), at: Y + "-01-03T03:00:00.000Z", got: Y + "-03-01T17:00:00.000Z" }] } };   // 13 this year by the year kept: no child (her own email), shut by Jane's late Don't Allow
    maps.clients.set(P, JSON.parse(JSON.stringify(jane))); maps.seenAt.set("clients/" + P, "S1");
    maps.clients.set(K, JSON.parse(JSON.stringify(mia))); maps.seenAt.set("clients/" + K, "S2");
    assert.deepStrictEqual([fns.childOf(maps.clients.get(K)), fns.canPlan(maps.clients.get(K))], [false, false], "(the setup: shut, no child)");
    const old = { id: K, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", minorUntil: Y + 5, parent: { id: P } };   // before he gave her the app
    fns.applyRestore(fns.planRestore({ app: "fiala-trainings", format: 1, clients: { [P]: jane, [K]: old }, trainings: {} }));
    assert.strictEqual(maps.clients.get(K).email, "mia@example.com", "her email as here");
  } finally { quiet(); app.reset(); }
});

test("v374 round 11 (K-4, K-2) in the real page (v374-r11-probe.mjs): a record shut during the preview's slide closes it once the slide lands; her note's banner goes", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r11-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.deepStrictEqual(P.errs, [], "no page errors");
  assert.deepStrictEqual([P.open, P.go, !!P.sliding, P.duringRender.canPlan], [true, true, true, false], "(the setup: the slide under way as the record shut)");
  assert.deepStrictEqual([P.afterSlide.preview, P.afterSlide.sheetUp, P.later.preview], [null, false, null], "closed once the slide landed");
  assert.deepStrictEqual([!!P.banner.before, P.banner.shown, P.banner.after, P.banner.shownAfter], [true, true, null, false], "K-2: her note's banner goes when her record shuts");
});
