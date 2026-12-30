// v337 (the owner's asks and picks, 2-4 Dec 2026: "notes and 2-minute form videos from a client to the coach", Coaching's tiles and Unread, Select as in
// Photos, "I just always want the message button to be there", then "Release" after 8 check rounds) and its check rounds' fixes. Until now
// screens-r1.test.js and bar-msg.test.js pinned their CSS rules and code lines as text; nothing showed what the owner sees. Here headless Chrome plays
// them on the real page (look-v337-probe.mjs, made-up people): real clicks, real Enter and Tab keys, Chrome's accessibility tree, a real browser Back.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v337-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const ok = (k) => { assert.ok(!P.error, P.error); assert.ok(P[k] && !P[k].error, k + ": " + (P[k] && P[k].error)); return P[k]; };
const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c || "") || [, "0,0,0"])[1].split(",").map(Number);
const lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

test("v337 (his ask of 3 Dec 2026): the Messages circle sits first in the bar, left of every other circle (the photo, the …, the filter, Select), the bar's 12 between them; gone while Select is on", () => {
  const r = ok("bar");
  for (const k of ["herPage", "notes", "notesOwn", "workout"]) {
    const c = r[k].filter((x) => x.id !== "back" && x.id !== "viewSeg");
    assert.ok(c.length >= 2, k + ": the circles " + JSON.stringify(c));
    assert.strictEqual(c[0].id, "barMsg", k + ": Messages first, then " + c.slice(1).map((x) => x.id).join(", "));
    assert.strictEqual(c[0].w, 44, k + ": a 44-point circle");
    for (let j = 1; j < c.length; j++) assert.ok(Math.abs(c[j].x - c[j - 1].r - 12) < 0.5, k + ": 12 between " + c[j - 1].id + " and " + c[j].id + " (" + (c[j].x - c[j - 1].r) + ")");
    assert.ok(Math.abs(c[c.length - 1].r - 386) < 0.5, k + ": the last 16 from the screen's edge");
  }
  assert.ok(!r.select.some((x) => x.id === "barMsg"), "Select on: no Messages circle");
});

test("v337 (check round 1, S5): her Delete on a note or video that couldn't go, in her sheet: the question comes over the sheet and takes the tap", () => {
  const r = ok("s5");
  assert.ok(r.open.up && r.open.del, "her sheet, with her video that couldn't go and its Delete");
  assert.strictEqual(r.open.notSent, "Not sent: this video is too large. Film a shorter one.");
  assert.ok(r.asked.up && r.asked.title === "Delete this video?", "a real click on Delete asks");
  assert.ok(r.asked.layers.ask > r.asked.layers.post || (r.asked.layers.ask === r.asked.layers.post && r.asked.layers.askLater), "the question drawn over her sheet: " + JSON.stringify(r.asked.layers));
  assert.ok(r.asked.onTop && !r.asked.inert, "the question's Delete is what a finger there lands on (" + r.asked.hit + "), and takes taps");
  assert.deepStrictEqual(r.after, { asked: false, sheet: true, posts: ["pb"] }, "a real click on it deletes that one; her sheet stays");
});

test("v337 (check round 1, S8; round 2, R2S-1): from the keyboard, her Delete and then the question's Delete: the keyboard's place stays in her sheet, never the page's top", () => {
  const r = ok("s5");
  assert.ok(r.keyReady && r.keyAsked, "Enter on her Delete asks");
  assert.deepStrictEqual(r.keyAfter.posts, [], "deleted");
  assert.ok(r.keyAfter.inSheet, "the place in her sheet: " + r.keyAfter.active);
});

test("v337 (check round 1, S2): Select keeps the app's steps in the browser's history: the browser's Back ends Select and stays in the app", () => {
  const r = ok("s2");
  assert.ok(r.before.selecting, "Select on, on his Notes page");
  assert.deepStrictEqual([r.before.select.depth, r.before.select.state], [r.before.notes.depth, r.before.notes.state], "Select keeps the steps");
  assert.ok(r.after.inApp, "the browser's Back stays in the app (" + (r.after.href || "") + ")");
  assert.deepStrictEqual([r.after.selecting, r.after.nav.depth, r.after.shown], [false, r.before.notes.depth - 1, ["vClient"]], "Select ended, one step back: her page");
});

