// His ask of 28 Dec 2026, while every slide-up card was being made as high as Apple's (sheet-height.test.js): "Make sure to add tests that evuthing
// new never breaks anything that is already working". What every card did before that change and must go on doing, whatever its look: it opens, its
// title is in sight and in the middle, its buttons and its way out are under a finger, nothing in it is cut or wider than the card, it closes by its
// cross, Escape, the dim where there is some and a pull down, a small pull lets it back, it opens again where it stands, what scrolls in it scrolls,
// the keyboard covers neither its box nor its button, and nothing is left behind on the page. Written and run on v398, the build before, first: these
// pass on both. The cards: card-list.js; what is done to each: every-card-probe.mjs, in parts side by side, each a process of its own.
import fs from "node:fs";
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { CARDS } from "./card-list.js";
const here = path.dirname(fileURLToPath(import.meta.url)), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const probe = (o) => new Promise((done, no) => execFile(process.execPath, [path.join(here, "every-card-probe.mjs"), JSON.stringify(o)], { encoding: "utf8", timeout: 600000, maxBuffer: 1 << 26 }, (e, out) => { try { done(JSON.parse(out.trim().split("\n").pop())); } catch (_) { no(e && e.killed ? new Error("the probe was stopped after 600 s (a Mac this busy?): " + JSON.stringify(o)) : e || new Error("no answer: " + out.slice(0, 300))); } }));
const all = async (n, o) => { const got = await Promise.all(Array.from({ length: n }, (_, k) => probe({ ...o, part: [k, n] }))); return { cards: Object.assign({}, ...got.map((g) => g.cards)), errors: got.flatMap((g) => g.errors || []) }; };
const once = (fn) => { let got; return () => (got ||= fn()); };        // (each run made once, by the first test that asks: a probe that dies fails its tests and never the whole suite)
const phoneRun = once(() => all(6, { width: 402, height: 812, dark: true, foot: 34 }));   // his iPhone 17 Pro's app, a finger
const restRun = once(() => Promise.all([all(3, { width: 320, height: 568, dark: true, root: 20, ways: false }), all(3, { width: 1280, height: 800, touch: false })]));   // the smallest phone at a large Text Size, how each stands; the coach's Mac, a mouse
const each = (r, fn) => { assert.deepStrictEqual(r.errors, [], "no error on the page"); const names = Object.keys(r.cards); assert.ok(names.length >= 29, "every card was opened: " + names.length); for (const n of names) { const c = r.cards[n]; assert.ok(!c.error, n + ": " + c.error); assert.ok(c.opened, n + " opened"); fn(n, c); } };
const inReach = (n, c) => { for (const b of [...c.stand.main, c.stand.out]) assert.ok(b && b.reach && !b.cut, n + ": a button of its out of reach or cut, " + JSON.stringify(b)); assert.ok(!c.stand.wide, n + ": wider than its card"); if (c.list) assert.ok(c.list.lastReach && c.list.lastBottom <= c.list.cardBottom, n + ": its list's last row out of reach, " + JSON.stringify(c.list)); if (c.days) assert.ok(c.days.lastReach, n + ": its last day out of reach, " + JSON.stringify(c.days)); };
const turned = (n, c) => { if (!c.arrows) return; const [next, prev] = c.arrows; assert.ok(next[1] !== next[2] && prev[1] === next[2] && prev[2] === next[1], n + ": a finger just above the month's arrows turns it, and back, " + JSON.stringify(c.arrows)); };
const titled = (n, c) => { const t = c.stand.title; assert.ok(t && t.text && t.seen && Math.abs(t.mid) <= 1, n + ": its title in sight, in the middle, " + JSON.stringify(t)); };
const scrolled = (n, c) => { const s = c.scroll; if (!s) return; assert.ok(s.cardStood, n + ": the card stood still as its words scrolled"); if (s.finger != null) assert.ok(s.finger > 30 || s.finger >= s.room - 1, n + ": a finger scrolls it, " + JSON.stringify(s)); if (s.room > 60) assert.ok(Math.abs(s.wheel[1] - s.wheel[0]) >= 15, n + ": a wheel scrolls it, " + JSON.stringify(s)); if (s.byBar) { assert.deepStrictEqual(s.byBar, [true, []], n + ": a pull on its title, its words scrolled, closes it"); assert.deepStrictEqual(s.again, [true, 0, "0"], n + ": opened again at its top"); } };

