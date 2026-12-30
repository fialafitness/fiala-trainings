// His ask of 29 Dec 2026: "search the code for cards and delete buttons like this and all delete buttons you can find .... I want to move to consistency
// and deleting would be more like apple like the other picture accept the delete button would be all red ... my red". His picks after the pictures: "For
// buttons I love red on red", "Make sure you are using my red and not apples", and of two reds on red the lighter one, for all of them ("Why would you mix
// two reds on reds ? I like the one on the left more"). Until then nearly every place had a look of its own: red words in a list box, at its left or in its
// middle; a grey capsule with red words, across the page or small; red words by themselves; purple ones (his video that didn't send, Remove Goal); and
// Delete Client asked in the page itself, Delete | Keep. So: a button that deletes, wherever it stands, in his view and in the client's app, is one red on red, his Crimson, and asks in the one card in the middle
// of the screen (ask-card.test.js), whose Delete is that very red. Behind something that slides off it (a swipe, an extra set, an alternative's minus) it
// is his Crimson solid, with white. A menu's Delete stays red words with a trash. The real page in headless Chrome (delete-buttons-probe.mjs).
import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const probe = (o) => new Promise((done, no) => execFile(process.execPath, [path.join(here, "delete-buttons-probe.mjs"), JSON.stringify(o)], { encoding: "utf8", timeout: 480000, maxBuffer: 1 << 26 }, (e, out) => { try { done(JSON.parse(out.trim().split("\n").pop())); } catch (_) { no(e && e.killed ? new Error("the probe was stopped after 480 s (a Mac this busy?): " + JSON.stringify(o)) : e || new Error("no answer: " + out.slice(0, 300))); } }));
const HIS1 = ["workout", "template", "exercise", "client", "note", "kept", "package"], HIS2 = ["privacy", "birth", "link", "child", "childPrivacy", "lostChat"], HERS = ["lostCard", "goal", "myBirth", "myLost"], LISTED = ["workout", "template", "exercise", "client", "package", "privacy", "childPrivacy"], ALL = [...HIS1, ...HIS2, ...HERS], FEW = ["workout", "client", "package", "link", "lostChat", "goal", "myBirth"];
const RUNS = { dark1: { dark: true, scenes: HIS1 }, dark2: { dark: true, scenes: HIS2 }, dark3: { dark: true, scenes: HERS, swipes: true }, light1: { scenes: HIS1, none: true }, light2: { scenes: HIS2 }, light3: { scenes: HERS, swipes: true, pictures: true }, mac: { width: 1280, height: 800, touch: false, scenes: FEW }, small1: { width: 320, height: 568, root: 24, scenes: HIS1 }, small2: { width: 320, height: 568, root: 24, dark: true, scenes: [...HIS2, ...HERS] }, darkChosen: { theme: "dark", scenes: FEW }, lightChosen: { dark: true, theme: "light", scenes: FEW } };
let ran; const run = () => (ran ||= (async () => { const names = Object.keys(RUNS), out = {}, one = async () => { while (names.length) { const n = names.shift(); out[n] = await probe(RUNS[n]).catch((dead) => ({ dead })); } }; await Promise.all([one(), one(), one()]); return out; })());   // (three at a time, made once, by the first test that asks: a probe that dies fails the tests that read it, never the others)
const win = async (n) => { const got = (await run())[n]; if (got.dead) throw got.dead; assert.deepStrictEqual([got.error, got.errors], [undefined, []], n + ": no error on the page"); return got; };
const RED = { dark: ["rgb(232, 115, 126)", "rgba(224, 100, 112, 0.24)"], light: ["rgb(166, 58, 70)", "rgba(166, 58, 70, 0.16)"] }, CRIMSON = "rgb(200, 70, 83)", WHITE = "rgb(255, 255, 255)";
const looks = async (names, look) => { const out = []; for (const n of names) for (const [k, s] of Object.entries((await win(n)).scenes)) { assert.ok(!s.error, n + ", " + k + ": " + s.error); s.got.forEach((b, i) => out.push({ at: n + ", " + k + (s.got.length > 1 ? " " + (i + 1) : ""), k, i, b, s, red: RED[look] })); } return out; };
const GROUPS = [[["dark1", "dark2", "dark3"], "dark"], [["light1", "light2", "light3"], "light"], [["mac"], "light"], [["darkChosen"], "dark"], [["lightChosen"], "light"]];

