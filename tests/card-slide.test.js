// His question of 28 Dec 2026, his cards as high as Apple's by then: "Are you sure it's working exactly like apples ? All sliding to close and everything?"
// They were not: a card closed by its cross, its button or a tap beside it was gone at once, and opening it rose only its last 28 points. His answer:
// "Build it exactly like Apple on every card". Asked of iOS 27.2's own cards, frame by frame: a card slides up from under the screen's foot and, however it
// is closed, all the way down again, both ways on one spring (critically damped, 18.2 a second, from rest), the page's dim in step with it, half a second in
// all; the keyboard leaves as a pull on the card's words begins, and stays while its bar is pulled. (A card over a card: sheet-height.test.js.)
// Every card of card-list.js that slides (all but the question in the middle of the screen, 29 Dec 2026: ask-card.test.js), so a new one is tried here too. What is done to each: card-slide-probe.mjs, in parts side by side, each a process of its own.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { CARDS } from "./card-list.js";
const probe = (o) => new Promise((done, no) => execFile(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "card-slide-probe.mjs"), JSON.stringify(o)], { encoding: "utf8", timeout: 480000, maxBuffer: 1 << 26 }, (e, out) => { try { done(JSON.parse(out.trim().split("\n").pop())); } catch (_) { no(e && e.killed ? new Error("the probe was stopped after 480 s (a Mac this busy?): " + JSON.stringify(o)) : e || new Error("no answer: " + out.slice(0, 300))); } }));
const SLIDES = CARDS.filter((c) => !c.mid), WIDE = ["preview", "text", "rename", "new-client", "copy-who", "inbox", "health"], once = (fn) => { let got; return () => (got ||= fn()); };
const phone = once(async () => { const r = await Promise.all([["shut", "pace", "deaf", "strip", "all"], ["keys", "mains", "answered", "place", "held", "away"], ["layers", "pulled", "finger", "two", "wheel", "front"], ["posted", "lift", "typed", "turns", "popped", "menu", "grows", "quick", "sent", "swap", "busy", "cut", "follow", "lower", "twice", "lit", "early"]].map((scenes, k) => probe({ part: [k, 4], scenes }))); for (const x of r) assert.ok(!x.error, x.error); return { cards: Object.assign({}, ...r.map((x) => x.cards)), scenes: Object.assign({}, ...r.map((x) => x.scenes)), errors: r.flatMap((x) => x.errors) }; });
const calm = once(async () => { const r = await Promise.all([0, 1].map((k) => probe({ part: [k, 2], calm: true, cards: false, scenes: k ? ["still"] : ["still", "calmly"] }))); for (const x of r) assert.ok(!x.error, x.error); return { still: Object.assign({}, ...r.map((x) => x.scenes.still)), pull: r[0].scenes.calmly, errors: r.flatMap((x) => x.errors) }; });
const again = once(async () => { const r = await Promise.all([0, 1, 2].map((k) => probe({ part: [k, 3], cards: false, scenes: ["again"] }))); for (const x of r) assert.ok(!x.error, x.error); return { again: Object.assign({}, ...r.map((x) => x.scenes.again)), errors: r.flatMap((x) => x.errors) }; });
const inside = once(async () => { const r = await Promise.all([["kept", "priced", "side"], ["roomy"], ["flung"], ["late"]].map((scenes) => probe({ cards: false, scenes }))); for (const x of r) assert.ok(!x.error, x.error); return { ...Object.assign({}, ...r.map((x) => x.scenes)), errors: r.flatMap((x) => x.errors) }; });
const given = once(async () => { const r = await Promise.all([{ part: [0, 3] }, { part: [1, 3] }, { part: [2, 3] }, { width: 820, height: 1180, dark: false, only: ["text", "new-client"] }].map((o) => probe({ ...o, cards: false, scenes: ["gives"] }))); for (const x of r) assert.ok(!x.error, x.error); return { phone: Object.assign({}, ...r.slice(0, 3).map((x) => x.scenes.gives)), ipad: r[3].scenes.gives, errors: r.flatMap((x) => x.errors) }; });
const wide = once(async () => { const r = await Promise.all([{ width: 1280, height: 800 }, { width: 820, height: 1180, dark: false }].map((o) => probe({ ...o, only: WIDE }))); for (const x of r) assert.ok(!x.error, x.error); return r; });
const T = [0, 65, 130, 200, 300, 499.9], left = (ms) => { const x = 18.2 * ms / 1000; return (1 + x) * Math.exp(-x); };   // Apple's spring: how much of the way is left
const CLEAN = ["", "", "", false, 0];                                  // nothing of it on the card: no mark, no style, in reach of nothing and drawn nowhere
const isNear = (a, b, by, why) => assert.ok(Math.abs(a - b) <= by, why + ": " + a + ", Apple's " + +b.toFixed(2));
// one slide against Apple's: from its place (rest) to under the foot (way), at each moment; up: the other way round; dim: the page's dim with it, or none of its own (a card that comes over another)
const slide = (n, s, { rest, way, up, dim = true }) => {
  assert.ok(s, n + ": it slides"); assert.deepStrictEqual([s.parts, s.starts, s.ms], [dim ? 2 : 1, 1, [500]], n + ": the card" + (dim ? " and the page's dim" : "") + ", begun in one and the same moment, half a second");
  T.forEach((ms, k) => { const far = up ? left(ms) : 1 - left(ms); isNear(s.at[k][0], rest + way * (ms > 499 ? +!up : far), way * 1.4 / 812 + 0.8, n + " at " + ms + " ms"); if (dim) isNear(s.at[k][1], 1 - (ms > 499 ? +!up : far), 0.005, n + "'s dim at " + ms + " ms"); else assert.strictEqual(s.at[k][1], null, n); });
};
const all = (cards, names) => { assert.deepStrictEqual(Object.keys(cards).sort(), [...names].sort(), "every card was tried"); for (const [n, c] of Object.entries(cards)) assert.ok(!c.error, n + ": " + c.error); return Object.entries(cards); };

