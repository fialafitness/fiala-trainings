// v398's check round 2 (24 Dec 2026, two reviewers: the server, the function and the worker; the app and its page). The function's fixes are
// tested in push-v398.test.js; the app's here, on the real page in headless Chrome (push-v398-r2-probe.mjs, made-up people, the app's own
// stand-ins for the browser's push parts and the server).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r2-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const main = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");

test("check round 2, C1 and D7: Off while a test's first save is on its way: no test is sent (with no address it went to every device), the save that landed late is undone, nothing claims it saved", () => {
  assert.deepStrictEqual({ checked: r.unsaved.checked, saved: r.unsaved.saved }, { checked: "true", saved: false }, "allowed with no signal: on, not saved");
  assert.strictEqual(r.saving.said, "Sending\u2026");
  const log = r.offMidSave.log;
  assert.ok(!log.some((l) => l.startsWith("invoke")), "nothing sent: " + JSON.stringify(log));
  const save = log.findIndex((l) => l.startsWith("answered push_save")), lastDrop = log.map((l) => l.startsWith("answered push_drop")).lastIndexOf(true);
  assert.ok(save >= 0 && lastDrop > save, "the late save dropped again after it: " + JSON.stringify(log));
  assert.deepStrictEqual({ checked: r.offMidSave.checked, mark: r.offMidSave.mark, saved: r.offMidSave.saved, testing: r.offMidSave.testing }, { checked: "false", mark: null, saved: false, testing: false });
  assert.strictEqual(r.offMidSave.said, "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.", "no \"Sent.\" for an alert that went nowhere");
});

test("check round 2, C4 and D1: a test on its way, then Off and On: the new address's own test goes and answers; the old one's answer never comes to its page", () => {
  assert.strictEqual(r.d1Sending.said, "Sending\u2026");
  assert.deepStrictEqual({ checked: r.d1Off.checked, testing: r.d1Off.testing }, { checked: "false", testing: false });
  assert.strictEqual(r.d1On.said, "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.");
  assert.ok(r.d1Test.log.some((l) => l.includes('"endpoint":"https://web.push.apple.com/made-up-3"')), "the new address's test sent: " + JSON.stringify(r.d1Test.log));
  assert.strictEqual(r.d1Test.said, "Sent. It comes within a few seconds.");
  assert.strictEqual(r.d1Later.said, "Sent. It comes within a few seconds.", "the old test's \"isn't saved\" never shows");
});

test("check round 2, D3: back from the device's Settings with alerts turned on there, the page says so, and one tap turns them on", () => {
  assert.deepStrictEqual({ disabled: r.denied.disabled, foot: r.denied.foot }, { disabled: "true", foot: "Alerts are off for Fiala in iPhone Settings\u00a0\u2192 Notifications\u00a0\u2192 Fiala. Turn them on there first." });
  assert.deepStrictEqual({ disabled: r.backFromSettings.disabled, foot: r.backFromSettings.foot }, { disabled: "false", foot: "Get alerts on this iPhone, even when Fiala is closed." });
  assert.deepStrictEqual({ checked: r.oneTap.checked, more: r.oneTap.more }, { checked: "true", more: true }); assert.ok(r.oneTap.log.includes("subscribe"));
});

test("check round 2, D4: with alerts turned off in the device's settings, Sign out still drops the address on the server and gives it up here; every look goes whatever the permission says", () => {
  assert.ok(r.deniedSignOut.log.some((l) => l.startsWith("answered push_drop")) && r.deniedSignOut.log.some((l) => l.startsWith("unsubscribe")), JSON.stringify(r.deniedSignOut.log));
  assert.deepStrictEqual({ held: r.deniedSignOut.held, mark: r.deniedSignOut.mark }, { held: null, mark: null });
  assert.ok(/const pushLeaving = \(\) => \{\n\s*if \(!pushHere\(\) \|\| \(!pushMark\(\) && !notifSub\)\) return Promise\.resolve\(\);/.test(main), "the sign-out's drop: whatever the permission, wherever this device's alerts are on record");
  assert.ok(/notifTestNo\+\+; notifWait = null; notifSub = null;[^\n]*\n\s*if \(!pushHere\(\) \|\| !had\) \{ unmarkPush\(\); return Promise\.resolve\(false\); \}/.test(main), "the give-up: whatever the permission, wherever this device's alerts are on record");
});

test("check round 2, D6: the push service silent, too busy or down: try again later, by the service's own name, never \"off and on\"", () => {
  assert.strictEqual(r.busy.said, "Apple\u2019s alert service didn\u2019t take it just now. Try again in a minute.");
  assert.deepStrictEqual(r.services, ["Apple\u2019s", "Google\u2019s", "Mozilla\u2019s", "Microsoft\u2019s", "The"]);
});

test("check round 2, D8: opened fresh onto the page with alerts on and saved, the switch shows on at once, before the server answers", () => {
  assert.ok(!r.freshOpen.log.some((l) => l.startsWith("answered push_save")), "the server has not answered yet: " + JSON.stringify(r.freshOpen.log));
  assert.deepStrictEqual({ checked: r.freshOpen.checked, more: r.freshOpen.more }, { checked: "true", more: true });
  assert.ok(r.freshLater.log.some((l) => l.startsWith("answered push_save")), "and said again");
});

test("check round 2, D5: a Safari tab on an iPad says its own steps, Open as Web App on (Apple's iPad guide for iPadOS 27)", () => {
  assert.strictEqual(r.ipadTab.foot, "To get alerts on this iPad, add Fiala to your Home Screen: in Safari, tap Share, then View More and Add to Home Screen, with Open as Web App on. Then open Fiala from your Home Screen.");
  assert.strictEqual(r.ipadTab.disabled, "true");
});

test("check round 2, D2: a Mac's double click on the message banner's dim over Notifications sends no test from the row under it; a click of its own later does", () => {
  assert.strictEqual(r.dimUnder, "msgDim", "the dim was under the pointer (else this proves nothing)");
  assert.deepStrictEqual(r.dimDouble, { banner: false, log: [] });
  assert.ok(r.dimLater.log.some((l) => l.startsWith("invoke push ")), JSON.stringify(r.dimLater));
});
