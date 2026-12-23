// v392 (the owner's report of 22 Dec 2026: "The buttons and I believe tables suddenly cjanged shakes from rounded to more squared after software
// update"; "That's exactly what I am seeing and I want it round again" after the picture .claude/mockups/corners/Corners-before-now.jpg). A rule
// written on 5 Oct 2026, `@supports (corner-shape: squircle) { … corner-shape: squircle }` on the lists, cards, sheets, buttons, pills, segmented
// switches and boxes, made them squarer wherever the browser can draw that corner (Chrome from the start; most likely his iPhone from its update:
// the iOS 27.2 simulator cannot draw it). Headless Chrome draws corner-shape: every corner reads round (fails on v391, where they read
// superellipse(2), Chrome's name for a squircle).
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");
const css = html.replace(/<style>[\s\S]*?<\/style>/g, (s) => s.replace(/\/\*[\s\S]*?\*\//g, ""));   // the whole page, the style block's comments out (only there: accept="image/*" in the markup opens no comment), any style="" and the scripts in it

test("v392: the page's styles ask for no squircle or superellipse corner anywhere (corner-shape is only ever round)", () => {
  const asks = [...css.matchAll(/corner(?:-[a-z]+)*-shape\s*:\s*([^;}]+)/g)].map((m) => m[1].trim());   // the shorthand and each corner's own (corner-top-left-shape, …)
  assert.ok(asks.length >= 1, "corner-shape: round is still written where a box keeps round corners on purpose (#ctxLift, the missed rows' disc)");
  assert.deepStrictEqual([...new Set(asks)], ["round"], "every corner-shape asked for is round (v391 and before: squircle on the lists, cards, sheets, buttons, pills and boxes)");
  assert.ok(!/@supports\s*\(\s*corner-shape/.test(css), "no rule waits for a browser that draws corner-shape");
  assert.ok(!/squircle|superellipse\((?!\s*1\s*\))/i.test(css), "no squircle or superellipse other than (1), round, anywhere in the styles");
  for (const f of ["sw.js", ...fs.readdirSync(path.join(here, "..", "app")).filter((n) => n.endsWith(".js")).map((n) => "app/" + n)]) {
    const src = fs.readFileSync(path.join(here, "..", f), "utf8");
    assert.ok(!/squircle|superellipse|corner(?:-[a-z]+)*-shape|corner[A-Z][a-zA-Z]*Shape|cornerShape/.test(src), f + " sets no corner shape from a script");
  }
});

test("v392: in a browser that draws corner-shape, every list, card, sheet, button, pill and box on a workout, the note sheet and a client's page is round", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "corners-v392-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
  assert.ok(!r.error, r.error);
  assert.strictEqual(r.supports, true, "this Chrome draws corner-shape, as a device showing the squarer corners must");
  let n = 0;
  for (const scene of ["workout", "noteSheet", "client"]) for (const [sel, kinds] of Object.entries(r[scene])) for (const [v, c] of Object.entries(kinds)) {
    n += c; assert.ok(v.split(" ").length === 5 && v.split(" ").every((w) => w === "round" || w === "superellipse(1)"), scene + ": " + c + " " + sel + " drawn " + v + " (the shorthand and its four corners; v391 and before: superellipse(2), a squircle)");
  }
  assert.ok(n > 40, "the boxes read (" + n + ")");
});
