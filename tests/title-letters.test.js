// A workout's title shows every letter whole (the owner's "Yes fix it", 30 Dec 2026, after a picture of the feet of "p", "y" and "g" cut off): under its last line, over an "Ů" or an "Å", at the hook of a "j" and in the
// corners; at rest and typed in, at every Text Size, in the Coach view and in the client's app (where it is plain words, title-tap.test.js), and nothing under it moves for it. The page plays in title-letters-probe.mjs (the real one, headless Chrome), once a view.
// All fail on the release before it but the third, which says what was right and stays so (the second only for the client's app with the focus on the title); the last one holds what this browser does not
// show (Safari's own way of measuring).
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), play = async (who) => JSON.parse((await promisify(execFile)(process.execPath, [path.join(here, "title-letters-probe.mjs"), who], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 24 })).stdout.trim().split("\n").pop());
const [coach, client] = await Promise.all([play("coach"), play("client")]), views = [["Coach view", coach, 8], ["client's app", client, 4]];   // the two pages side by side; the gap between the title and the day under it
const box = (o, state) => (state === "typed" && o === coach ? [13, 9, -26] : [1, 1, -2]);   // where its words begin in its row, across and down, and how much narrower than the row they may be: a box only where someone types in it
const asWords = (x) => x.row >= Math.max(32, x.words) - 0.6 && x.row < Math.max(32, x.words) + 1;   // the browser measures words in whole points, and this one rounds 37.08 up to 38

