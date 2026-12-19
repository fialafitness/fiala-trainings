// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"): in WebKit (Safari, the iPhone's home-screen app), ten of
// the page's rules made every change of a hidden attribute cost a walk of the whole document: those with a :has() on an element OTHER than the
// one they style (body:has(> #inboxSheet:not([hidden])) #ctxDim; .ps-top:has(> .ps-seg[hidden]) + .ps-body; …). Measured in Safari on the iOS
// 27.2 simulator with the made-up coach's pages and 16,236 elements in the document (as after a long day's use; pages drawn earlier stay in
// it, hidden): one change on a child of the page (a sheet, the dim, #edgeNudge every 2 seconds and four times after every touch) 11.03 ms, one
// deep in a page (some twenty at every change of page) 6.22 ms; without the ten, 0.10 and 0.20 ms. So every tap took longer the longer the
// app had been open, and a relaunch made it quick again. Chrome's engine has no such walk, so no test here can time it: this file keeps the
// ten out (the list of :has() rules allowed, each measured free the same way), and checks in headless Chrome that what replaced them styles
// every state as before (has-rules-v386-probe.mjs; its numbers are the same on v385, where the old rules gave them).
// A NEW :has() rule: measure it in Safari first (time `el.hidden = !el.hidden` on a page of some 15,000 elements, with the rule and without),
// then add it to ALLOWED. One that sits on an element other than the one it styles, with [hidden] or a class that changes often inside it, walks.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), main = fs.readFileSync(path.join(root, "app", "main.js"), "utf8");
const css = html.slice(html.indexOf("<style>") + 7, html.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, "");   // the rules, without their notes
const selectors = []; { const re = /([^{}]+)\{[^{}]*\}/g; let m; const body = css.replace(/@media[^{]+\{/g, (x) => x.replace("{", "\u0001")); while ((m = re.exec(body))) { const sel = m[1].replace(/^[\s\S]*\u0001/, "").trim(); if (sel.includes(":has(")) selectors.push(sel.replace(/\s+/g, " ")); } }
const ALLOWED = [
  ".ps-pick:not(.tapped):has(select:focus-visible)",
  ".pc-field:has(> .pc-chip:not([hidden]))",
  "#ctxLift:has(> .th-b, > .vthumb, > .vgone)",
  "body:not(.client) .ex-icons:not(:has(button:not([hidden])))",
  ".block.peek .group.multi:has(> .card-foot[hidden])",
  "body.client .row .top:has(.name.has-sub) input.label",
  ".tracker:has(> .tr-count)",
  ".list button:has(> .avatar)",
  ".bar:has(> .bar-pill:not([hidden])) > #status",
  ".bar > .bar-home:has(~ .view-seg:not([hidden]))",
  ".bar:has(> #barMsg:not([hidden])) > .bar-home:has(~ .view-seg:not([hidden]))",
  ".bar > .bar-home:has(~ .view-seg:not([hidden]))",
  ".bar:has(> #status.err:not(:empty)) > .bar-home:has(~ .view-seg:not([hidden]))",
  ".list:has(> li.swipe-row.swiped), .card-head:has(+ .list > li.swipe-row.swiped)",
  ".hq-tray:has(> .hq-field) .hq-policy svg",
  ".hq-tray:has(> .hq-field) .hq-policy",
  ".bar:has(> #noteSave:not([hidden])):has(> #barMsg:not([hidden])) > #barThread:not([hidden])",
  ".bar:has(> #noteSave:not([hidden])):has(> #barMsg:not([hidden])) > .bar-home:not([hidden]) ~ #barThread:not([hidden])",
];

test("v386: the page's :has() rules are the eighteen measured free in Safari, and none of the ten that walked the document at every hidden change", () => {
  assert.deepStrictEqual([...selectors].sort(), [...ALLOWED].sort(), "a new :has() rule is measured in Safari before it is allowed here (see this file's top)");
  for (const gone of ["body:has(", ".ps-top:has(", ".pc-field:has(> .pc-chip:not([hidden])) textarea", ":has(> #barMsg:not([hidden])) > #barThread:not([hidden]) > *"]) assert.ok(!css.includes(gone), gone + " is gone");
});

test("v386: what replaced them, at the weight each had: a class main.js keeps, a following-sibling rule, or no condition", () => {
  for (const rule of [
    "  body.ib-up:not(#_) #ctxDim, body.ib-up:not(#_) #ctxLift, body.ib-up:not(#_) #whenBg { z-index: 61; }",
    "  body.ib-up:not(#_) #ctxLift { background: var(--pv-card); }",
    "  .ps-top.ps-top.noseg + .ps-body { padding-top: 76px; scroll-padding-top: 70px; }",
    "  .ps-top.ps-top.noseg + .ps-body > .ps-card:first-child { margin-top: 2px; }",
    "  .pc-field > .pc-chip:not([hidden]) ~ textarea { flex: 1 1 0; width: 0; }",
    "  body.ps-up:not(#_) #ctxLift > .th-b.own { background: var(--pv-bg); }",
    "  body > #msgBanner.open:not([hidden]) ~ #whenBg { z-index: 66; }",
    "  body.ps-up:not(#_) #ctxDim, body.ps-up:not(#_) #ctxLift, body.ps-up:not(#_) #whenBg { z-index: 61; }",
    "  body.nc-up:not(#_) #pickSheet { z-index: 62; }",
    "  #barThread > * { grid-column: 2; }",
  ]) assert.ok(html.includes(rule), rule.trim());
  assert.ok(html.includes('<div class="ps-top noseg" id="psTop">'), "the note sheet's top starts with no switch, as #psSeg starts hidden");
  assert.ok(/<div id="msgBanner"[\s\S]*<div id="whenBg"/.test(html), "the menu's layer follows the banner in the page (the sibling rule needs it)");
  assert.ok(/<div class="pc-field"><div class="pc-chip" id="pcChip" hidden><\/div><textarea id="pcText"/.test(html) && /<div class="pc-field"><div class="pc-chip" id="psChip" hidden><\/div><textarea id="psChatText"/.test(html), "each answer box follows its chip in its field");
  assert.ok(!/id="_"/.test(html), "no element is #_");
});

test("v386: main.js says which of the three sheets is up wherever it shows or hides one, and the note sheet's top says when it has no switch", () => {
  assert.ok(main.includes('const UP_MARKS = [["inboxSheet", "ib-up"], ["postSheet", "ps-up"], ["ncSheet", "nc-up"]];'));
  for (const id of ["inboxSheet", "postSheet", "ncSheet"]) {
    const sets = main.match(new RegExp('\\$\\("' + id + '"\\)\\.hidden = (true|false);', "g")) || [];
    assert.ok(sets.length >= 2, id + " is shown and hidden");
    const marked = main.match(new RegExp('\\$\\("' + id + '"\\)\\.hidden = (true|false);( psShown = (true|false);)? upMarks\\(\\);', "g")) || [];
    assert.strictEqual(marked.length, sets.length, "every change of #" + id + "'s hidden is followed by upMarks()");
  }
  assert.ok(main.includes('$("psSeg").hidden = S.clientMode || isGym(t); $("psTop").classList.toggle("noseg", !!$("psSeg").hidden);'));
  assert.strictEqual((main.match(/\$\("psSeg"\)\.hidden = /g) || []).length, 1, "the switch is hidden in one place only");
});

for (const dark of [false, true]) {
  test("v386: every state those rules style, as the browser computes it (" + (dark ? "dark" : "light") + "): the same as v385 gave", () => {
    const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "has-rules-v386-probe.mjs"), dark ? "dark" : "light"], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
    assert.ok(!r.error, r.error);
    assert.deepStrictEqual(r.base, { z: ["55", "55", "55", "60"], marks: [] }, "nothing up: the menus' layers under the sheets");
    assert.strictEqual(r.inbox.up, true); assert.deepStrictEqual(r.inbox.z, ["61", "61", "61"], "Notifications up: a held row, its dim and its menu lift over the sheet");
    assert.strictEqual(r.inbox.lift, r.inbox.card, "the lifted row on the sheet's card colour"); assert.deepStrictEqual(r.inbox.marks, ["ib-up"]);
    assert.deepStrictEqual(r.inbox.after.z, ["55", "55", "55"]); assert.deepStrictEqual(r.inbox.after.marks, []); assert.strictEqual(r.inbox.after.lift, r.inbox.after.plain, "closed: the page's card colour again");
    assert.deepStrictEqual({ up: r.newClient.up, pick: r.newClient.pick, marks: r.newClient.marks, after: r.newClient.after }, { up: true, pick: "62", marks: ["nc-up"], after: { pick: "60", marks: [] } }, "New Client up: the parent's list over it");
    assert.deepStrictEqual(r.banner, { closed: "55", shut: "55", open: "66", hid: "55" }, "a link's menu over the opened message, only while it is open and shown");
    assert.deepStrictEqual({ seg: r.noteHis.seg, noseg: r.noteHis.noseg, pad: r.noteHis.pad, firstCard: r.noteHis.firstCard }, { seg: true, noseg: false, pad: "112px", firstCard: "18px" }, "his note sheet, with the switch");
    assert.deepStrictEqual({ seg: r.noteHers.seg, noseg: r.noteHers.noseg, pad: r.noteHers.pad, scrollPad: r.noteHers.scrollPad, firstCard: r.noteHers.firstCard }, { seg: false, noseg: true, pad: "76px", scrollPad: "70px", firstCard: "2px" }, "hers, with none: 16 under the buttons");
    for (const s of [r.noteHis, r.noteHers]) { assert.strictEqual(s.up, true); assert.deepStrictEqual(s.z, ["61", "61", "61"], "the note sheet up: a held message lifts over it"); assert.strictEqual(s.own, s.pv, "his Only you note's copy on the sheet's ground"); assert.deepStrictEqual(s.marks, ["ps-up"]); assert.deepStrictEqual(s.after.z, ["55", "55", "55"]); assert.strictEqual(s.after.own, s.after.surface, "closed: on the page's ground"); assert.deepStrictEqual(s.after.marks, []); }
    for (const c of ["pcChip", "psChip"]) assert.deepStrictEqual(r.chip[c], { off: "1 1 auto 100% nowrap", on: "1 1 0px 0px wrap" }, c + ": a video waiting in the box: its picture over the words");
    assert.deepStrictEqual(r.pill.alone, { disp: "flex", col: ["2", "2"], same: true }, "the pill alone: no grid, and the words stand where they stood without the rule");
    for (const k of ["home", "note", "noteHome"]) { assert.strictEqual(r.pill[k].disp, "grid", k); assert.deepStrictEqual(r.pill[k].col, ["2", "2"], k + ": the words in the middle column"); }
  });
}
