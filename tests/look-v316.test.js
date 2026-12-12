// v316 (the owner's decisions of 18 Nov 2026 after the legal research; the approved pictures): both privacy policies linked from the sign-in,
// Create account and Settings (both views; the client's Settings note too), and Fiala in one window of a browser at a time: a second window
// shows Apple's empty state ("Fiala is open in another window", measured) and nothing of the account. The links were pinned as markup text and
// the empty state's look not at all. Here headless Chrome lays out the real pages and opens a second window (look-v316-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v316-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const both = (x, what) => {
  assert.ok(x && x.shown, what + ": the page"); const hrefs = x.links.map((l) => l.href);
  assert.ok(hrefs.includes("privacy.html") && hrefs.includes("health-privacy.html"), what + ": both policies (" + hrefs.join(", ") + ")");
  assert.ok(x.links.every((l) => l.status === 200 && l.box && l.box.w > 0), what + ": shown, and each opens its page");
};

test("v316: the sign-in and Create account show both privacy policies' links (Privacy Policy, Consumer Health Data Privacy Policy) above their main button, each opening its page", () => {
  assert.ok(!P.error, P.error);
  for (const [k, what] of [["signin", "Sign in"], ["signup", "Create account"]]) {
    const x = P[k]; both(x, what);
    assert.deepStrictEqual(x.links.map((l) => l.text), ["Privacy Policy", "Consumer Health Data Privacy Policy"], what);
    assert.ok(x.btn && x.links.every((l) => l.box.b <= x.btn.y + 0.5), what + ": above its main button");
  }
});

test("v316: Settings has both policies, in the coach's app and the client's (the client's also in the note about what she shares)", () => {
  assert.ok(!P.error, P.error);
  both(P.coachSettings, "the coach's Settings"); both(P.clientSettings, "the client's Settings"); both(P.clientPrivacy, "the client's Privacy page (v374: the note about what she shares moved there from Settings)");
  assert.ok(P.clientSettings.links.length >= 2 && P.clientPrivacy.links.length >= 2, "the client's: the card's two in Settings, the note's two on her Privacy page");
});

test("v316: a second window of the browser shows only the empty state: the glyph 59 by 48 in the chevron grey, centred; \"Fiala is open in another window\" 22 bold, centred, 17 under it; the grey line; Use here under it; nothing of the account's page", () => {
  assert.ok(!P.error, P.error); const s = P.second; assert.ok(s && s.opened && s.shown, JSON.stringify(s));
  assert.deepStrictEqual([s.glyph.box.w, s.glyph.box.h, s.glyph.color], [59, 48, s.chev]);
  const mid = s.vw / 2, cx = (b) => b.x + b.w / 2;
  for (const [n, b] of [["glyph", s.glyph.box], ["title", s.title.box], ["line", s.line.box], ["Use here", s.act.box]]) assert.ok(Math.abs(cx(b) - mid) <= 1, n + " centred");
  assert.deepStrictEqual([s.title.text, s.title.size, s.title.weight, s.title.align], ["Fiala is open in another window", "22px", "700", "center"]);
  assert.ok(Math.abs(s.title.box.y - s.glyph.box.b - 17) <= 1, "17 under the glyph");
  assert.ok(s.line.box.y >= s.title.box.b - 0.5 && s.line.color === s.line.grey, "the line under it, grey");
  assert.ok(s.act.text === "Use here" && s.act.box.y > s.line.box.b, "Use here under it");
  assert.deepStrictEqual(s.page, [false, false, false], "no page, no tab bar, no sheet");
});