test("every card slides up the whole way from under the screen's foot, on Apple's own spring, the page darkening with it (it rose its last 28 points, the page dark at once)", async () => {
  const { cards, errors } = await phone(); assert.deepStrictEqual(errors, [], "no error on the page");
  for (const [n, c] of all(cards, SLIDES.map((x) => x.name))) {
    slide(n, c.up, { rest: c.rest, way: c.H - c.rest, up: true, dim: n !== "copy-days" });   // (copy-days comes over the list it was picked on, which holds the page's dim: "one card gives way to another", below)
    if (c.kind === "low") assert.ok(c.rest > 60, n); else assert.strictEqual(c.rest, 0, n); assert.deepStrictEqual([c.dimAtRest, c.before, c.mark], ["rgba(0, 0, 0, 0.48)", "none", true], n + ": up, the dim is the layer's own again"); if (n !== "copy-days") assert.strictEqual(c.up.shade, c.dimAtRest, n + ": one shade all the way");
  }
});

test("closed by its cross (or Cancel) every card slides the whole way down again, as it stood, words and lists where they were, the page brightening with it (it was gone at once); for everything else it is gone from the first moment: the page in reach, no finger, no key and no VoiceOver on the card, and in the end nothing of it left", async () => {
  const { cards } = await phone();
  for (const [n, c] of all(cards, SLIDES.map((x) => x.name))) {
    const o = c.out; slide(n, o.s, { rest: c.rest, way: c.H - c.rest, up: false }); assert.deepStrictEqual({ asking: o.asking, gone: o.gone, drawn: o.drawn, under: o.under, inert: o.inert, page: o.page, focus: o.focus }, { asking: false, gone: true, drawn: true, under: true, inert: true, page: 0, focus: false }, n);
    assert.ok(o.parts > 3, n); assert.strictEqual(o.unlike, null, n + ": as it stood, " + JSON.stringify(o.unlike)); assert.deepStrictEqual(o.left, CLEAN, n); assert.ok(o.z > 50 && o.z < 55, n + ": over the page, under a menu opened meanwhile (55), " + o.z);
  }
});

test("closed by Escape, by its main button (Save, Done, Delete, a day picked) or by a tap on the page beside it: the same slide", async () => {
  const { cards, scenes } = await phone();
  for (const [n, c] of all(cards, SLIDES.map((x) => x.name))) { assert.ok(c.esc.gone, n); slide(n + ", Escape", c.esc.s, { rest: c.rest, way: c.H - c.rest, up: false }); assert.deepStrictEqual(c.esc.left, CLEAN, n); }
  const m = scenes.mains; assert.strictEqual(Object.keys(m).length, 14); for (const [n, o] of Object.entries(m)) { assert.ok(o && o.gone, n + ": closed, " + JSON.stringify(o)); assert.strictEqual(o.unlike, null, n + ": as it stood all the way (check round 1: a note's words were gone from its card at the tap on the check, as if lost; a client's turned into the chat), " + JSON.stringify(o.unlike)); isNear(o.from, o.top, 0.5, n + ": from its place"); isNear(o.to, o.H, 1, n + ": to under the foot"); assert.deepStrictEqual(o.left, CLEAN, n); }
});

test("pictures and words sent from the gym's sheet stay on it all the way down, and are let go once it is out of sight (they went at the tap)", async () => {
  const { sent } = (await phone()).scenes; assert.deepStrictEqual(sent, { before: [true, true], unlike: null, during: [true, true], words: "My rack", live: [true, true], after: ["", [false, false]], sent: [["My rack", true], ["", true]], left: CLEAN });
});

test("a note sent is no draft too: opened again, its box is empty, and the exercise holds it once; the pictures in a chat stay on its card all the way down, their addresses given up only then", async () => {
  const { posted: p } = (await phone()).scenes; assert.deepStrictEqual([p.note, p["note-client"], p.psOwn], [{ again: [false, [""]], held: [["Well done"], [], []] }, { again: [false, [""]], held: [[], ["Well done"], []] }, { again: [true, [""]], held: [[], [], ["Well done"]] }]);
  assert.deepStrictEqual([p.pictures.n, p.pictures.during, p.pictures.after], [true, true, false], JSON.stringify(p.pictures));
});

test("closed with something of its own open (New Client's date wheel, a Late cancel's words), or scrolled down a long list (the preview, an exercise's chat): all of it stands until the card is out of sight, and the next one opens with none of it", async () => {
  const { kept, errors } = await inside(); assert.deepStrictEqual(errors, [], "no error on the page"); assert.strictEqual(Object.keys(kept).length, 4); for (const [n, o] of Object.entries(kept)) { const y = /preview|chat/.test(n) ? 200 : 0; assert.deepStrictEqual(o, { parts: true, rolled: [!!y, y], unlike: null, bar: "", y1: y, gone: "", next: [true, true] }, n); }
});

test("closed with the keyboard up, its list scrolled to the last words above it: the card slides away as it stood while the keyboard goes, and only then gives back the room it had made for the keys", async () => {
  const { roomy } = await inside(); assert.strictEqual(Object.keys(roomy).length, 9); for (const [n, o] of Object.entries(roomy)) assert.deepStrictEqual(o, { made: true, parts: true, unlike: null, after: "" }, n);
});

test("pulled away with the keyboard up, by the bar at its top or by the very box typed in: every card goes all the way under the screen's foot, as tall as it stood, whenever the phone tells the page that the keyboard has gone (the parent's card, which ended above the keys, was gone half way down the screen, and a folder's name jumped down by the keyboard's height)", async () => {
  const { flung, errors } = await inside(); assert.deepStrictEqual(errors, [], "no error on the page"); assert.strictEqual(Object.keys(flung).length, 2 * (CARDS.filter((c) => c.box).length + 2)); for (const [n, o] of Object.entries(flung)) { assert.deepStrictEqual([o.on, o.gone, o.tall], [true, true, [o.h, o.h]], n + ": " + JSON.stringify(o)); assert.strictEqual(o.unlike, null, n + ": as it stood all the way, " + JSON.stringify(o.unlike)); if (/ its bar$/.test(n)) { assert.strictEqual(o.next, null, n + ": opened again, none of the keys' room, " + JSON.stringify(o.next)); assert.deepStrictEqual(o.caret.map((x) => x === "rgba(0, 0, 0, 0)"), [true, false], n + ": no cursor on its way, back as it is opened again, " + o.caret); } assert.ok(o.last > 700, n + ": last seen at " + o.last + " of 812"); if (!/^rename/.test(n)) assert.strictEqual(o.h, 812, n + ": it runs on behind the keyboard"); }
});

