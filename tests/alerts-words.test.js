// The words under Allow Notifications in Fiala as an app of its own on a Mac (the "Fix them" of 29 Dec 2026). macOS asks for such an app on a card in
// the screen's corner, outside Fiala's window, and it was missed; the answer no is changed in System Settings, and Fiala said "this browser's
// settings", where there is nothing to find. And (30 Dec 2026, "to turn them on is not smooth") what it says and does while a device needs up to a minute to
// turn alerts on: a Mac whose line to Apple's push service had died needed 45 s, and Fiala had given up at 15, so it took several tries. Both views, on the
// real page in headless Chrome (alerts-words-probe.mjs). Made-up people only.
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (where, who) => new Promise((done) => execFile(process.execPath, [path.join(here, "alerts-words-probe.mjs"), where, who], { encoding: "utf8", timeout: 90000 }, (e, so, se) => {
  try { if (e) throw e; const x = JSON.parse(String(so).trim().split("\n").pop()); if (x.error) throw new Error(x.error); done(x); } catch (x) { done({ err: where + ", " + who + ": " + String((se || "") + (x.message || x)).slice(-600) }); }
}));
const [dockCoach, dockClient, chromeApp, eachCoach, eachClient] = await Promise.all([run("dock", "coach"), run("dock", "client"), run("chrome app", "coach"), run("each", "coach"), run("each", "client")]);
const PLAIN = (dev) => "Get alerts on this " + dev + ", even when Fiala is closed.", ASKING = "Your Mac is asking in the top right corner. Click Allow there.", SLOW = "Turning on\u2026 This can take up to a minute.", FAILED = "Couldn\u2019t turn alerts on here. Try again.", N = "\u00a0\u2192 ";
const REFUSED = "Alerts are off for Fiala on this Mac. Turn them on in System Settings" + N + "Notifications" + N + "Fiala, then quit Fiala and open it again.";
const HOME = (dev) => "Alerts are off for Fiala in " + dev + " Settings" + N + "Notifications" + N + "Fiala. Turn them on there first.", BROWSER = "Alerts are off for Fiala in this browser\u2019s settings. Turn them on there first.", PHONE = "Alerts are off for Fiala in your phone\u2019s settings. Turn them on there first.";
const OFF = { on: false, shut: false, busy: false, more: false }, ON = { on: true, shut: false, busy: false, more: true }, TURNING = { on: true, shut: false, busy: true, more: false }, SHUT = { on: false, shut: true, busy: false, more: false };