test("every button that deletes, on a page, in a card or in a chat, in his view and in the client's, is the one red on red, his: the same words' red, the same see-through red under them, the same weight, a capsule with its words in the middle, whole, 44 points high at least; dark and light, a phone and a Mac, and by the look chosen in Settings", async () => {
  const seen = new Set(); for (const [names, look] of GROUPS) for (const { at, k, i, b, s, red } of await looks(names, look)) {
    assert.ok(b, at + ": it is there"); seen.add(k); assert.deepStrictEqual([b.ink, b.fill, b.red], [...red, red], at + ": his red on red");
    assert.deepStrictEqual([b.weight, b.round, b.off, b.line, b.shadow, b.dim, b.whole, b.row, b.hit], ["500", true, 0, "0px", "none", "1", true, true, true], at + ": " + JSON.stringify(b)); assert.ok(b.h >= 44, at + ": " + b.h + " high"); assert.strictEqual(b.press, names[0] === "mac" ? "0.6" : "0.7", at + ": it shows a press as the grey buttons do");
    if (s.look === "wide") { assert.strictEqual(b.size, "17px", at); assert.ok(b.w >= 328 && b.h <= 51, at + ": across the page or its card, " + b.w + " by " + b.h);
      assert.deepStrictEqual(b.sides, LISTED.includes(k) ? [0, 0] : null, at + ": as wide as the boxes over it"); assert.ok(b.under === null ? !["privacy, 1", "privacy, 2"].includes(k + ", " + (i + 1)) : b.under >= 20, at + ": air under it, " + b.under); } else assert.deepStrictEqual([b.size, b.h], ["14px", 44], at + ": beside words or other buttons");
    assert.deepStrictEqual(b.all, k === "link" ? ["Remove", "Delete Workout"] : SAYS[k].map(([w]) => w), at + ": no other in sight there (the three of a client's Privacy page, left on a child's who had agreed and shared it all)");
    if (names[0] !== "mac" && /^lost/.test(k)) assert.deepStrictEqual(b.cap, [10, 0], at + ": under the words that say why it wasn't sent, at their right end, never squeezing them");
  }
  assert.deepStrictEqual([...seen].sort(), [...ALL].sort(), "every place looked at");
});