test("a pull that begins on the box typed in puts the keyboard away, and what stood on it goes to the card's foot there and then, the finger still on: iOS tells the page only after the lift (measured on the iOS 27.2 simulator: a chat's answer box hung in the middle of the card until half a second after it); nothing moves when it does; typed in again before that, or with no word of it in 2 s, the card has room for the keys again. By the bar at its top a chat keeps the keyboard, and its place on it", async () => {
  const { late } = await inside(), low = ["health-parent", "alternatives", "chat"], names = [...CARDS.filter((c) => c.box && c.kind !== "low").map((c) => c.name), "alternatives", "chat"]; assert.deepStrictEqual(Object.keys(late).sort(), [...names.map((n) => n + ", told"), ...["typed again", "not told", "by its bar"].map((x) => "chat, " + x)].sort());
  for (const [n, o] of Object.entries(late)) { const bar = / its bar$/.test(n); assert.deepStrictEqual([o.on, o.held.on, o.held.top, o.home.top], [true, bar, 90, 0], n + ": typed in, then (the finger on) the keyboard " + (bar ? "there" : "away") + ", the card 90 down; let go, home"); assert.strictEqual(!!o.held.room, !bar && low.includes(n.split(",")[0]), n + ": what stood on the keys, at the foot while the finger is on, " + JSON.stringify(o.held.room)); assert.strictEqual(o.home.unlike, null, n + ": home as it was in the finger, " + JSON.stringify(o.home.unlike)); if (/^(package|new-client),/.test(n)) assert.ok(o.foot > 300 && o.held.foot < 40, n + ": the room its list kept for the keys, gone with them, " + o.foot + " to " + o.held.foot); assert.strictEqual(o.then, null, n + (/, told$/.test(n) ? ": told, nothing moves, " : ": as it was at first, ") + JSON.stringify(o.then)); }
});

test("closed while it still comes up it goes down from where it is, opened again while it goes down it comes up from there: never a jump, and the card opened again takes the focus and has its own look", async () => {
  const { turns } = (await phone()).scenes; assert.strictEqual(Object.keys(turns).length, 5);
  for (const [n, o] of Object.entries(turns)) {
    assert.ok(o && !o.none && !o.stays, n + ": it slides, " + JSON.stringify(o)); isNear(o.from[0], o.up[0], 0.5, n + ": down from where it was"); isNear(o.from[1], o.up[1], 0.01, n + ": its dim too"); assert.ok(o.mid[0] > o.from[0] + 50, n); if (n === "health") continue;
    isNear(o.again.from[0], o.mid[0], 0.5, n + ": up from where it was"); isNear(o.again.from[1], o.mid[1], 0.01, n + ": its dim too"); assert.deepStrictEqual([o.again.inert, o.again.z, o.again.hidden, o.again.left], [false, "", false, ["card-in", "", "", false, 1]], n);
  }
});

test("a slide begins only once the page runs freely, all its parts together: on the iPhone (iOS 27.2, filmed) the page's heavy first frames had eaten its first 50 to 75 ms, so the card stood still and then jumped 100 to 200 points", async () => {
  const { busy } = (await phone()).scenes; for (const n of ["text", "copy-who"]) { assert.ok(busy[n], n + ": it slides"); assert.ok(busy[n].seen <= 34, n + ": three frames of 60 ms at its opening, and it is first seen at " + busy[n].seen + " ms of its way"); assert.strictEqual(new Set(busy[n].t0).size, 1, n); }
});

test("with Reduce Motion a card is there at once and gone at once, the page dark and light with it; pulled by a finger it is gone, or home, at the lift itself, and one with something typed asks there and then; the same while the app is out of sight, and a slide under way ends there", async () => {
  const { still, pull, errors } = await calm(); assert.deepStrictEqual(errors, [], "no error on the page"); assert.deepStrictEqual(Object.keys(still).sort(), CARDS.map((c) => c.name).sort());
  for (const [n, o] of Object.entries(still)) { assert.deepStrictEqual([o.up[0], o.up[1], o.up[2]], [0, o.top, "rgba(0, 0, 0, 0.48)"], n + ": there"); assert.deepStrictEqual([o.drawn, o.left], [false, CLEAN], n + ": gone"); }
  assert.ok(pull && !pull.error, pull && pull.error); assert.deepStrictEqual([pull.bare.far, pull.bare.up, pull.bare.asks, pull.bare.after], [418, false, null, [false, false, ""]], "nothing typed: " + JSON.stringify(pull.bare)); isNear(pull.typed.far, 200 * (1 - 1 / (0.55 * 418 / 200 + 1)), 0.5, "typed: it gives as ever");
  assert.deepStrictEqual([pull.typed.up, pull.typed.top, pull.typed.left, pull.typed.after], [true, 0, ["", "", ""], [false, true, "Run a 5k"]], "typed: home at the lift, and a tap beside the question keeps the words"); assert.ok(pull.typed.asks && /^Discard .+\?$/.test(pull.typed.asks[0]), "asked at the lift: " + JSON.stringify(pull.typed.asks)); assert.deepStrictEqual(pull.typed.asks.slice(1, 3), [8, false], "under its X, nothing riding");
  const { away } = (await phone()).scenes; assert.deepStrictEqual(away, { up: [0, 0], out: [0, false], mid: [true, true], cut: [0, false, CLEAN] });
});

test("a card pulled away by a finger is gone where the pull took it: it never slides down a second time", async () => {
  const { pulled } = (await phone()).scenes; assert.strictEqual(Object.keys(pulled).length, 6); for (const [n, o] of Object.entries(pulled)) assert.deepStrictEqual(o, { gone: true, again: false, back: 0, left: CLEAN, anims: 0 }, n);
});