test("v337 (check round 1, S1): Select's count: centred on the phone while it fits; on a 320-point phone at twice the text size it stands 8 left of the trash, cut short with an ellipsis, never under it", () => {
  const r = ok("s1");
  assert.strictEqual(r.phone.words, "12 Chats Selected");
  assert.ok(Math.abs(r.phone.count.x + r.phone.count.w / 2 - 201) < 1, "centred on a 402-point phone: " + JSON.stringify(r.phone.count));
  assert.ok(r.phone.count.r <= r.phone.trash.x, "clear of the trash"); assert.ok(!r.phone.cut, "whole");
  assert.strictEqual(r.small.vw, 320);
  assert.ok(r.small.count.x >= 0 && Math.abs(r.small.trash.x - r.small.count.r - 8) < 0.5, "8 left of the trash: " + JSON.stringify([r.small.count, r.small.trash]));
  assert.ok(r.small.cut, "its words cut short with an ellipsis");
});

test("v337 (check round 1, S4): in dark mode Unread's green check is drawn in the done ink, dark on the pale green (readable), never white", () => {
  const r = ok("s4");
  assert.ok(r.row && /Legs/.test(r.row), "her finish in his Unread");
  assert.strictEqual(r.bg, r.want.done, "the pale green"); assert.strictEqual(r.ink, r.want.ink, "the done ink");
  assert.ok(contrast(r.ink, r.bg) >= 3, "the check stands out: " + contrast(r.ink, r.bg).toFixed(2) + ":1");
});

test("v337 (check round 1, S6): her card's Note or video button: what VoiceOver hears starts with the words it shows, in every state (her own old note, none, one new from the coach)", () => {
  const r = ok("s6");
  assert.strictEqual(r.none.words, "Note or Video", "her way to send a note or a video to her coach");
  for (const k of ["oldNote", "none", "fromCoach"]) {
    assert.ok(r[k].words && r[k].name, k + ": the button and its name " + JSON.stringify(r[k]));
    assert.ok(r[k].name.startsWith(r[k].words), k + ": \"" + r[k].name + "\" starts with \"" + r[k].words + "\"");
  }
});

test("v337 (check round 2, R2S-2): a question's Tab stops are its two buttons, never its box; Select's question (a pop-up over the trash, with no Cancel, until 29 Dec 2026) is the same card, the focus on Cancel, and Return there deletes nothing", () => {
  const r = ok("tabs");
  assert.deepStrictEqual(r.ready, { up: true, active: "askNo" }, "the question opens with Cancel");
  assert.ok(r.stops.includes("askYes") && r.stops.every((x) => ["askYes", "askNo", "body"].includes(x)), "Tab goes between its buttons only: " + r.stops.join(", "));
  assert.ok(r.pop.select && r.pop.trashOn && r.pop.focused, "Select, one chat ticked, the trash");
  assert.deepStrictEqual(r.popOpen, { up: true, mid: true, active: "askNo", title: "Delete this chat?" }, "Enter on the trash: the question, the focus on Cancel");
  assert.deepStrictEqual(r.popAfter, { up: false, posts: ["p1"] }, "Return there is Cancel: nothing deleted");
});

test("v337 (check round 3, R3-6): Sign out with only a deleted video's file still on the server says so, the coach's and a client's", () => {
  const r = ok("signout");
  for (const who of ["coach", "client"]) {
    assert.ok(r[who].alert && r[who].alert.startsWith("Couldn’t Sign Out"), who + ": " + r[who].alert);
    assert.ok(r[who].alert.includes("A deleted video hasn’t been removed from the server yet. Try again later."), who + ": " + r[who].alert);
    assert.strictEqual(r[who].signedIn, true, who + ": still signed in");
  }
});
