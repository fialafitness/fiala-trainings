// One of the coach's phone alerts tapped while a slide-up card is up (phone alerts, step 2, meeting the cards of the release before it, as high as
// Apple's): the alert's workout stands there alone, whatever card was open, on its way down or half filled, and nothing of the card is left behind. Every
// card of the coach's app is tried, from card-list.js, so a new card that an alert's tap would leave standing over the workout fails here. (The client's
// app gets no alerts yet; that an alert never moves it: alerts.test.js.) What is done to each card: alert-cards-probe.mjs.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { CARDS } from "./card-list.js";
const probe = (o) => new Promise((done, no) => execFile(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "alert-cards-probe.mjs"), JSON.stringify(o)], { encoding: "utf8", timeout: 300000, maxBuffer: 1 << 26 }, (e, out) => { try { done(JSON.parse(out.trim().split("\n").pop())); } catch (_) { no(e && e.killed ? new Error("the probe was stopped after 300 s (a Mac this busy?)") : e || new Error("no answer: " + out.slice(0, 300))); } }));
let got; const run = () => (got ||= Promise.all([0, 1, 2].map((k) => probe({ part: [k, 3] }))).then((r) => { for (const x of r) assert.ok(!x.error, x.error); return { base: r[0].base, bases: r.map((x) => x.base), cards: Object.assign({}, ...r.map((x) => x.cards)), errors: r.flatMap((x) => x.errors) }; }));
const mine = CARDS.filter((c) => c.who === "coach").map((c) => c.name), stands = (r, x) => Object.fromEntries(Object.keys(r.base).map((k) => [k, x[k]]));

test("an alert tapped with no card there: its workout alone on the page (what every card below is held against)", async () => {
  const r = await run(); assert.deepStrictEqual(r.errors, [], "no error on the page"); for (const b of r.bases) assert.deepStrictEqual(b, r.base);
  const { view, sections, up, off, inert, under } = r.base; assert.deepStrictEqual({ view, sections, up, off, inert, under }, { view: "training/t77", sections: "vTraining", up: "", off: 0, inert: "", under: "the page" });
});

test("an alert tapped with any card of the coach's app open: the card is gone, its workout there, Back the client's Workouts, nothing left behind", async () => {
  const r = await run(); assert.deepStrictEqual(Object.keys(r.cards).sort(), [...mine].sort(), "every card was tried"); assert.ok(mine.length >= 20, "the coach's cards: " + mine.length);
  for (const [n, c] of Object.entries(r.cards)) { assert.ok(c.up, n + " opened"); assert.deepStrictEqual(stands(r, c.open), r.base, n + ": the page after the tap"); assert.strictEqual(c.open.asked, "", n + ": nothing in it to ask about"); assert.strictEqual(c.back, "client/c1 workouts", n + ": Back"); }
});

test("an alert tapped as a card slides away after its cross (or Cancel): the same", async () => {
  const r = await run(); for (const [n, c] of Object.entries(r.cards)) assert.deepStrictEqual(stands(r, c.going), r.base, n + ": the page after the tap");
});

test("an alert tapped over a card with words half typed: they are never lost unasked, the card's own Discard question first, or kept for its next opening; then the same", async () => {
  const r = await run(); let n = 0;
  for (const c of CARDS.filter((x) => x.who === "coach" && x.box)) {
    const o = r.cards[c.name]; assert.ok(o.typed, c.name + ": its box was typed in"); n++; assert.deepStrictEqual(stands(r, o.typed), r.base, c.name + ": the page after the tap"); assert.strictEqual(o.typed.asked, "", c.name + ": asked once");
    if (o.typed.first) { assert.strictEqual(o.typed.first, "discard", c.name + ": its own question"); assert.ok(o.stays.split(",").includes(c.id), c.name + ": the card stands under its question, " + o.stays); assert.strictEqual(o.again, o.was, c.name + ": discarded, its box as it was"); }
    else assert.strictEqual(o.again, "Half a word", c.name + ": not asked, so kept in its box for the next time");
  }
  assert.ok(n >= 6, "the cards with a box: " + n);
});