test("a card that holds something typed or picked, not saved, only gives under a finger, and never goes: as Apple's, read from iOS itself (100 points of pull move it 43, 300 move it 90, the whole screen 128), the page lightening by as much; let go more than 50 points down, however slowly, it asks at the lift, from its X, coming home with it, seen from 0.13 s on; any less and it goes home with no word, however fast; a tap beside the question keeps all of it (such a card followed the finger all the way, came back from there and asked only once it was up again): every card that can hold something, and on an iPad", async () => {
  const { phone: g, ipad, errors } = await given(), { still } = await calm(), id = Object.fromEntries(CARDS.map((c) => [c.name, c.id])), ids = (l) => [...new Set(l)].sort(), APPLE = [0, 14.33, 43.33, 70, 91.67, 107, 127.67];
  assert.deepStrictEqual(errors, [], "no error on the page"); assert.strictEqual(Object.keys(g).length, 8); assert.strictEqual(Object.keys(ipad).length, 2);
  for (const [n, o] of [...Object.entries(g), ...Object.entries(ipad).map(([n, o]) => [n + " on an iPad", o])]) {
    const home = (h, asks, why) => { assert.deepStrictEqual([h.top, h.up, h.left], [0, true, ["card-in", "", "", false]], n + ", " + why + ": home, nothing of the pull left on it"); assert.strictEqual(!!h.asks, asks, n + ", " + why + (asks ? ": asked" : ": no question")); if (h.lift) assert.deepStrictEqual([h.lift.going, h.lift.asks], [true, h.asks], n + ", " + why + ": all of that settled at the lift, the card still on its way home"); if (asks) { assert.deepStrictEqual([h.asks.at, h.asks.rows], [[h.x[0] + 8, h.x[1]], ["Discard Changes"]], n + ", " + why + ": it hangs under the X where that stands at home, from the first"); assert.ok(/^Discard .+\?$/.test(h.asks.words), n + ": " + h.asks.words); } };
    assert.deepStrictEqual(o.free.at.slice(1).map((a) => Math.round(a[0])), [28, 100], n + ": nothing entered yet, it follows the finger"); home(o.free.home, false, "nothing entered yet");
    assert.ok(o.far.at.length >= (/iPad/.test(n) ? 4 : 7), n + ": " + o.far.at.length); o.far.at.slice(1).forEach(([y, dim], k) => { isNear(y, APPLE[k + 1], 0.5, n + ": under the finger"); isNear(dim, o.dim * (1 - y / o.h), 0.005, n + ": the page's dim"); }); home(o.far.home, true, "pulled far"); assert.deepStrictEqual(o.beside, [true, null, true], n + ": a tap beside the question: gone, the card there");
    const { apart, early, at } = o.ride; assert.ok(apart >= 0 && apart < 1, n + ": the question and the card set off for home in the same frame, " + apart); assert.deepStrictEqual(early, [true, true], n + ": a tap on its red row before it can be read picks nothing"); assert.ok(at[0][1] > 85 && at[7][1] < 2, n + ": the way home, " + JSON.stringify(at));
    for (const [ms, y, gap, seen] of at) { isNear(gap, 8, 0.7, n + ": under the X all the way, the card " + y + " points down"); assert.ok(ms < 133 ? seen === "hidden" : ms < 200 ? seen < 0.3 : ms < 332 ? seen > 0.3 && seen < 1 : seen >= 0.99, n + ": seen from 0.13 s after the lift and whole at 0.33 s, as Apple's: " + seen + " at " + ms); }
    assert.ok(o.short.at[1][0] > 42 && o.short.at[1][0] < 46, n + ": " + o.short.at[1][0]); home(o.short.home, false, "let go 44 points down"); home(o.flick.home, false, "flicked as far"); assert.ok(Math.abs(o.past.home.lift.fast) < 0.05 && o.flick.home.lift.fast > 0.45 && o.flick.home.lift.fast < 0.9, n + ": it sets off for home at the speed it had under the finger, not the finger's own 2.1: " + [o.past.home.lift.fast, o.flick.home.lift.fast]); assert.ok(o.past.at[1][0] > 52 && o.past.at[1][0] < 58, n + ": " + o.past.at[1][0]); home(o.past.home, true, "let go 56 points down"); home(o.taken.home, false, "the touch taken by the phone");
    assert.deepStrictEqual([!!o.cross[0], o.cross[1]], n === "package" ? [false, false] : [true, true], n + ": what was entered was there all along: its X asks, and Discard Changes closes (a new package's X steps back)"); if (o.cross[0]) assert.strictEqual(o.cross[0].way, "popIn", n + ": its X's own question comes as ever, nothing of the pull's way home on it");
  }
  assert.deepStrictEqual(ids(Object.entries(still).filter(([, o]) => o.asks).map(([n]) => id[n])), ids(Object.values(g).map((o) => o.id)), "every card whose close rule holds what was entered was tried");
});

test("what a pull puts away with the keyboard counts from its first moment (check round 3): a package's price typed again as it was has its comma back, so the card holds nothing and goes with the finger, and closes (it only gave, and then neither closed nor asked); typed another, it gives and asks; and on a small phone on its side the question hangs from its X from the first (it stood over it, as if the keys were still there, and dropped 60 to 80 points as iOS said they had gone)", async () => {
  const { priced, side } = await inside(); assert.ok(!priced.error && !side.error, priced.error || side.error); assert.deepStrictEqual(priced, { 1500: { held: ["1,500", "1500", true], far: [410, "1,500"], end: [false, false] }, 1600: { held: ["1,500", "1600", true], far: [106, "1,600"], end: [true, true] } });
  assert.deepStrictEqual(Object.keys(side), ["new-client", "package"]); for (const [n, o] of Object.entries(side)) { const { on, before, after } = o; assert.deepStrictEqual([on, after[0], after[1], after[2], after[5]], [true, true, after[3], after[4], false], n + ": asked, under its X: " + JSON.stringify(o)); assert.deepStrictEqual(before.slice(0, 3), after.slice(0, 3), n + ": in the same place before iOS says that the keys have gone: " + JSON.stringify(o)); }
});