test("every card of the app is in the list (card-list.js), none left out: a new one fails here until it is added", () => {
  const have = new Set(CARDS.map((c) => c.id)), ids = [...html.matchAll(/<div class="[^"]*\bsheet-bg\b[^"]*" id="([^"]+)"/g)].map((m) => m[1]);
  assert.strictEqual(ids.length, [...html.matchAll(/class="[^"]*\bsheet-bg\b[^"]*"/g)].length, "every .sheet-bg of the page has its id where this looks");
  assert.deepStrictEqual(ids.filter((id) => !have.has(id)), [], "each card's layer of index.html is opened");
  assert.ok(ids.length >= 16, "the page's cards: " + ids.length); assert.ok(have.has("hq-ask"), "the health question, made on the spot");
  assert.ok(!/className\s*=\s*"[^"]*\bsheet-bg\b/.test(src), "main.js makes no card of its own that this would miss");
});

test("each card opens, its title in sight in the middle, its buttons and its way out under a finger, its last row and last day in reach: his iPhone, the smallest phone at a large Text Size, the coach's Mac", async () => {
  const phone = await phoneRun(), [small, mac] = await restRun();
  each(phone, (n, c) => { titled(n, c); inReach(n, c); }); each(small, inReach); each(mac, (n, c) => { titled(n, c); inReach(n, c); });
});

test("the days: the month's arrows answer a finger a little above what is drawn, as they always did: his iPhone, the smallest phone at a large Text Size, the coach's Mac (check round 3 of the new height: the card's bar lay over the top of their catch, 38 points of 46 were left)", async () => {
  const phone = await phoneRun(), [small, mac] = await restRun(); for (const r of [phone, small, mac]) { each(r, turned); assert.ok(Object.values(r.cards).filter((c) => c.arrows).length >= 5, "the cards with days"); }
});

test("each closes by its cross (or Cancel), by Escape, by a tap on the dim where there is some, and by a pull down (all but the question in the middle of the screen), and leaves nothing behind: no page out of reach, no mark, no layer", async () => {
  const phone = await phoneRun(), [, mac] = await restRun();
  for (const [r, touch] of [[phone, true], [mac, false]]) each(r, (n, c) => {
    assert.deepStrictEqual(c.byX, [true, true, []], n + ": its cross"); assert.deepStrictEqual(c.byEsc, [true, []], n + ": Escape");
    if (c.byDim) assert.deepStrictEqual(c.byDim, [true, []], n + ": the dim"); if (touch && CARDS.find((x) => x.name === n).mid) assert.deepStrictEqual([c.byPull[0], c.byPull[1].includes("up askSheet"), c.byPull[1].filter((x) => /card-off/.test(x))], [false, true, []], n + ": in the middle of the screen, no pull moves it, as Apple's alert"); else if (touch) assert.deepStrictEqual(c.byPull, [true, []], n + ": a pull down");
  });
  assert.ok(Object.values(mac.cards).every((c) => c.byDim), "on a computer there is always dim beside the card");
});

test("two quick taps on a card's cross (or Cancel) do what one does: the second never lands on the page behind (check round 1 of the new height: the cross lies over the page's Back now, and a double tap on the workout preview's, or a package's, went back a page too)", async () => {
  each(await phoneRun(), (n, c) => { const t = c.twice; assert.ok(t && t.gap, n + ": two taps within 300 ms, " + JSON.stringify(t)); assert.strictEqual(t.then, t.once, n + ": the page behind after two taps, as after one"); assert.deepStrictEqual(t.left, [], n + ": nothing left behind"); });
});