const GOES = "It can’t be brought back.", KID = { title: "Delete Mia Smith?", text: "All of Mia’s workouts are deleted too. They can’t be brought back.", yes: "Delete Client" }, VIDEO = { title: "Delete this video?", text: GOES, yes: "Delete" };
const SAYS = {                                                        // the button's words, and what it asks
  workout: [["Delete Workout", { title: "Delete this workout?", text: "Everything logged on it is deleted too. " + GOES, yes: "Delete" }]],
  template: [["Delete Template", { title: "Delete this template?", text: GOES + " Workouts already made from it stay.", yes: "Delete" }]],   // (its page said "Delete workout", over the same question: check round 4 of 30 Dec 2026)
  exercise: [["Delete Exercise", { title: "Delete “Barbell Overhead Press” from the database?", text: "Its video goes with it. Workouts that use it keep the name.", yes: "Delete" }]],
  client: [["Delete Client", { title: "Delete Jane Smith?", text: "All of Jane’s workouts are deleted too. They can’t be brought back.", yes: "Delete Client" }]],
  note: [["Delete Note", { title: "Delete this note?", text: GOES, yes: "Delete" }]], kept: [["Delete Note", { title: "Delete this note?", text: GOES, yes: "Delete" }]],
  package: [["Delete Package", { title: "Delete “In-home 10”?", text: GOES + " Clients already on it keep their package.", yes: "Delete" }]],
  privacy: [["Delete Health Details", { title: "Delete Jane’s health details?", text: "Use this when Jane, or a parent or guardian, asks you to. They’re deleted, with the date of birth saved with them, and stored again only after a new agreement, in the app or on a paper form.", yes: "Delete" }],
    ["Stop Sharing in an Emergency", { title: "Stop Sharing in an Emergency?", text: "Use this when Jane, or a parent or guardian, asks you to. Jane can allow it again in Settings → Privacy.", yes: "Stop Sharing" }],
    ["Stop Sharing Time Zone", { title: "Stop sharing Jane’s time zone?", text: "Use this when Jane asks you to. The saved time zone is deleted, and Jane can share it again in Settings → Privacy.", yes: "Stop Sharing" }]],
  birth: [["Delete Date of Birth", { title: "Delete Date of Birth?", text: "Jane’s date of birth is deleted. You can enter it again at any time.", yes: "Delete" }]], myBirth: [["Delete Date of Birth", { title: "Delete Date of Birth?", text: "Your date of birth is deleted. You can enter it again at any time.", yes: "Delete" }]],
  link: [["Remove", { title: "Remove the video for Barbell Overhead Press?", text: "Every workout with this exercise loses it.", yes: "Remove" }]], child: [["Delete Client", KID]], childPrivacy: [["Delete Client", KID]],
  lostChat: [["Delete", VIDEO]], lostCard: [["Delete", VIDEO]], myLost: [["Delete", VIDEO]], goal: [["Remove Goal", undefined]],   // (a goal is set again with one tap: no question)
};
test("each asks first, in the one card in the middle of the screen, its red button the very red of the one tapped; answered Cancel, everything is as it was", async () => {
  for (const [names, look] of GROUPS) for (const { at, k, i, b, red } of await looks(names, look)) {
    const [words, q] = SAYS[k][i]; assert.strictEqual(b.words, words, at); if (!q) { assert.strictEqual(b.ask, undefined, at); continue; }
    assert.deepStrictEqual(b.ask, { ...q, ink: red[0], fill: red[1], weight: "500", no: "Cancel", mid: true, inside: true, reach: ["askYes", "askNo"], place: "askNo", at: [0, 0] }, at + ": its question, both its buttons under a finger, Cancel ready for Return"); assert.strictEqual(b.stays, true, at + ": Cancel, tapped");
  }
});

test("a picture of his that didn't send is asked about as a picture, in the note card and in the chat (it was \"this video\": check round 3 of 30 Dec 2026)", async () => {
  assert.deepStrictEqual((await win("light3")).pictures, { card: "Delete this picture?", chat: "Delete this picture?" });
});

test("on the smallest phone at the largest Text Size each is whole, with whatever stands beside it inside its card (Save, Remove and Cancel under a video link had run off it), and its question whole on the screen, both buttons under a finger", async () => {
  const seen = new Set(); for (const { at, k, b } of await looks(["small1", "small2"], "light")) { assert.ok(b, at); seen.add(k); assert.deepStrictEqual([b.whole, b.row, b.hit, b.off, b.h >= 44], [true, true, true, 0, true], at + ": " + JSON.stringify(b)); if (k !== "goal") assert.deepStrictEqual([b.ask.inside, b.ask.reach, b.stays], [true, ["askYes", "askNo"], true], at + ": its question"); }
  assert.deepStrictEqual([...seen].sort(), [...ALL].sort(), "every place looked at");
});

test("where there is nothing yet to delete, or to stop, no red button stands: the Privacy page of a client never asked, or who said no to it all; a new package's card", async () => {
  assert.deepStrictEqual((await win("light1")).none, { "nothing shared": ["vPrivacy", []], "said no": ["vPrivacy", []], "a new package": ["Sessions", []], "a new package of weeks": ["Time", []] });
});

