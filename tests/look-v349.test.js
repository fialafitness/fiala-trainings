// v349 (the owner's asks of 5 Dec 2026, live v348): a client's card: "for some reason his date of birth was set and it says 0 years old and now I can't
// change anything about him and his data which is a huge flaw ... no matter what I need to be able to change the date of birth", his rule: "Age and
// also paper form should always be editable for me"; and "Center it everywhere" after the picture of the conversation page's and the banner's boxes.
// consent.test.js holds the rule on the model; nothing measured the two boxes or turned the date wheel. Here headless Chrome runs the real page
// (look-v349-probe.mjs, a made-up client) on a 402-point phone, the wheel turned with the keyboard's arrows (CDP keys).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v349-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const near = (a, b, what) => assert.ok(typeof a === "number" && Math.abs(a - b) < 0.5, what + " (" + a + ", wanted " + b + ")");

test("v349: the conversation page's and the opened message banner's answer boxes are 38 tall, their send arrows 4 from the box's top, foot and side, centred as the note sheet's (they were 42, the arrow 8 from the top and 4 from the foot)", () => {
  assert.ok(!P.error, P.error);
  for (const k of ["page", "banner"]) {
    const m = P[k]; assert.ok(m && !m.error, k + ": " + JSON.stringify(m));
    near(m.field, 38, k + ": the box 38 tall"); near(m.top, 4, k + ": the arrow 4 from its top"); near(m.foot, 4, k + ": 4 from its foot"); near(m.side, 4, k + ": 4 from its side");
  }
});

test("v349: a client whose date of birth says 5 years old: the coach's card says how to put it right, Date of birth opens, the year turned back asks nothing on the way out of under 13, and once the date says 13 or older it is kept, the under-13 lock lifts and the paper form switch shows", () => {
  assert.ok(!P.error, P.error); const d = P.dob; assert.ok(d && !d.error, d && d.error);
  assert.ok(/under 13 by the date of birth here\. If it’s wrong, correct it in Personal Details/.test(d.before.note), "the card says how to put a wrong date right: " + d.before.note);
  assert.strictEqual(d.before.paper, null, "under 13: no paper form switch");
  const y0 = +d.born.slice(0, 4), age = (y) => +d.today.slice(0, 4) - y - (d.today.slice(5) < "06-15" ? 1 : 0);   // her age on the page's own day, born June 15 of year y
  assert.deepStrictEqual(d.opened, { open: true, year: String(y0), focused: true }, "Date of birth opens its wheel (v373: in Personal Details)");
  assert.deepStrictEqual(d.steps.map((s) => s.year), Array.from({ length: 9 }, (_, k) => String(y0 - 1 - k)), "the year turned back one at a time");
  assert.deepStrictEqual(d.steps.map((s) => s.stored), d.steps.map(() => d.born), "while the wheel turns nothing is saved (v373 check round 3: the date is saved when the wheel closes), an under-13 date never");
  assert.strictEqual(d.afterStored, d.steps[d.steps.length - 1].year + "-06-15", "the wheel closed on 13 or older (leaving the page): that date is kept");
  assert.ok(d.steps.some((s) => age(+s.year) < 13) && d.steps.some((s) => age(+s.year) >= 13), "(the setup) the wheel passed through under 13 and out of it");
  assert.deepStrictEqual(d.asked, [], "nothing asked on the way (" + JSON.stringify(d.asked) + ")");
  assert.ok(!/under 13/.test(d.after.note), "the under-13 lock lifted: " + d.after.note);
  assert.strictEqual(d.after.paper, "Jane and a parent signed a paper form", "the paper form switch shows (with a parent, as she is under 18)");
});
