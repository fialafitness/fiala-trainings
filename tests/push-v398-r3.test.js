// v398's check round 3 (24 Dec 2026, two reviewers: the newest code, adversarially; the whole feature as the owner will use it). The
// function's fixes are tested in push-v398.test.js; the app's here, on the real page in headless Chrome (push-v398-r3-probe.mjs, made-up
// people, the app's own stand-ins, each getSubscription and subscribe handing over a new object as a browser does).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r3-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const SENT = "Sent. It comes within a few seconds.", NOT_DEPLOYED = "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.", LOCKED = "No answer before your iPhone was locked. If the alert didn\u2019t come, try again.";
const invokes = (x) => x.log.filter((l) => l.startsWith("invoke push ")).length;

test("check round 3, E1: a test on its way when the page is opened again, or put away and back: its answer comes, and the button takes the next tap (a browser hands over a new object for the same address at every look)", () => {
  assert.strictEqual(r.reopenSending.said, "Sending\u2026");
  assert.deepStrictEqual({ said: r.reopenAnswer.said, testing: r.reopenAnswer.testing }, { said: SENT, testing: false });
  assert.strictEqual(invokes(r.reopenNext), 1, "the next tap sends: " + JSON.stringify(r.reopenNext.log));
  assert.deepStrictEqual({ said: r.backAnswer.said, testing: r.backAnswer.testing }, { said: SENT, testing: false }, "back on screen meanwhile");
  assert.strictEqual(invokes(r.presaveBack), 1, "allowed with no signal: saved first, then sent, the page back on screen during the save: " + JSON.stringify(r.presaveBack.log));
  assert.deepStrictEqual({ said: r.presaveBack.said, testing: r.presaveBack.testing }, { said: SENT, testing: false });
});

test("check round 3, E3: \"Couldn't sign out\" after the server dropped this device, the address not saved again: the page says not saved", () => {
  assert.ok(r.stayUnsaved.log.some((l) => l.startsWith("answered push_drop")), JSON.stringify(r.stayUnsaved.log));
  assert.deepStrictEqual({ saved: r.stayUnsaved.saved, markSaved: r.stayUnsaved.mark && r.stayUnsaved.mark.saved, foot: r.stayUnsaved.foot }, { saved: false, markSaved: false, foot: "Allowed on this iPhone. Not saved on the server yet: it tries again each time Fiala opens." });
});

test("check round 3, F1 (round 4, G2, H1, H7): the function not deployed (a fetch error with no status in a browser, the platform's 404 having no CORS headers) reads \"not deployed\" when a look that sends nothing gets no answer either while the server itself answers; offline, the connection's words", () => {
  assert.strictEqual(r.notDeployed.said, NOT_DEPLOYED);
  assert.ok(r.notDeployed.log.includes("look") && !r.notDeployed.log.some((l) => l.startsWith("answered push_save")), "a look, and no save to find out (round 4, H7): " + JSON.stringify(r.notDeployed.log));
  assert.strictEqual(r.offlineTest.said, "Couldn\u2019t send. Check the connection and try again.");
});

test("check round 3 (the lock): an answer cut short while the page was put away says so, never \"Couldn't send\" nor \"not set up\" (the ask gone out and the alert not yet due, the order to lock again: round 12, Z1); a late answer to a test given up changes nothing", () => {
  const AGAIN_IF = "Lock your iPhone again: if it went through, the alert comes in a few seconds.";   // round 12, Z1 (never asked, the lock's own words: push-v398-r9's S5)
  assert.strictEqual(r.lockedFetch.said, AGAIN_IF);
  assert.strictEqual(r.lockedSlow.said, AGAIN_IF);
  assert.deepStrictEqual({ said: r.lockedSlowLater.said, testing: r.lockedSlowLater.testing }, { said: "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.", testing: false }, "the late answer changes nothing; the alert's time past, the words that waited for it say so (round 7)");
});

test("check round 3, F2: the server's rules missing read the same however he reaches the page, and their words go once the address is saved", () => {
  const W = "Allowed on this iPhone. Alerts aren\u2019t set up on the server yet: they start once they are.";
  assert.strictEqual(r.rulesMissing.foot, W); assert.strictEqual(r.rulesMissingAgain.foot, W, "opened again: the same words");
  assert.deepStrictEqual({ foot: r.rulesThere.foot, saved: r.rulesThere.saved }, { foot: "Get alerts on this iPhone, even when Fiala is closed.", saved: true });
});

test("check round 3, E2: keys written with base64 padding are saved without it (push_ok takes base64url only)", () => {
  const save = r.padded.log.find((l) => l.startsWith("answered push_save"));
  assert.ok(save, JSON.stringify(r.padded.log)); const a = JSON.parse(save.slice(save.indexOf("{")));
  assert.ok(!a.p_p256dh.includes("=") && !a.p_auth.includes("="), save); assert.strictEqual(a.p_p256dh.length, 87); assert.strictEqual(a.p_auth.length, 22);
});