for (const [name, r, client] of [["the coach's view, Safari's app in the Dock", dockCoach, false], ["the client's view, Safari's app in the Dock", dockClient, true], ["the coach's view, Chrome's own app", chromeApp, false]]) {
  const ok = () => { assert.strictEqual(r.err, undefined, r.err); assert.deepStrictEqual(r.view, { shown: true, client }, "the Notifications page of that view"); };
  test("alerts on a Mac (" + name + "): while the Mac asks, the page says where the question is; once Allow is clicked those words go, though the address is still to come", () => {
    ok(); assert.deepStrictEqual(r.start, { foot: PLAIN("Mac"), ...OFF }); assert.strictEqual(r.asks, 1);
    assert.deepStrictEqual(r.asking, { foot: ASKING, ...TURNING }); assert.deepStrictEqual(r.stillAsking, r.asking, "for as long as the question is up");
    assert.deepStrictEqual(r.allowed, { foot: PLAIN("Mac"), ...TURNING }); assert.deepStrictEqual(r.on, { foot: PLAIN("Mac"), ...ON });
    assert.deepStrictEqual(r.feetAllowed, [ASKING, PLAIN("Mac")], "nothing else said on the way");
  });
  test("alerts on a Mac (" + name + "): answered no, the page says where on this Mac to turn them on; turned on there, those words are gone", () => {
    ok(); assert.strictEqual(r.askedAgain, ASKING); assert.deepStrictEqual(r.refused, { foot: REFUSED, ...SHUT, busy: true }, "at once"); assert.deepStrictEqual(r.shut, { foot: REFUSED, ...SHUT });
    assert.deepStrictEqual(r.pressed, [{ foot: REFUSED, ...SHUT }, false], "a click on it asks nothing: macOS asks only once"); assert.deepStrictEqual(r.mended, { foot: PLAIN("Mac"), ...OFF });
  });
  test("alerts on a Mac (" + name + "): allowed before, turning them on again never says the Mac is asking; a question nobody answers leaves no such words behind", () => {
    ok(); assert.deepStrictEqual(r.again, { foot: PLAIN("Mac"), ...TURNING }); assert.deepStrictEqual(r.feetAgain, []);
    assert.deepStrictEqual(r.unanswered, [ASKING, { foot: FAILED, ...OFF }]);
  });
  const PLAINLY = { foot: PLAIN("Mac"), ...ON }, STILL = { foot: SLOW, ...TURNING }, w = r.slow || {};
  test("alerts, a device that needs a while to turn them on (" + name + "): one click is enough; after 2 s the page says that it can take up to a minute, for as long as it does, and then alerts are on by themselves", () => {
    ok(); assert.deepStrictEqual(w.at1, { foot: PLAIN("Mac"), ...TURNING, awaiting: true }, "after 1.5 s nothing is said yet"); assert.deepStrictEqual(w.at2, { ...STILL, awaiting: true }, "after 2.5 s");
    assert.deepStrictEqual(w.at45, { ...STILL, awaiting: true }, "after 45.5 s, a Mac's own time on 30 Dec 2026: no words of failure, the switch still on, no reload into a newer release under it"); assert.deepStrictEqual(w.on, PLAINLY); assert.strictEqual(w.after, false);
    assert.deepStrictEqual(w.feet, [SLOW, PLAIN("Mac")], "nothing else said on the way");
  });
  test("alerts, a device that needs a while to turn them on (" + name + "): Fiala put away for ten minutes meanwhile has not given up on the return, and a look at the device just as the address is there leaves it to the switch", () => {
    ok(); assert.deepStrictEqual(w.before, { ...STILL, awaiting: true }); assert.deepStrictEqual(w.back, STILL, "its clock stood still, the device's went on"); assert.deepStrictEqual(w.backOn, PLAINLY);
    assert.deepStrictEqual(w.look, { ...PLAINLY, held: true }, "never taken for a stray address and given up: the switch would say on, and no alert come");
    assert.ok(w.looks >= 1); assert.deepStrictEqual(w.lateLook, PLAINLY, "nor does a look that began before the address was there take the switch back off");
  });
  test("alerts, a device that needs a while to turn them on (" + name + "): one that never does ends the wait after 90 s, with words, and the next click works; a wait of a sign-in that has ended says nothing under the next one's", () => {
    ok(); assert.deepStrictEqual(w.at89, { ...STILL, awaiting: true }); assert.deepStrictEqual(w.ended, { foot: FAILED, ...OFF, awaiting: false }); assert.deepStrictEqual(w.tooLate, { foot: FAILED, ...OFF }); assert.deepStrictEqual(w.again, PLAINLY);
    assert.deepStrictEqual(w.next1, { foot: PLAIN("Mac"), ...TURNING, awaiting: true }); assert.deepStrictEqual(w.next2, { ...STILL, awaiting: true }); assert.deepStrictEqual(w.nextOn, PLAINLY); assert.deepStrictEqual(w.next3, { foot: PLAIN("Mac"), ...TURNING, awaiting: true }, "signed out with those words up: the next one's wait begins without them");
  });
  test("alerts, a device that needs a while to turn them on (" + name + "): the page left meanwhile, its failure is said when it is next opened, once; and a sign-out that does not go through while the new address is being saved leaves the server with it", () => {
    ok(); assert.deepStrictEqual(w.left, { foot: FAILED, ...OFF }); assert.deepStrictEqual(w.leftOnce, { foot: PLAIN("Mac"), ...OFF });
    assert.deepStrictEqual(w.stay, { gone: true, held: true, saved: true }, "on and saved as the page says, and the server knows the address"); assert.deepStrictEqual(w.stayOn, PLAINLY);
  });
}

for (const [who, r] of [["coach", eachCoach], ["client", eachClient]]) {
  const is = (name, dev, asking, refused) => { assert.strictEqual(r.err, undefined, r.err); assert.deepStrictEqual(r.each[name], { start: PLAIN(dev), asking, refused }, name); };
  test("alerts, the words where the question and the switch are (" + who + "): an app of its own on a Mac, and Fiala installed on an Android phone, whose switch is among the phone's own apps", () => {
    is("dock", "Mac", ASKING, REFUSED); is("chrome app", "Mac", ASKING, REFUSED); is("android app", "phone", PLAIN("phone"), PHONE);
  });
  test("alerts, the words as they were everywhere else (" + who + "): a browser's tab on a Mac or an Android phone, Firefox's installed app, a Windows computer, an iPhone, and an iPad, which says it is a Mac", () => {
    for (const [name, dev] of [["safari tab", "Mac"], ["chrome tab", "Mac"], ["windows app", "computer"], ["android tab", "phone"], ["android firefox", "phone"]]) is(name, dev, PLAIN(dev), BROWSER);
    for (const [name, dev] of [["iphone", "iPhone"], ["ipad", "iPad"]]) is(name, dev, PLAIN(dev), HOME(dev));
  });
}