test("a long list scrolled keeps its place as the phone is turned on its side and back, and as a computer's window is drawn narrow and wide again (check round 1: upright the card itself scrolls, on its side the list's own window does, and the names went back to the first)", async () => {
  const [phone, mac] = await Promise.all([probe({ width: 402, height: 812, turn: [[812, 402], [402, 812]] }), probe({ width: 1280, height: 800, touch: false, turn: [[480, 800], [1280, 800]] })]);
  for (const [who, r] of [["a phone", phone], ["a computer", mac]]) { assert.deepStrictEqual(r.errors, [], "no error on the page"); for (const [n, at] of Object.entries(r.turn)) { assert.ok(at[0][0] >= 3, who + ", " + n + ": scrolled, " + JSON.stringify(at)); for (const k of at.slice(1)) assert.ok(Math.abs(k[0] - at[0][0]) <= 1, who + ", " + n + ": the first name in sight, by its place in the list, " + JSON.stringify(at)); } }
});

test("the keyboard alone on a long list, in a narrow window of a computer: Tab down the names and Shift+Tab back up, each one stands clear of the card's bar and of its foot (check round 3 of the new height: the rule that keeps them from under the bar was in no test)", async () => {
  const r = await probe({ width: 460, height: 560, touch: false, tabs: true }); assert.deepStrictEqual(r.errors, [], "no error on the page"); assert.deepStrictEqual(Object.keys(r.tabs), ["copy-who", "folder"]);
  for (const [n, t] of Object.entries(r.tabs)) { assert.deepStrictEqual([...t.down, ...t.up].filter(([, s]) => s !== "clear" && s !== "bar"), [], n + ": a name covered (its top and bottom, the bar's end, the foot)"); const far = Math.max(...t.down.map(([k]) => k)), back = t.up[t.up.length - 1][0]; assert.ok(far >= 11 && back <= far - 10, n + ": down to " + far + " and back up to " + back); }
});

test("a small pull lets the card back where it stood, and a card pulled away opens again at its own place with nothing left on it", async () => {
  each(await phoneRun(), (n, c) => {
    const p = c.smallPull; assert.ok(p.up && p.back && !p.left && !p.dim, n + ": back after a small pull, " + JSON.stringify(p));
    const [up, at] = c.again; assert.ok(up && Math.abs(at.top - c.stand.top) < 0.6 && !at.transform && !at.dim, n + ": opened again, " + JSON.stringify(c.again));
  });
});

test("what is longer than its card scrolls under a finger and a wheel, the card itself still; its words scrolled, a pull on its title moves the card and it opens again at its top", async () => {
  const phone = await phoneRun(), [small, mac] = await restRun();
  each(phone, scrolled); each(small, scrolled); each(mac, scrolled); assert.ok(phone.cards["copy-who"].scroll && phone.cards.folder.scroll, "the long lists are longer than the screen");
});

test("a long card's cross is never a part of what scrolls: on an iPhone a touch on anything inside a list that still glides only stops it, so a tap on the cross right after a flick would do nothing (check round 2 of the new height, measured on the iOS 27.2 simulator: with the whole card scrolling, Copy workout to took two taps to close, where it had taken one)", async () => {
  const { cards } = await phoneRun(), long = Object.entries(cards).filter(([, c]) => c.scroll && c.scroll.room > 60);
  assert.deepStrictEqual(long.filter(([, c]) => c.scroll.xIn).map(([n, c]) => n + " " + c.scroll.room), [], "its cross glides with its list"); for (const n of ["copy-who", "folder"]) assert.ok(long.some(([k]) => k === n), n + " is longer than his screen");
});