test("a finger that lands on a card in the first third of a second of its way up does not take it, it comes up all the same (as Apple's); in the last of its way the finger takes it from where it stands and it follows the finger from there, with no jump; let go, it goes home", async () => {
  const { finger } = (await phone()).scenes; for (const n of ["text", "preview"]) { const { early, late } = finger[n]; assert.ok(early && early.top > 300 && late && late.top > 40 && late.top < 55, n + ": caught on its way, " + JSON.stringify(finger[n])); assert.deepStrictEqual([early.seen, late.seen[0]], [[0, 0, 0], 0], n + ": early, it stays the slide's"); isNear(late.seen[1], 25, 1.5, n + ": 35 points of the finger, 10 of them its first, from where it stood"); isNear(late.seen[2], 50, 1.5, n); for (const o of [early, late]) assert.deepStrictEqual(o.home, [0, true, ["card-in", "", "", false, 1]], n + ": home"); }
});

test("a card opened while the last one of the same sheet still slides down (the same one, or another that uses it) looks as one opened afresh, to the last mark, word and button, and has the keyboard's place, all of it before it shows: every card", async () => {
  const { again: a, errors } = await again(); assert.deepStrictEqual(errors, [], "no error on the page"); assert.deepStrictEqual(Object.keys(a).sort(), CARDS.map((c) => c.name).sort()); for (const [n, o] of Object.entries(a)) { assert.ok(o.down, n + ": " + o.after + " was on its way down"); assert.deepStrictEqual(o.d, {}, n + " after " + o.after + ": opened afresh, then so"); assert.strictEqual(o.ready, /^health/.test(n) ? null : true, n + ": its opener had it ready (cardReady) before it showed it"); }
});

test("the keyboard, as on Apple's cards: a pull on the card's words puts it away as the pull begins, and it stays away if the card comes back; a pull on the bar at its top leaves it up, but for the cursor, which iOS draws where the box last stood: none while the card is off its place; closing the card takes it along", async () => {
  const { keys } = (await phone()).scenes; assert.strictEqual(Object.keys(keys).length, 4);
  for (const [n, o] of Object.entries(keys)) { assert.deepStrictEqual(o.body.on, [true, true, false, false], n + ", by its words: before, touched, pulled, back home"); assert.deepStrictEqual(o.bar.on, [true, true, true, true], n + ", by its bar"); for (const how of ["body", "bar"]) { assert.ok(o[how].moved > 40, n + ": the card moved, " + o[how].moved); assert.deepStrictEqual(o[how].home, [0, true], n + ": home again"); assert.deepStrictEqual(o[how].caret.map((x) => x === "rgba(0, 0, 0, 0)"), [true, false], n + ", by its " + how + ": no cursor while a finger has it, there again at home, " + o[how].caret); } assert.deepStrictEqual(o.out, { on: true, after: false, gone: true }, n + ": closed"); }
  assert.ok(keys.text.far > 40, "pulled by its box, " + keys.text.far); assert.deepStrictEqual(keys.text.home, [false, 0, true], "and brought home under the finger: no tap on the box, the keyboard stays away");
});

test("every card with a box to type in lets the keyboard go in the very turn it is closed, by its own closer or by the page itself", async () => {
  const { shut } = (await phone()).scenes; assert.deepStrictEqual(Object.keys(shut).sort(), CARDS.filter((c) => c.box).map((c) => c.name).sort()); for (const [n, o] of Object.entries(shut)) assert.deepStrictEqual(o, { on: true, code: false, on2: true, esc: false }, n);
});

test("a card that opens with the keyboard: its cursor shows once the card is up (iOS draws it over the page by itself, ahead of the card), and the page's bar at the foot stays where it is under the card, as Apple's (it was gone before the card had come over it); typing on the page itself hides the bar as before", async () => {
  const { typed } = (await phone()).scenes, clear = "rgba(0, 0, 0, 0)"; for (const n of ["text", "text-client", "instructions", "rename"]) { const o = typed[n]; assert.ok(o, n + ": it slides"); assert.deepStrictEqual(o.rising, [true, clear, "visible", true], n + ", on its way up: in its box, no cursor, the bar there, the typing look on"); assert.deepStrictEqual([o.up[0], o.up[1] !== clear, o.up[2]], [true, true, "visible"], n + ", up: the cursor"); assert.deepStrictEqual([o.going[0], o.going[2]], [false, "visible"], n + ", going"); }
  assert.deepStrictEqual(typed.page, [true, "hidden"]);
});

test("a question with a name to type stands on the keyboard, which comes while the card is on its way: it slides on from where it is, never up by the keyboard's height at once", async () => {
  const { grows } = (await phone()).scenes; for (const when of ["before", "during"]) { const o = grows[when]; assert.ok(o, when + ": it slides"); assert.ok(o.h1 - o.h0 > 300, when + ": the keyboard's room under it, " + (o.h1 - o.h0)); isNear(o.y1, o.y0, 1, when + ": it stays where it was"); assert.deepStrictEqual([o.foot, o.left], [o.H, ["", ""]], when); isNear(o.rest, o.H - o.h1, 1, when + ": its place in the end"); }
});

test("one card gives way to another: one as high comes over the first, which stands still until it is covered; a lower one comes up as the first goes down; the page's dim stays one card's throughout", async () => {
  const { swap, lower } = (await phone()).scenes; assert.ok(swap, "the days slide up over the clients"); isNear(swap.mid[1], 812 * left(200), 2.2, "the days on their way"); assert.deepStrictEqual([swap.mid[0], swap.over, swap.hidden, swap.n], [0, true, true, 1], "the clients still, under them");
  assert.deepStrictEqual([swap.dims, swap.after], [["rgba(0, 0, 0, 0) 1", "rgba(0, 0, 0, 0) "], ["gone", "rgba(0, 0, 0, 0.48) "]], "one dim: the first card's, then the second's own"); assert.deepStrictEqual([swap.left, swap.rest, swap.z], [CLEAN, 0, ""]);
  isNear(lower.mid[0], 812 * (1 - left(200)), 2.2, "the card down"); assert.ok(lower.high > 200 && lower.high < 300, "a low one, " + lower.high); isNear(lower.mid[1], 812 - lower.high * (1 - left(200)), 2.2, "the name's card up, " + lower.high + " high"); assert.deepStrictEqual([lower.starts, lower.asking, lower.up, lower.dim, lower.left], [1, true, true, "rgba(0, 0, 0, 0.48)", CLEAN]);
});

