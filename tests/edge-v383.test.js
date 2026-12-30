// v383 (his report of 15 Dec 2026, "blurry top like .. that happens every once in a while"): the blur over the top bar, again. WebKit reads the
// strip under the clock by hit-testing one point, the middle of the screen 4 points under the strip, pointer-events (and so inert) ignored,
// and takes the first pinned box there (LocalFrameView::fixedContainerEdges); finding none it keeps the box it found last, and if that box has
// gone, nothing: the blur, until something pinned comes or goes again (Page::updateFixedContainerEdges). At z-index 6 #topEdge lay under every
// sheet, dim, menu and picture, which each became "the box found last"; and the Clients search made it see-through, so WebKit passed over it.
// Measured in Apple's web view on the iOS 27.2 simulator (the clock's strip an obscured inset, as the home-screen app has it): a menu opened and
// closed during the search left the blur for the rest of the search; a sheet closing under a menu at the top left it until the menu went. Now
// #topEdge is above everything and never see-through: the only box WebKit ever finds there. These guard it, in light and dark.
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...a) => JSON.parse(execFileSync(process.execPath, [path.join(here, "edge-v383-probe.mjs"), ...a], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const LOOKS = { light: run(), dark: run("dark") };
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8"), src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");

test("v383: whatever is up (the Clients search, a sheet, a menu at the top, a question, a touch and hold, the banner and its dim, the keyboard's bar, a picture, photo framing, the two questions, the swipe back's picture), #topEdge is the box on top at the point WebKit reads the strip from, and never see-through (light and dark)", () => {
  for (const [look, P] of Object.entries(LOOKS)) {
    assert.ok(!P.error, look + ": " + P.error);
    const states = Object.entries(P.states || {}); assert.ok(states.length >= 16, look + ": every state ran (" + states.length + ")");
    for (const [name, s] of states) {
      assert.ok(!s.error, look + ", " + name + ": " + s.error);
      assert.strictEqual(s.hit, "topEdge", look + ", " + name + ": the box on top at WebKit's point is " + s.hit);
      assert.strictEqual(s.opacity, 1, look + ", " + name + ": #topEdge seen whole (opacity " + s.opacity + ")");
      assert.ok(s.display !== "none" && s.visibility === "visible", look + ", " + name + ": #topEdge laid out and visible");
      assert.ok(s.width === s.innerWidth && s.height >= 16, look + ", " + name + ": as wide as the screen and 16 tall (" + s.width + " by " + s.height + ")");
    }
  }
});

test("v383: #topEdge's z-index is the highest there is, above every other rule's, and nothing in the page's CSS or the app's code hides it, moves it under or makes it see-through", () => {
  const te = /#topEdge \{[^}]*\}/.exec(html); assert.ok(te, "#topEdge's rule");
  assert.ok(te[0].includes("z-index: 2147483647;"), "#topEdge at the top of every stack");
  const others = [...html.replace(te[0], "").matchAll(/z-index:\s*(-?\d+)/g)].map((m) => Number(m[1]));
  assert.ok(others.length > 20 && others.every((z) => z < 2147483647), "every other z-index is below it (" + Math.max(...others) + ")");
  const css = (/<style>([\s\S]*?)<\/style>/.exec(html) || [])[1].replace(/\/\*[\s\S]*?\*\//g, "");
  const named = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].map((m) => m[1].trim()).filter((sel) => sel.includes("#topEdge"));
  assert.deepStrictEqual(named, ["#topEdge", "body.ow-on > :not(header):not(#oneWin):not(#topEdge):not(#edgeNudge):not(script)", "body.card-up #topEdge", "body.card-up.ask-up #topEdge"], "the only rules naming #topEdge: its own, the one that keeps it for a window that lost Fiala (the Clients search no longer names it), and (28 Dec 2026) its colour while a card is up on a phone, (29 Dec) and while a question stands over that card");
  assert.strictEqual((/body\.card-up #topEdge \{([^}]*)\}/.exec(css) || [])[1].trim(), "background-color: var(--surface-dim);", "a card up changes the strip's colour alone: the page's own, as dark as the page behind the card");
  assert.strictEqual((/body\.card-up\.ask-up #topEdge \{([^}]*)\}/.exec(css) || [])[1].trim(), "background-color: var(--surface-dim2);", "and a question over a card too: its colour alone, darkened once more");
  const code = src.split("\n").map((l) => l.replace(/\/\/.*$/, "").replace(/\/\*.*?\*\//g, "")).join("\n");
  assert.ok(!/["']topEdge["']/.test(code), "the app's code never touches #topEdge");
  for (const m of code.matchAll(/zIndex\s*=\s*["']?(\d+)/g)) assert.ok(Number(m[1]) < 2147483647, "an inline z-index stays under #topEdge: " + m[0]);
});