test("behind something that slides off it the red is solid, his Crimson with a white trash, the same in the dark and in the light, and never seen before the swipe: a note, a template, an exercise in Reorder, a set she added; an alternative's red minus and the Delete it brings are that Crimson too", async () => {
  for (const n of ["dark3", "light3"]) { const got = await win(n);
    assert.deepStrictEqual(got.swipes, Object.fromEntries(["note", "template", "order", "extra"].map((k) => [k, { before: [], red: [[CRIMSON, WHITE, true]] }])), n);
    const { minus, dot, del } = got.alts; assert.deepStrictEqual([minus, dot, del.words, del.ink, del.fill, del.weight, del.round, del.off], [CRIMSON, [CRIMSON, "none"], "Delete", WHITE, CRIMSON, "500", true, 0], n + ": Alternatives");
  }
});

const css = html.slice(html.indexOf("<style>"), html.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, ""), rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1].trim().replace(/\s+/g, " "), m[2].trim()]);
test("one place says how a delete button looks: one rule gives the red on red, four give the solid Crimson, and no rule of a page or a card of its own changes a delete button's colours or its weight", () => {
  const uses = (v) => rules.filter(([, b]) => b.includes("var(" + v + ")")).map(([s]) => s).sort();
  assert.deepStrictEqual([uses("--danger-soft"), uses("--danger-ink")], [["#askSheet.mid .btn.danger", ".btn.danger, .btn.danger.wide"], [".btn.danger, .btn.danger.wide"]]);   // (the question's: the same red, on a solid ground of its own under a card that lets the page through: ask-card.test.js)
  assert.deepStrictEqual(uses("--danger-fill"), [".alt-sheet .alt-minus", ".alt-sheet .list button.alt-del", ".sum-del", ".swipe-act.sa-del .sa-cap"]);
  const mine = /\.btn\.danger|#(delTraining|exDelete|delClient|noteDel|keptDel|pkDel|childDelBtn|childCardBtn|cardHealthDel|cardShareStop|cardZoneStop|goalOff|askYes)\b|\.(hd-del|ps-del|vid-remove)\b/;
  assert.deepStrictEqual(rules.filter(([s, b]) => mine.test(s) && /(^|[;\s])(background|color|font-weight|box-shadow|border)(-[a-z]+)?\s*:/.test(b)).map(([s]) => s), [".btn.danger, .btn.danger.wide", "#askSheet.mid .btn.danger"]);
  for (const old of ["#c0392b", "--pop-btn", ".danger-row", ".btn.tint.danger"]) assert.ok(!css.includes(old), old + " is gone");
  const reds = []; for (const [, name, value] of css.matchAll(/([\w-]+)\s*:\s*([^{};]+)/g)) for (const m of value.matchAll(/#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/gi)) {
    const x = m[1] && (m[1].length < 5 ? m[1].replace(/./g, "$&$&") : m[1]), [r, g, b] = x ? [0, 2, 4].map((k) => parseInt(x.slice(k, k + 2), 16)) : m.slice(2).map(Number); if (r - Math.max(g, b) > 40 && Math.abs(g - b) / (r - Math.min(g, b)) < 0.3) reds.push(name); }
  assert.deepStrictEqual([...new Set(reds)].sort(), ["--danger", "--danger-fill", "--danger-ink", "--danger-soft"], "no other red anywhere in the page's CSS (a brown or an amber is none)");
  const values = [...css.matchAll(/([\w-]+)\s*:\s*([^{};]+)/g)], other = /\b(hsla?|hwb|lab|lch|oklab|oklch|color)\(|\brgba?\(\s*[\d.]+%|(?<![\w-])(red|darkred|crimson|firebrick|indianred|maroon|tomato|orangered|brown|coral|lightcoral|(light|dark)?salmon|(deep|hot)pink|(medium|pale)violetred)(?![\w-])/i;
  assert.deepStrictEqual(values.filter(([, , v]) => other.test(v) || /\brgba?\((?!\s*[\d.]+[\s,]+[\d.]+[\s,]+[\d.]+\s*[,/)])/i.test(v)).map((m) => m[0].slice(0, 80)), [], "a colour is written as a hex or rgb() in plain numbers, so the look above sees every one: none by its name, none in hsl() or the like");
  const rest = html.replace(/<style>[\s\S]*?<\/style>/g, ""), out = []; for (const t of [rest, src]) for (const m of t.matchAll(/(?<!&)#([0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/gi)) { const x = m[1] && (m[1].length < 5 ? m[1].replace(/./g, "$&$&") : m[1]), [r, g, b] = x ? [0, 2, 4].map((k) => parseInt(x.slice(k, k + 2), 16)) : m.slice(2).map(Number); if (r - Math.max(g, b) > 40 && Math.abs(g - b) / (r - Math.min(g, b)) < 0.3) out.push(t.slice(Math.max(0, m.index - 50), m.index + 20)); }
  const worn = [...(rest + src).matchAll(/\b(?:style|fill|stroke|stop-color|color)=\\?(["'])((?:(?!\1)[^\\])*)/g)].map((m) => m[2]), given = [...src.matchAll(/\.style(?:\.\w+|\[[^\]]+\])\s*=\s*((?:"[^"]*"|'[^']*'|`[^`]*`|[^;"'`])*);|\.setProperty\(((?:"[^"]*"|'[^']*'|`[^`]*`|[^;"'`])*);/g)].flatMap((m) => (m[1] || m[2]).match(/"[^"]*"|'[^']*'|`[^`]*`/g) || []); assert.ok(worn.length >= 40 && given.length >= 20, worn.length + ", " + given.length);
  assert.deepStrictEqual([out, [...worn, ...given].filter((v) => other.test(v))], [[], []], "and none outside it: in the markup, or put on by main.js (an attribute, its style, a property)");
});

test("a new button that deletes gets the look by itself or this fails: every one in the page's markup and every one main.js makes says Delete, Remove or Stop sharing as a .btn.danger; the only others are a menu's rows, Remove Time under its wheel, Select's trash and the four over a swipe or a minus", () => {
  const grey = (c) => !/\bbtn danger\b/.test(c) || /"btn\b(?! danger)/.test(c);   // (or red only sometimes: one of two)
  const plain = (s) => s.replace(/<[^>]+>/g, "").replace(/\$\{[^}]*\}/g, "").replace(/["'`]\s*\+[^"'`]*\+\s*["'`]/g, "").trim(), says = /^(Delete|Remove|Stop [Ss]haring|Erase)\b/;
  const tags = (t) => [...t.matchAll(/<(\w+)\b([^>]*)>/g)].filter(([, tag, at]) => tag === "button" || /\brole="button"|\bclass="(?:[^"]* )?btn\b/.test(at)).map((m) => { const from = m.index + m[0].length, to = t.indexOf("</" + m[1] + ">", from); return [plain(t.slice(from, Math.max(from, to))), (/\bclass="([^"]*)"/.exec(m[2]) || [0, ""])[1]]; }).filter(([w]) => says.test(w));   // (whatever stands in the tag before its class, and an icon before the words)
  const marked = tags(html.replace(/<!--[\s\S]*?-->/g, "")); assert.ok(marked.length >= 12, "in the markup: " + marked.length);
  assert.deepStrictEqual(marked.filter(([, c]) => !/\bbtn danger\b/.test(c)), []);
  const made = [...src.matchAll(/(\w+)\.(?:textContent|innerHTML) = "([^"]*)"/g)].filter((m) => says.test(plain(m[2]))).map((m) => [plain(m[2]), ([...src.slice(Math.max(0, m.index - 600), m.index).matchAll(/(\w+)\.className = "([^"]*)"/g)].filter((c) => c[1] === m[1]).pop() || [0, 0, "no class"])[2]]); assert.ok(made.length >= 7, "made by main.js: " + JSON.stringify(made));
  assert.deepStrictEqual(made.filter(([, c]) => !/\bbtn danger\b/.test(c)), [["Delete", "del"], ["Remove Time", "tp-del"]]);   // (.del: under the card's own note box, which nobody sees since v346)
  const inline = tags(src.replace(/\\"/g, '"')); assert.deepStrictEqual(inline.filter(([, c]) => !/\bbtn danger\b/.test(c)), []); assert.ok(inline.length >= 1, "in its templates: " + JSON.stringify(inline));
  assert.ok(!/<input\b[^>]*\btype=\\?["'](?:button|submit|reset)/.test(html + src), "a button is a <button>"); const taken = [...src.matchAll(/\w+\.classList\.\w+\([^)]*["'`]danger["'`][^)]*\)/g)].map((m) => m[0]); assert.deepStrictEqual(taken, ['y.classList.toggle("danger", red)'], "the look is given or taken away afterwards in one place alone, the question's own button");
  const js = src.replace(/(\.className = )(['`])([^'"`]*)\2/g, '$1"$3"'), alone = (s) => { s = s.replace(/"[^"]*"|'[^']*'|`[^`]*`/g, ""); while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, ""); return !/[,};]/.test(s); };   // (a class in any quotes; and whether a word still belongs to the name before it: nothing ended in between)
  const free = [], put = [...js.matchAll(/(["'`])\s*(?:<[^<>]*>\s*|\$\{[^{}]*\}\s*)*((?:Delete|Remove|Stop [Ss]haring|Erase)\b[^"'`]*)\1/g)].map((m) => { const at = js.slice(Math.max(0, m.index - 600), m.index), line = at.slice(at.lastIndexOf("\n") + 1); if (/(^|\s)\/\/ /.test(line.replace(/"[^"]*"/g, "")) || line.lastIndexOf("/*") > line.lastIndexOf("*/")) return null;   // and the words put in any other way (one of two, by mk() or append(), in any quotes): what stands nearest before them says whether they go into an element
    const k = [...at.matchAll(/(\w+)\.(?:textContent|innerText|innerHTML) = |\bmk\("button", (?:"([^"]*)"|null), |(\w+)\.(?:append|prepend|replaceChildren|before|after)\(|\b(?:title|text|yes|label|btn): |"aria-label"|;/g)].pop(); if (!k || k[0] === ";" || (/: $/.test(k[0]) && !alone(at.slice(k.index + k[0].length)))) { if (!/\.key === $/.test(at)) free.push(m[2]); return null; } if (!/^\w+\.|^mk/.test(k[0])) return null;
    const el = k[1] || k[3], says = (t) => [...t.matchAll(/(\w+)\.className = ("[^"]*"|(?:"[^"]*"|[^;"])*);/g)].filter((c) => c[1] === el).map((c) => c[2].replace(/^"([^"]*)"$/, "$1")), then = el ? says(js.slice(m.index, m.index + 300)).find(grey) : null; return [m[2], then || (el ? says(at).pop() || "no class" : k[2] || "no class")]; }).filter(Boolean);   // (the class it is given last: one changed just after the words counts)
  assert.deepStrictEqual(put.filter(([, c]) => grey(c)), [["Delete", "alt-del"], ["Delete", "del"], ["Remove Time", "tp-del"]], "put into an element: " + JSON.stringify(put)); assert.ok(put.length >= 8, "seen: " + put.length);
  assert.deepStrictEqual(free, ["Delete", "Delete", "Delete", "Delete", "Delete Template", "Delete Workout", "Remove a set"], "words that go another way, each looked at by eye: the question's own word unless it is given one, a menu's row on a message, a swipe's Delete (twice), the foot of a workout's page (its button is in the markup, .btn.danger), the stepper's minus. A new one here is a button whose words stood in a variable first: it needs btn danger, then its words in this list");
});