test("the keyboard up: the box typed in and its button stand above the keys, a card at full height stays where it is, and the keys away again each is as it was", async () => {
  const ROOM = { text: 140, "text-client": 140, instructions: 140, note: 90, "note-client": 90, "new-client": 48 };   // the box keeps its room with the keys up (his iPhone): lines to write in (check round 1: 143 points could shrink to 96 and no test saw it)
  let n0 = 0; each(await phoneRun(), (n, c) => { const k = c.keys; if (!k) return; n0++;
    assert.ok(k.focused && k.boxTop >= 0 && k.boxBottom <= k.keysAt && k.boxH >= (ROOM[n] || 24), n + ": its box, " + JSON.stringify(k));
    for (const b of k.buttons) assert.ok(b.hit && b.bottom <= k.keysAt, n + ": its button over the keys, " + JSON.stringify(b));
    if (c.stand.top === 0) assert.ok(k.stood, n + ": at full height already, the card does not move for the keys"); assert.ok(Math.abs(c.keysGone.top - k.before) < 0.6 && !c.keysGone.pad, n + ": the keys away, " + JSON.stringify(c.keysGone)); });
  assert.ok(n0 >= 9, "the cards with a box: " + n0);
});

test("a long text on every phone, the keys up: the box of Add instructions and Edit text keeps three lines at least, and its button stands over the keys once the card is drawn up", async () => {
  const r = await probe({ boxes: [[375, 647, 387, 0], [375, 553, 293, 0], [320, 568, 315, 0], [320, 568, 315, 20], [320, 480, 227, 24]] });
  assert.deepStrictEqual(r.errors, [], "no error on the page"); assert.strictEqual(r.boxes.length, 15);
  for (const b of r.boxes) { const at = JSON.stringify(b); assert.ok(b.up, at); assert.ok(b.rest.box[1] - b.rest.box[0] >= 95, "three lines (check round 2 of the new height: 24 to 87 points were left with the rule taken out, and no test saw it): " + at); assert.ok(b.end.box[0] >= 0 && b.end.box[1] <= b.keys && b.end.button[1] <= b.keys, "drawn up, the box's end and its button over the keys: " + at); }
});

test("Alternatives on every phone, the keys up and a name begun: the names to pick stand over the keys with the box, a name and a half at least once the card is drawn up, the card stays where it was drawn as more is typed, and rubbed out they leave no empty room (check round 1 of the new height: the list kept the height of the box alone, and a small phone showed no name)", async () => {
  const r = await probe({ names: [[402, 812, 416, 0], [375, 647, 343, 0], [375, 647, 343, 24], [375, 553, 249, 0], [320, 568, 251, 0], [320, 568, 251, 20], [360, 560, 270, 20]] });
  assert.deepStrictEqual(r.errors, [], "no error on the page"); assert.strictEqual(r.names.length, 7);
  for (const n of r.names) { const at = JSON.stringify(n); assert.ok(n.inner <= 0, "the box alone: the list is no shorter than its own row, a finger on it moves nothing inside it (check round 3: two points short, its own borders): " + at); assert.ok(n.up && n.rest.names >= 5, "the names: " + at); if (!n.root) assert.ok(n.rest.box && n.rest.shown >= 35, "as it stands, the box and a name: " + at); assert.ok(n.end.box && n.end.shown >= 70, "drawn up: " + at); assert.ok(n.gone <= 2, "rubbed out: " + at); assert.ok(Math.abs(n.typed[1] - n.typed[0]) <= 20 && n.more.box && n.more.shown >= n.end.shown - 2, "one more letter leaves the card where it was drawn, the names in sight (check round 2: each letter threw it back to its top; the browser itself may bring the box out from under the bar, 18 points): " + at); }
  assert.ok(r.names.filter((n) => n.typed[0] >= 20).length >= 4, "a small phone's card has somewhere to be drawn to: " + JSON.stringify(r.names.map((n) => n.typed)));
});