test("every letter of a workout's title is whole, at rest and typed in, at every Text Size and on the narrowest phone too: its feet on the last line, a \"j\" that begins a line, a ring over a capital, circled numbers and Hindi letters, the grey ask of an untitled one", () => {
  for (const [who, o] of views) {
    assert.ok(!o.error, who + ": " + o.error); assert.deepStrictEqual(o.errs, [], who); assert.strictEqual(o.pics.length, 2 * (6 * 5 + 2 * 3), who);
    for (const x of o.pics) { assert.ok(x.same && x.ink > 1500, who + ", " + x.k + ": photographed, " + x.ink + " dots of ink"); assert.strictEqual(x.on, x.state === "typed", who + ", " + x.k); assert.strictEqual(x.lost, 0, who + ", " + x.k + ": " + x.lost + " dots of its letters cut off"); assert.ok(x.scrolled === 0 && x.over <= 0, who + ", " + x.k + ": nothing to scroll in its box"); }
    assert.ok(o.pics.some((x) => x.lines === 3) && o.pics.some((x) => x.lines === 1), who + ": titles of one line and of three");
  }
});
test("the letters stand where they stood, and so does all that is under them: a point inside the page's edge, a line of the usual size 32 points tall, anything longer as tall as its words; in the client's app with the focus on it too", () => {
  for (const [who, o, gap] of views) {
    const rest = o.pics.filter((x) => x.state === "rest"); for (const x of o === client ? o.pics : rest) { assert.deepStrictEqual([x.x, x.y, x.wide, x.next], [...box(o, "rest"), gap], who + ", " + x.k); assert.ok(asWords(x), who + ", " + x.k + ": " + x.row + " points for " + x.words + " of words"); }
    assert.strictEqual(rest.find((x) => x.k === "402 16 one rest").row, 32, who);
    for (const [i, u] of o.under.entries()) { const x = rest[i]; assert.strictEqual(u.k + " rest", x.k); assert.deepStrictEqual([u.after.x, u.after.y, u.after.row, u.after.next, u.after.foot], [x.x, x.y, x.row, x.next, x.foot], who + ", " + u.k + ": left as it was found"); }
  }
});
test("typed in, in the Coach view, it is the box it was: 12 points before its letters, 8 above them, 6 under the last line, round corners", () => {
  for (const x of coach.pics.filter((x) => x.state === "typed")) { assert.deepStrictEqual([x.x, x.y, x.wide, x.next], [...box(coach, "typed"), 8], x.k); assert.ok(x.row >= x.words + 15.5 && x.row <= x.words + 17, x.k + ": " + x.row + " points for " + x.words + " of words"); assert.ok(x.foot >= 5.5, x.k + ": " + x.foot + " under its last line"); }
  const { round, x, fill, ring } = coach.look.typed; assert.deepStrictEqual([round, x], ["14px", 0]); assert.notStrictEqual(fill, "rgba(0, 0, 0, 0)"); assert.notStrictEqual(ring, "rgba(0, 0, 0, 0)");
});
test("the box goes at once as it is left: at rest it is wider by the room round the letters, and a box still fading would be seen to swell", () => {
  for (const [who, o] of views) for (const k of ["rest", "leaves", "gone", ...(o === client ? ["typed"] : [])]) assert.deepStrictEqual([o.look[k].round, o.look[k].fill, o.look[k].ring, o.look[k].anims], ["0px", "rgba(0, 0, 0, 0)", "rgba(0, 0, 0, 0)", 0], who + ", " + k);
});
test("typed letter by letter, the box grows with the line that begins and never holds back a letter; what is typed is the workout's name (the Coach view: the client's app only reads it)", () => {
  assert.deepStrictEqual(coach.typing.map((x) => [x.says, x.lines]), [["Leg day", 1], ["Leg day, gripping and", 1], ["Leg day, gripping and jumping, pulling", 2], ["Leg day, gripping and jumping, pulling yoga gym", 2]]);
  for (const x of coach.typing) { assert.ok(x.row >= x.words + 15.5 && x.row <= x.words + 17, x.says + ": " + x.row + " points for " + x.words); assert.ok(x.over <= 0 && x.scrolled === 0, x.says); }
  assert.deepStrictEqual([coach.typed.title, coach.typed.row, coach.typed.y], ["Leg day, gripping and jumping, pulling yoga gym", 60, 1]); assert.ok(client.typing.every((x) => x.says === "Leg"), "the client's app takes no letter");
});
test("another Text Size while the workout stands open, there and back: the box follows the letters", () => {
  for (const [who, o] of views) { assert.deepStrictEqual(o.sizes.map((x) => x.root), [24, 17.92, 16], who); for (const x of o.sizes) { assert.ok(asWords(x), who + ", " + x.root + ": " + x.row + " points for " + x.words); assert.ok(x.foot >= 1.4, who + ", " + x.root + ": " + x.foot + " under its last line"); } assert.ok(o.sizes[0].words > o.sizes[2].words * 1.4, who + ": the letters did grow"); }
});
test("a page that scrolls by a hair and stands at its end is not pulled up as its title is tapped or typed in (its box is let go to be measured, and the page is shorter for that moment)", () => {
  for (const [who, o] of views) { const [stood, tapped, end, one, two] = o.end; assert.ok(stood > 0 && (o === client ? end === stood : end > stood), who + ": " + o.end); assert.strictEqual(tapped, stood, who + ": the focus on it, " + o.end); assert.deepStrictEqual([one, two], [end, end], who + ": typed in, " + o.end); }   // (in the client's app its box does not grow, and the page neither)
});
test("as the title is left with the page at its very end, the cards stay where they stand on the screen (they fell by a line of a long title)", () => {
  for (const [who, o] of views) for (const [k, [scrolls, typed, left]] of o.endLeft.entries()) { assert.ok(scrolls, who + ", " + k + ": the page scrolls"); assert.ok(Math.abs(left - typed) <= 0.5, who + ", " + k + ": " + typed + ", then " + left); }
});
test("the room under the last line is in the box's height, never a padding: Safari's scrollHeight leaves a bottom padding out under a grey ask of two lines (an untitled workout on a phone), so what is under it would move up and the ask lose its feet as it is typed in; and one line of main.js measures the title, wherever it is measured", () => {
  const css = fs.readFileSync(path.join(here, "../index.html"), "utf8"), js = fs.readFileSync(path.join(here, "../app/main.js"), "utf8"), rule = (s) => { const at = css.indexOf("\n  " + s + " {"); assert.ok(at > 0, s); return css.slice(at, css.indexOf("}", at)); };
  assert.ok(/ padding: 8px 8px 0;/.test(rule(".ttl .title")) && / margin: -8px;/.test(rule(".ttl .title")), "at rest: 8 points of room given back by the margins, the 8 under it the two edges and the 6 titleTall adds"); assert.ok(/ padding: 8px 12px 0;/.test(rule(".ttl .title:focus:not([readonly])")) && / margin: 0;/.test(rule(".ttl .title:focus:not([readonly])")), "typed in");
  assert.strictEqual(js.split("const titleTall = ").length, 2); assert.strictEqual((js.match(/titleTall\(/g) || []).length, 2, "fitTitle and regrowNames"); assert.strictEqual((js.match(/fitTitle\(/g) || []).length, 3, "a drawing, a letter typed, the box tapped or left"); assert.ok(!/Math\.max\(32,/.test(js), "no other measure of it");
});
