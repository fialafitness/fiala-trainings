// v398's check round 1 (24 Dec 2026, two reviewers: the server, the function and the worker; the app and its page). The function's and the
// SQL's fixes are tested in push-v398.test.js and on PGlite (checks-v316/tools/pg/push.mjs); the app's here, on the real page in headless
// Chrome (push-v398-r1-probe.mjs, made-up people, the app's own stand-ins for the browser's push parts and the server).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const probe = path.join(path.dirname(fileURLToPath(import.meta.url)), "push-v398-r1-probe.mjs");
const r = JSON.parse(execFileSync(process.execPath, [probe], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const DROP = (n) => 'rpc push_drop {"p_endpoint":"https://web.push.apple.com/made-up-' + n + '"}', UNSUB = (n) => "unsubscribe https://web.push.apple.com/made-up-" + n;

test("check round 1, B1: a client's message banner over his Notifications page, Show Conversation, then Back goes one step at a time (her Notes, her page, Notifications, Settings)", () => {
  assert.strictEqual(r.banner.at, "notif [Notifications]");
  assert.deepStrictEqual(r.banner.backs, ["cnotes [Notes]", "client [Jane Smith]", "notif [Notifications]", "settings [Settings]"], JSON.stringify(r.banner));
});

test("check round 1, A6 and B2: Sign out drops this device on the server while the sign-in holds, then gives the address up here, however slow the server", () => {
  assert.deepStrictEqual({ checked: r.allowA.checked, saved: r.allowA.saved }, { checked: "true", saved: true });
  assert.deepStrictEqual(r.signOutA.log, [DROP(1), UNSUB(1)], "the drop first (it needs the sign-in), then the address given up");
  assert.deepStrictEqual({ login: r.signOutA.login, held: r.signOutA.held, mark: r.signOutA.mark }, { login: true, held: null, mark: null });
  assert.deepStrictEqual(r.signOutB.log, [DROP(2), UNSUB(2)], "the server silent: the address is given up here all the same");
  assert.deepStrictEqual({ login: r.signOutB.login, held: r.signOutB.held, mark: r.signOutB.mark }, { login: true, held: null, mark: null });
  assert.ok(r.slowMs < 4000, "the sign-out waits 2.5 s at most for the drop (" + r.slowMs + " ms)");
});

test("check round 1, A6 (a) and B3: \"Couldn't sign out\" (still signed in) keeps this device's alerts: never given up, said again on the server", () => {
  assert.deepStrictEqual({ signedIn: r.signOutC.signedIn, held: r.signOutC.held }, { signedIn: true, held: "https://web.push.apple.com/made-up-3" });
  assert.ok(!r.signOutC.log.some((l) => l.startsWith("unsubscribe")), JSON.stringify(r.signOutC.log));
  assert.ok(r.signOutC.log.some((l) => l.startsWith("rpc push_save ")), "its drop undone: " + JSON.stringify(r.signOutC.log));
  assert.deepStrictEqual({ checked: r.afterC.checked, more: r.afterC.more }, { checked: "true", more: true }, "his page still shows them on");
});

test("check round 1, B4: a test on its way at a sign-out: the next account's own test goes and answers, the last one's answer never comes to its page", () => {
  assert.strictEqual(r.d0.said, "Sending\u2026");
  assert.strictEqual(r.dNext.said, "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.", "the next account's page starts afresh");
  assert.ok(r.dTest.log.some((l) => l.startsWith("invoke push ")), "its tap sends: " + JSON.stringify(r.dTest.log));
  assert.strictEqual(r.dTest.said, "Sent. It comes within a few seconds.");
  assert.strictEqual(r.dLater.said, "Sent. It comes within a few seconds.", "the first test's \"Couldn't send\" never shows here");
});

test("check round 1, B5: a device holding another account's address gives it up at the next sign-in, never saving it as that sign-in's; a session ended elsewhere gives it up at once", () => {
  assert.deepStrictEqual(r.otherLook.log, [UNSUB(6)], "given up, no push_save for her: " + JSON.stringify(r.otherLook.log));
  assert.deepStrictEqual({ held: r.otherLook.held, mark: r.otherLook.mark, sub: r.otherLook.sub }, { held: null, mark: null, sub: null });
  assert.deepStrictEqual(r.goneBefore, { gen: r.goneBefore.gen, sub: true });
  assert.deepStrictEqual(r.gone.log, [UNSUB(7)]); assert.deepStrictEqual({ held: r.gone.held, mark: r.gone.mark, sub: r.gone.sub }, { held: null, mark: null, sub: null });
  assert.strictEqual(r.goneAfter.gen, r.goneBefore.gen + 1, "a new turn: a late answer of the last sign-in's changes nothing");
});

test("check round 1, B8 and its note: the switch goes on as it is tapped; a question that never shows frees it within the wait; after Off a new On goes at once", () => {
  assert.deepStrictEqual({ checked: r.turning.checked, busy: r.turning.busy, more: r.turning.more }, { checked: "true", busy: "true", more: false }, "on at once, busy, the test row only once it is on");
  assert.deepStrictEqual({ checked: r.questionGone.checked, busy: r.questionGone.busy, foot: r.questionGone.foot }, { checked: "false", busy: null, foot: "Couldn\u2019t turn alerts on here. Try again." });
  assert.deepStrictEqual({ checked: r.onAgain.checked, saved: r.onAgain.saved }, { checked: "true", saved: true });
  assert.deepStrictEqual({ checked: r.offNow.checked, busy: r.offNow.busy }, { checked: "false", busy: null }, "off at once, free at once (the server's drop goes on by itself)");
  assert.deepStrictEqual({ checked: r.onAfterOff.checked, log: r.onAfterOff.log.map((l) => l.split('","p_p256dh')[0]) }, { checked: "true", log: ["subscribe", 'rpc push_save {"p_endpoint":"https://web.push.apple.com/made-up-9'] }, "the next On subscribes at once, and its new address is saved at once: the drop still out is the old one's (the clients' alerts, check round 2, RB-4; before, it waited for any)");
  assert.deepStrictEqual({ checked: r.onSaved.checked, saved: r.onSaved.saved, more: r.onSaved.more, log: r.onSaved.log }, { checked: "true", saved: true, more: true, log: [] }, "saved, once");
});

test("check round 1, B9: a test left mid-way: back on the page it still says Sending…, a tap sends no second one, then its own answer", () => {
  assert.strictEqual(r.midway.said, "Sending\u2026");
  assert.ok(!r.midwayTap.log.some((l) => l.startsWith("invoke")), JSON.stringify(r.midwayTap.log));
  assert.strictEqual(r.midwayLater.said, "Sent. It comes within a few seconds.");
});

test("check round 1, A1, A4 and the function's answers: each says what to do; the gateway's own 401 is a setup matter, not a sign-in", () => {
  assert.deepStrictEqual(r.answers, {
    soon: "Already asked a moment ago: lock your iPhone now. If no alert comes, try again in a few seconds.",   /* one test in 5 seconds (round 7, P5); true whoever asked first, and an alert likely on its way: lock (round 9, S1, T2) */
    ours401: "Sign in again, then try.",
    gate401: "Alerts aren\u2019t set up on the server yet: turn off the push function\u2019s JWT verification.",   /* not the function's own 401: the platform's check (round 5, J3, K2) */
    notSetUp: "Alerts aren\u2019t set up on the server yet.",
    notHere: "This iPhone isn\u2019t saved for alerts yet. Turn Allow Notifications off and on, then try again.",
    refused: "Alerts aren\u2019t set up on the server yet.",
    failed: "The alert couldn\u2019t reach this iPhone. Turn Allow Notifications off and on, then try again.",
    sent: "Sent. It comes within a few seconds.",
  });
});

test("check round 1, B10: saved on an earlier open, this open with no signal: no \"Not saved\" words", () => {
  assert.ok(r.offline.log.some((l) => l.startsWith("rpc push_save ")), "it tried");
  assert.strictEqual(r.offline.foot, "Get alerts on this iPhone, even when Fiala is closed.");
});

test("check round 1, B7: on a computer the test's words say nothing of tapping or locking", () => {
  assert.deepStrictEqual(r.words, {
    mac: { dev: "Mac", said: "Click: the alert comes about 5 seconds later." },
    windows: { dev: "computer", said: "Click: the alert comes about 5 seconds later." },
    android: { dev: "phone", said: "Tap, then lock your phone when it says so: the alert comes about 5 seconds later." },
    iphone: { dev: "iPhone", said: "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later." },
  });
});