test("a client tapped while the list was still in the last of its way up (check round 1: the list went down as the days came up, the page between the two for a third of a second): the list goes on home and waits there, the page dark as it was; closed again at once, both go down from where they are", async () => {
  const { quick } = (await phone()).scenes, { stays: a, closed: b } = quick; for (const [n, o] of Object.entries(quick)) { assert.ok(o && o.way, n + ": both slide, " + JSON.stringify(o)); assert.ok(o.was[0] > 40 && o.was[0] < 55 && o.over, n + ": the list caught " + o.was[0] + " points from home, the days over it"); o.way.forEach(([list, days], k) => { isNear(list[0], o.was[0] * (T[k] > 499 ? 0 : left(T[k])), 0.6, n + ", the list at " + T[k] + " ms"); isNear(days[0], 812 * (T[k] > 499 ? 0 : left(T[k])), 2.2, n + ", the days at " + T[k] + " ms"); isNear(list[1], o.was[1] + (1 - o.was[1]) * (1 - (T[k] > 499 ? 0 : left(T[k]))), 0.01, n + ", the dim, the list's, at " + T[k] + " ms"); assert.strictEqual(days[1], null, n); }); }
  assert.deepStrictEqual(a.left, [CLEAN, ["card-in", "", "", false, 1]], "the days up, nothing of the list left"); isNear(b.down[0][0][0], b.was[0] * left(200), 0.6, "closed: the list down from where it was"); isNear(b.down[0][1][0], 812 * left(200), 2.2, "the days too"); assert.ok(b.down[1][0][0] > 600 && b.down[1][1][0] > b.down[1][0][0], "both on their way down, the days lower"); assert.deepStrictEqual(b.left, [CLEAN, CLEAN]);
});

test("asked for again in the turn that closes the card which had taken its place, the lower one still standing under it (v408's check round 2): that card goes down all the same, from where it was; it was gone in one frame", async () => {
  const { twice: w } = (await phone()).scenes; assert.ok(w && w.pk, "it slides: " + JSON.stringify(w)); assert.ok(w.from > 60 && Math.abs(w.pk[0] - w.from) < 1 && w.pk.every((y, k) => !k || y > w.pk[k - 1]) && w.pk[5] >= w.H - 1, "from where it was, all the way: " + w.from + ", " + w.pk);
  assert.deepStrictEqual([w.ask, w.dims, w.end, w.up], [true, Array(6).fill(0.48), 0.48, [true, false]], "the other at its place throughout, the page as dark"); assert.deepStrictEqual(w.left, [CLEAN, ["card-in", "", "", false, 1]]);
});

const MID = (ms) => { if (ms > 404) return 0; const x = 22.855 * ms / 1000; return (1 + x) * Math.exp(-x); }, two = (a, b) => 1 - (1 - 0.48 * a) * (1 - 0.48 * b);   // the question in the middle: how much of its own way is left (Apple's alert, 404 ms: ask-card.test.js); two dims over one another
test("Delete Package asks over its card, as Apple's alert over a sheet (29 Dec 2026; the card slid away for it and came back at Cancel): the card stands as he left it, out of reach, the question's own dim over it; Cancel and Escape take the question alone away, what he had typed and where he had scrolled still there; Delete takes both", async () => {
  const { answered: a } = (await phone()).scenes; for (const n of ["cancel", "sure"]) { const o = a[n]; assert.ok(o, n + ": it comes"); assert.deepStrictEqual([o.rest, o.stands], [0.48, Array(6).fill([0, true])], n + ": the card stands under it"); o.asked.forEach((d, k) => isNear(d, two(1, 1 - MID(T[k])), 0.006, n + ", asked, " + T[k] + " ms")); isNear(o.up, two(1, 1), 0.001, n + ": both dims"); assert.deepStrictEqual(o.left, [CLEAN, n === "cancel" ? ["card-in", "", "", false, 1] : CLEAN], n + ": nothing left"); }
  const { cancel: c, sure: s } = a; assert.deepStrictEqual([c.way, c.end, c.as, c.open, c.packs, c.asking], [Array(6).fill(0), 0.48, c.was, [true, false], 1, true], "Cancel: the package, as he left it"); assert.strictEqual(c.was[1], "In-home 11"); c.after.forEach((d, k) => isNear(d, two(1, MID(T[k])), 0.006, "Cancel, " + T[k] + " ms"));
  assert.deepStrictEqual(a.esc, { asked: [true, true, false, true, "In-home 11"], once: [false, true, false, true, "In-home 11"], twice: [false, false, false, false, "In-home 10"] }, "Escape: the question alone, what he typed still there; a second one the package");
  assert.deepStrictEqual([s.end, s.open, s.packs, s.asking], [0, [false, false], 0, false], "Delete: both gone, the package with them"); s.way.forEach((y, k) => isNear(y, 812 * (T[k] > 499 ? 1 : 1 - left(T[k])), 2.2, "Delete, the card down, " + T[k] + " ms")); s.after.forEach((d, k) => isNear(d, two(T[k] > 499 ? 0 : left(T[k]), MID(T[k])), 0.008, "Delete, " + T[k] + " ms"));
});

test("a question asked in the turn that closes a card, or closes one still on its way up: the page goes on from the darkness it had, the one dim leaving as the other comes, and never flashes light (within a twentieth of the dim)", async () => {
  const { answered: a } = (await phone()).scenes; assert.ok(a.gone, "it comes"); assert.deepStrictEqual([a.gone.rest, a.gone.end, a.gone.left], [0.48, 0.48, CLEAN]); a.gone.asked.forEach((d, k) => { isNear(d, two(T[k] > 499 ? 0 : left(T[k]), 1 - MID(T[k])), 0.006, "asked as it closes, " + T[k] + " ms"); isNear(d, 0.48, 0.024, "as dark throughout, " + T[k] + " ms"); });
  assert.ok(a.early, "asked while the first came up: it comes"); isNear(a.early.was, 0.48 * (1 - left(130)), 0.004, "as dark as the first card had come"); a.early.after.forEach((d, k) => { isNear(d, two((1 - left(130)) * (T[k] > 499 ? 0 : left(T[k])), 1 - MID(T[k])), 0.006, "then on from there, " + T[k] + " ms"); assert.ok(!k || d >= a.early.after[k - 1] - 0.002, "never lighter again, " + a.early.after); }); assert.deepStrictEqual([a.early.end, a.early.left], [0.48, CLEAN]);
});

