// v353 (his report of 5 Dec 2026, a screenshot of her note sheet: "the buttons on top the x and the go to coaching is almost cut of ... Add slightly
// more padding so the buttons look centered .. make sure nothing else gets broken"; his OK after the picture Sheet-top-padding.jpg). The sheet's
// buttons sit 16 under its top; with no With | Only you switch under them (her sheet, and the gym's on either side) the chat scrolled right up
// against them. Measured in Chrome on the real page (made-up client), before and after: the scrolling part starts 16 under the buttons there;
// the first card and the chat at rest stay where they were (the card 18 under the buttons); his sheet with the switch does not change. v363: the buttons
// and the switch lie over the chat (#psTop, see-through as the preview's bar); the 16 is now the chat's own padding under them (bars-v363.test.js measures it).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");

test("v353: under the note sheet's buttons, 16 points before the chat when no switch is there; the first card where it was", () => {
  assert.ok(html.includes("  .ps-top.ps-top.noseg + .ps-body { padding-top: 76px;"), "16 under the buttons (16 + 44 + 16), only where the switch is hidden (v363: the chat's own padding under the see-through bar; v386: .noseg, kept by paintPosts, where :has(> .ps-seg[hidden]) stood: has-rules-v386.test.js)");
  assert.ok(html.includes("  .ps-top.ps-top.noseg + .ps-body > .ps-card:first-child { margin-top: 2px; }"), "the first card at rest 18 under the buttons, as before");
  assert.ok(html.includes(".ps-head { display: flex; align-items: center; gap: 12px; height: 44px; flex: none; }"), "the buttons' row: 44 tall");
  assert.ok(html.includes(".ps-top { position: absolute; top: 0; left: 0; right: 0; z-index: 2; min-height: 70px; padding: 16px 16px 0;"), "16 above the buttons (v363: the bar over the chat, as the preview's)");
  assert.ok(html.includes(".ps-card { background: var(--card); border-radius: 26px; padding: 14px 20px 16px; margin-top: 18px; }"), "a card elsewhere: 18 above it");
  const sheet = html.slice(html.indexOf('id="postSheet"'), html.indexOf('id="psBody"') + 20);
  assert.ok(/id="psTop"[^]*?class="ps-head"[^]*?id="psSeg"[^]*?<\/div>\s*<\/div>\s*<div class="ps-body" id="psBody"/.test(sheet), "the order the rules read: the top (the buttons' row, the switch), then the scrolling part");
  assert.ok(html.includes(".ps-seg[hidden] { display: none; }"), "the switch hidden takes no room");
});
