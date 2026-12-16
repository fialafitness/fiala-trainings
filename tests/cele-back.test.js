// v381 (the owner's ask of 15 Dec 2026: "after I click message "client" .. the app lands in the clients finished workout ... it need to end up in
// the workout tab .. the workout overview"): the Congratulations screen's Message leaves for Messages with the app already on the client's Workouts
// tab, kept for a reopen (an iPhone often reopens a home-screen app on the page it kept, which was the finished workout), and Back to workouts lands
// on that tab too. Measured on the real page in headless Chrome (cele-back-probe.mjs, a process of its own). All fail on v380; the double press
// (check round 1) fails on the build before it too.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "cele-back-probe.mjs"), ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("Message: the link opens as before, and the app is on the client's Workouts tab, kept for a reopen (it stayed on the finished workout)", () => {
  const r = run("msg", "workouts");
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual(r.before, { cele: true, msg: true, href: "sms:+15550100", view: "training" }, "Congratulations up over the finished workout, Message ready");
  assert.deepStrictEqual(r.after.opened, ["sms:+15550100"], "its link went on to open (nothing of the app's held it back)");
  assert.deepStrictEqual([r.after.cele, r.after.view, r.after.id, r.after.tab, r.after.todayShown], [false, "client", "c1", "workouts", true], "the client's page, its Workouts tab, under Messages");
  assert.deepStrictEqual([r.after.kept, r.after.keptId, r.after.keptTab], ["client", "c1", "workouts"], "what a reopen opens on: her Workouts tab, not the finished workout");
});

test("Message from a workout opened on the Coaching tab, and Back to workouts from there: both land on the Workouts tab, as their words say", () => {
  for (const how of ["msg", "back"]) {
    const r = run(how, "notes");
    assert.strictEqual(r.error, undefined, r.error);
    assert.deepStrictEqual([r.after.cele, r.after.view, r.after.tab, r.after.keptTab], [false, "client", "workouts", "workouts"], how + ": on the Workouts tab (Back to workouts went to Coaching)");
  }
});

test("a double tap or double click on Message or Back to workouts: the second press is eaten, never opening what the client's page has under it (check round 1)", () => {
  for (const [how, mode] of [["msg", "dbl-touch"], ["msg", "dbl-mouse"], ["back", "dbl-touch"], ["back", "dbl-mouse"]]) {
    const r = run(how, "workouts", mode), at = how + " " + mode + ": ";
    assert.strictEqual(r.error, undefined, r.error);
    assert.deepStrictEqual([r.after.cele, r.after.view, r.after.id, r.after.tab, r.after.sheets, r.after.workouts], [false, "client", "c1", "workouts", [], 10], at + "still on her Workouts tab, nothing opened (the second press opened her next workout, or on a Mac a workout's preview)");
    assert.deepStrictEqual([r.after.kept, r.after.keptId], ["client", "c1"], at + "her page kept for a reopen, not the workout the second press opened");
    assert.deepStrictEqual(r.after.opened, how === "msg" ? ["sms:+15550100"] : [], at + "Messages asked once");
    assert.ok((r.later.view === "training" && r.later.id === "u1") || r.later.sheets.includes("pvSheet"), at + "a tap there a moment later opens what lies there (so the eaten press would have): " + JSON.stringify(r.later));
  }
});

test("a double tap or double click on Finish workout (every exercise done): the second press is eaten, never taking the Congratulations screen's Message or Back to workouts (check round 2, older than v381)", () => {
  for (const mode of ["dbl-touch", "dbl-mouse"]) {
    const r = run("finish", "workouts", mode), at = mode + ": ";
    assert.strictEqual(r.error, undefined, r.error);
    assert.strictEqual(r.aligned, true, at + "the press lands on Finish workout where " + (mode === "dbl-touch" ? "Message" : "Back to workouts") + " then comes up");
    assert.deepStrictEqual(r.after, { cele: true, view: "training", done: true, opened: [] }, at + "finished, the screen still up and Messages not opened (the second press " + (mode === "dbl-touch" ? "opened Messages unasked" : "took the screen away before it was seen") + ")");
    assert.ok(!r.later.cele && r.later.view === "client" && r.later.opened.length === (mode === "dbl-touch" ? 1 : 0), at + "a press there a moment later is the button's own (so the eaten press would have taken it): " + JSON.stringify(r.later));
  }
});