test("closed one after the other, the card that came last goes down in front of the first (check round 1: the days, closed before they had covered the clients' list, were gone behind it at once)", async () => {
  const { front } = (await phone()).scenes, { days: d, next: n } = front; assert.deepStrictEqual([d.up, d.down, d.left, n], [true, [true, true], [CLEAN, CLEAN], { up: true, foot: 0, down: [true, true], left: [CLEAN, CLEAN] }], "(foot: the first, closed a moment before the next one opened, goes on all the way down)");
  assert.ok(d.mid[1] > d.mid[0] && d.mid[0] > 600, "both on their way down, the days a little lower: " + JSON.stringify(d.mid));
});

test("by keys: a list closed, or the days that came after it, gives the keyboard's and VoiceOver's place back to the \"...\" it was opened from (check round 1: it was lost to the top of the page)", async () => {
  const { place } = (await phone()).scenes; assert.deepStrictEqual(place, { list: [true, "tMore"], days: [true, "tMore"] });
});

test("two cards closed in the turn that opens a third wait under it, still, and go with it (check round 1: the first of them stayed on the screen for good; no tap of today's app does it)", async () => {
  const { two } = (await phone()).scenes; assert.deepStrictEqual(two, { were: [true, true], mid: [0, 10, true, true], left: [CLEAN, CLEAN, ["card-in", "", "", false, 1]], after: CLEAN, fall: [true, true, true], gone: [CLEAN, CLEAN, CLEAN] }, "(fall, gone: the third closed again before it had covered them, all three go down)");
});

test("a package saved with its number wheel open slides away as it stood, the wheel with it, as by its cross (check round 1: the wheel went at the tap and the rows under it jumped up)", async () => {
  const { wheel } = (await phone()).scenes; for (const n of ["check", "cross"]) assert.deepStrictEqual(wheel[n], { open: true, same: true, was: "", now: "", wheel: false, left: CLEAN }, n);
});

test("an iPhone in Low Power Mode, which draws a page 30 times a second: a card starts at the third frame after the first tap, at the second from then on, as at 60 a second, begun one frame of its own ahead (check round 1: at the fifth every time, 0.15 s after each tap)", async () => {
  const { pace } = (await phone()).scenes; const of = (k) => [pace[k].map((x) => x[0]), pace[k].map((x) => x[1])], [slow, fast, back] = ["30", "60", "60 again"].map(of); assert.deepStrictEqual([slow[0], fast[0], back[0]], [[3, 2, 2, 2], [2, 2, 2, 2], [2, 2, 2, 2]]); for (const x of slow[1]) isNear(x, 33, 2, "30 a second, ms ahead"); for (const x of [...fast[1], ...back[1]]) isNear(x, 17, 2, "60 a second, ms ahead");
});

test("a card over a card: the first draws in (or only darkens, under a lower one) as the other comes up, and is let out again as it goes, in step with it on the one spring; the other has no dim of its own, goes down in front of it, and pulled and let back leaves no mark on it; closed again on its way up, the first is let out from where it stands; the app left meanwhile, all of it is over at once; a question asked as Time Away and its days are closed comes, and goes, in front of both", async () => {
  const { layers: l } = (await phone()).scenes; for (const n of ["away", "preview", "new-client"]) { const o = l[n], full = n === "away" || n === "new-client", W = full ? 370 : 402; assert.ok(o && o.down, n + ": it slides, " + JSON.stringify(o)); assert.deepStrictEqual([o.alone, o.starts, o.rest, o.shut, o.infront, o.after, o.left], [[402, 1], 1, [W, 0.71, true, "rgba(0, 0, 0, 0)"], [true, false], true, [[402, 1], true], CLEAN], n); if (full) assert.strictEqual(o.top, 10, n);
    for (const [way, film] of [["up", o.up], ["down", o.down]]) film.forEach((x, k) => { const f = T[k] > 499 ? 0 : left(T[k]), come = way === "up" ? 1 - f : f, at = n + ", " + way + ", " + T[k] + " ms"; isNear(x[0], o.H - (o.H - o.top) * come, 2.2, at); assert.strictEqual(x[1], null, at + ": no dim of its own"); isNear(x[2], 402 - (402 - W) * come, 0.6, at + ": the first card's width"); isNear(x[3], 1 - 0.29 * come, 0.004, at + ": its light"); }); }
  assert.deepStrictEqual([l.back, l.place, l.early], [[true, 10, true, true], { up: [true, true, true], z: "", left: [CLEAN, CLEAN] }, { down: [true, true], alone: [false, true], left: [CLEAN, CLEAN, CLEAN] }]);
  const b = l.back2; assert.ok(b && b.film, "closed on its way up, " + JSON.stringify(b)); isNear(b.was[0], 402 - 32 * (1 - left(130)), 0.6, "drawn in as far as the days had come"); b.film.forEach((x, k) => { const f = T[k] > 499 ? 0 : left(T[k]); isNear(x[0], 402 - (402 - b.was[0]) * f, 0.6, "let out from there, " + T[k] + " ms"); isNear(x[1], 1 - (1 - b.was[1]) * f, 0.004, "its light, " + T[k] + " ms"); }); assert.deepStrictEqual([b.after, l.left], [[402, 1], [0, 10, [370, 0.71], true]]); assert.deepStrictEqual(l.ask, { rest: [10, 370, 0.71, "rgba(0, 0, 0, 0)"], from: [10, 370, 0.71], after: [402, 1] }, "the health question over a card");
});

