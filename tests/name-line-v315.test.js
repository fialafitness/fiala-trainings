// v315 (the owner's ask, 17 Nov 2026: "under clients name ... their age and location ... the way apple would do it") and v316's icons (his
// picks of 18 Nov 2026: a pin before the city, a clock before the time, no dots): the line under a client's name. name-line.test.js reads its
// parts; nothing ran its minute's repaint, read what VoiceOver hears, or laid it out. Here the real app code runs on the probe's own clock
// (name-minute-probe.mjs) and headless Chrome lays out the real page (look-v315-probe.mjs), made-up clients.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const M = run("name-minute-probe.mjs"), L = run("look-v315-probe.mjs");
const mins = (s) => { const m = /(\d+):(\d\d)/.exec(s || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

test("v315: the client's time on the line moves on by itself: drawn again at the next minute (3:59, still 3:59 five seconds on, then 4:00), and her timer never paints another client's page", () => {
  assert.ok(M.at0 && M.at0.kinds.join() === "place,time", "the city and her time: " + JSON.stringify(M.at0));
  assert.strictEqual(M.at5.parts[1], M.at0.parts[1], "the same minute");
  assert.strictEqual((mins(M.at11.parts[1]) - mins(M.at0.parts[1]) + 1440) % 720, 1, "the next minute: " + M.at0.parts[1] + " then " + M.at11.parts[1]);
  assert.deepStrictEqual(M.other.parts, [], "another client's page (who shares nothing) keeps an empty line");
});

test("v315: VoiceOver hears the line with commas (\"34 years old, Tokyo, Sun 8:03 PM\")", () => {
  assert.ok(!L.error, L.error); const n = L.normal; assert.ok(n.shown, "the line");
  assert.ok(/^34 years old, Tokyo, \w{3} \d{1,2}:\d\d [AP]M$/.test(n.label || ""), "its parts with commas: " + n.label);
});

test("v315/v316: at iOS's larger Text Sizes on a 320-point phone the line wraps only between its parts (\"PM\" never alone, each part whole on one line), a pin before the city and a clock before the time, no dots", () => {
  assert.ok(!L.error, L.error);
  for (const k of ["normal", "text23", "text28"]) {
    const x = L[k]; assert.ok(x.shown, k);
    assert.deepStrictEqual(x.parts.map((g) => g.lines), [1, 1, 1], k + ": each part one line");
    assert.deepStrictEqual(x.parts.map((g) => g.icon), [false, true, true], k + ": the pin and the clock");
    assert.ok(!/·/.test(x.text), k + ": no dots");
    assert.ok(x.parts.every((g) => g.box.r <= x.vw - 15.5), k + ": inside the page");
  }
  assert.ok(L.text28.parts[2].box.y > L.text28.parts[0].box.y, "at the largest it wraps, between parts");
});
