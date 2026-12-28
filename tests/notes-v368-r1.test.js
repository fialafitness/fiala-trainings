// v368's check round 1 (the parent folder's checks-v316/v368/findings-r1/R1.txt), each fixed and checked here: a swipe back begun with the finger
// resting on Back keeps Back still (R1-1); a long note turned sideways and back keeps its place (R1-2); on a Mac showing classic scroll bars the top bar
// stays where it is through a swipe (R1-3). In headless Chrome: notes-v368-r1-probe.mjs (a phone) and notes-v368-r1-mac-probe.mjs (a Mac window
// with classic scroll bars). Each check fails on round 1's build.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
let phone = null, mac = null;
const P = () => phone || (phone = run("notes-v368-r1-probe.mjs")), M = () => mac || (mac = run("notes-v368-r1-mac-probe.mjs"));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("R1-1: a swipe back from a workout begun with the finger resting on Back (pressed, scaled to 0.97): Back stays where it is; the … and Coach | Client go, her photo comes", () => {
  const r = ok(P(), "pressedBack");
  assert.strictEqual(r.own, "none", "(v399) the app's own press shrinks nothing"); assert.strictEqual(r.scaled, "matrix(0.97, 0, 0, 0.97, 0, 0)", "Back pressed as the swipe starts, as it looked in v368");
  assert.ok(!r.st.out.includes("back") && !r.st.in.includes("back"), "Back neither goes nor comes: " + JSON.stringify(r.st));
  assert.deepStrictEqual([r.st.out.sort(), r.st.in], [["tMore", "viewSeg"], ["meDisc"]]); assert.strictEqual(r.landed, "client");
});

test("R1-2: a long note read at its end, the phone turned sideways and back: the page comes back where it was, the note whole", () => {
  const r = ok(P(), "turns");
  assert.ok(r.start.y > 600, "scrolled to its end: " + JSON.stringify(r.start));
  assert.ok(Math.abs(r.back.y - r.start.y) <= 2, "back where it was: " + JSON.stringify(r));
  assert.ok(r.back.h >= r.back.full - 2, "whole: " + JSON.stringify(r.back));
});

test("R1-3: a Mac showing classic scroll bars, a swipe back between two short pages: no scroll bar comes and goes, the top bar stays where it is", () => {
  const r = ok(M(), "swipe");
  assert.deepStrictEqual([r.during.cw, r.during.barX], [r.before.cw, r.before.barX], JSON.stringify(r));
  assert.deepStrictEqual(r.after, r.before); assert.strictEqual(r.page, "cnotes");
});