test("a card shown in the turn that closes another over a third comes in front of the one that goes, though its layer is no higher, and has its own layer back once it is up; closed again before that, it stays in front of both until it is out of sight", async () => {
  const { lift } = (await phone()).scenes, UP = ["card-in", "", "", false, 1], at = [true, true, false, true]; assert.deepStrictEqual(lift.up.at, at); assert.deepStrictEqual(lift.early, { at, down: [true, true], alone: [false, true, true], left: [UP, CLEAN, CLEAN] }); const [away, days, text] = lift.up.left; assert.deepStrictEqual([days, text[1], text[3], text[4]], [CLEAN, "", false, 1], JSON.stringify(text)); assert.strictEqual(away[4], 1);
  assert.deepStrictEqual(lift.again, { was: [true, false], at: [false, false], dim: "rgba(0, 0, 0, 0.48)", left: CLEAN }, "opened again over the card that took its place (check round 2): that one has the page's dim and its own layer back");
  assert.deepStrictEqual(lift.third, { at: [true, "rgba(0, 0, 0, 0)", true], up: [false, "rgba(0, 0, 0, 0.48)", true, false] }, "a third one over the one that takes the place, before a frame was drawn: the page's dim is the second's own again once the first is out of sight");
  assert.deepStrictEqual(lift.thirdHigh, { at: [true, true, true], up: [true, true, false, "", ""] }, "the same over a card already there: each in front of the one it came after, and all in their own layers at the end");
  assert.deepStrictEqual(lift.thirdGone, { at: [true, true], up: [true, ""] }, "the second one closed again at once: the third takes the place, in front");
});

test("the days closed again a moment after a client was tapped on the list: the page goes light from where it stood, by the share they have gone, never at once", async () => {
  const { early: e } = (await phone()).scenes; assert.ok(e && e.after, "both slide, " + JSON.stringify(e)); assert.ok(e.was > 0.2 && e.before > e.was && e.before < 0.4, "the page still on its way to dark: " + JSON.stringify(e)); e.after.forEach((d, k) => isNear(d, e.before * (T[k] > 499 ? 0 : left(T[k])), 0.004, "the dim, " + T[k] + " ms")); assert.deepStrictEqual(e.left, [CLEAN, CLEAN]);
});

test("a card the page itself closes while a finger pulls it goes down from where the finger had it, the page as dark as it was then, whatever the finger does next", async () => {
  const { held } = (await phone()).scenes; for (const n of ["text", "preview"]) { const { at, ...rest } = held[n]; assert.deepStrictEqual([at.slice(0, 2), at[4], rest], [[150, 150], "rgba(0, 0, 0, 0)", { then: 150, end: [150, CLEAN] }], n); isNear(at[3], 1 - 150 / 812, 0.01, n + ": its dim"); isNear(at[3], at[2], 0.02, n + ": as the pull had left it"); }
});

test("the strip under the clock turns 90 ms into the slide, up and down, never as the card is shown or closed; at once as the app is left meanwhile", async () => { const { strip } = (await phone()).scenes; assert.deepStrictEqual(strip, { open: [false, true, true], shut: [true, true, false], cut: [false, true] }); });

test("should the phone never say a slide is over, or never draw the frame it begins by, the clock ends it: the card at rest, or put away; one shown again by the page itself keeps nothing its last closing had left for later", async () => {
  const { deaf } = (await phone()).scenes, UP = ["card-in", "", "", false, 1]; assert.deepStrictEqual(deaf, { begun: { up: [0, 0, UP], down: [0, CLEAN] }, never: { n: 2, rest: [0, 0, UP] }, shown: [true, UP] });
});

test("a name's card on its way down, a question asked in the middle meanwhile: it slides nowhere, and stands where it stands; a layer marked as drawn that no slide moves is put away", async () => { const { popped } = (await phone()).scenes; assert.deepStrictEqual([popped.at[0], popped.at[1], popped.at[3], popped.still, popped.shut, popped.net], [true, "none", false, true, [true, CLEAN], false], JSON.stringify(popped)); });

test("the page's dim is never over the card itself: its own colour on its way up and down, as at rest", async () => { const { lit } = (await phone()).scenes; for (const n of ["text", "health"]) { const { up, rest, down } = lit[n]; assert.ok(/^\d+,\d+,\d+$/.test(rest), n); assert.deepStrictEqual([up, down], [rest, rest], n); } });

test("a teen's Agree, then the parent's page: it takes the first one's place at once, neither of them sliding, the page as dark as before", async () => { const { follow } = (await phone()).scenes; assert.deepStrictEqual(follow, { other: true, at: [1, 0, 0, true, "rgba(0, 0, 0, 0.48)", false] }); });

test("a menu opened from a card in the last of its way up hangs from where its button stays", async () => { const { menu } = (await phone()).scenes; assert.ok(menu && menu.far > 10, "still " + (menu && menu.far) + " points to go"); assert.strictEqual(menu.card, 0, "there at once"); assert.deepStrictEqual(menu.early, menu.rest); });

test("in a phone's browser tab a card that leads to another page (Start workout) is gone at once, so the browser's own picture of the page, which Back shows, has no card on it", async () => { const { cut } = (await phone()).scenes; assert.deepStrictEqual(cut, { at: [true, false, 0], view: "training", left: CLEAN }); });

test("on a computer and on an iPad the same slide, from under the window's foot, the card's shadow with it", async () => {
  for (const r of await wide()) for (const [n, c] of all(r.cards, WIDE)) { const way = c.H - c.rest + 40; slide(n + " at " + c.H, c.up, { rest: c.rest, way, up: true }); slide(n + " at " + c.H + ", closed", c.out.s, { rest: c.rest, way, up: false }); assert.deepStrictEqual([c.out.under, c.out.inert, c.out.left, c.up.shade, c.out.s.shade], [true, true, CLEAN, c.dimAtRest, c.dimAtRest], n + ": and one shade all the way"); }
});

test("every card in the page's own markup is one of the list's, so none is left out", async () => { const { all: a } = (await phone()).scenes, ids = new Set(CARDS.map((c) => c.id)); assert.ok(a.boxes, "each a child of the page with one card in it"); assert.ok(a.ids.length >= 16); assert.deepStrictEqual(a.ids.filter((id) => !ids.has(id)), []); });
