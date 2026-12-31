// The low cards: Finish early (and Skip) on an exercise, a superset, a giant set; Skip this workout? in both views and Late Cancel; a name to type (New
// Folder, Rename, a parent's name). The owner's ask of 30 Dec 2026, over "Finish this exercise?" as it was, a card that slid up with a big title at the
// left, a line across and Cancel under its button: "i have cards sliding from bottom .. I just need it unified .. if it slides I dont want cancel but X
// and slide town to close it ... make sure it all has consistant design with my app"; "I still want all the options I had now"; "When I click on it can it
// be slightly more transparent ... so it looks different from the button"; and after the pictures of it low and as tall as the other cards: "Card stays
// low .. it think it's better". So: the head of every other card (the cross at the left, the title in the middle), its colours, round grey buttons, no
// line, no Cancel, every reason and button as before, the picked reason in the app's purple seen through; and never as tall as the others.
// The page itself in headless Chrome: low-cards-probe.mjs, in parts side by side, each a process of its own. What they share with every card (how high
// each stands, the slide, the pull, Escape, two quick taps, the grey of a pressed row) is in sheet-height, card-slide and every-card.test.js.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const probe = (o) => new Promise((done, no) => execFile(process.execPath, [path.join(here, "low-cards-probe.mjs"), JSON.stringify(o)], { encoding: "utf8", timeout: 200000, maxBuffer: 1 << 26 }, (e, out) => { try { const r = JSON.parse(out.trim().split("\n").pop()); if (r.error) no(new Error(r.error)); else { const { errors, release, ...rest } = r; assert.deepStrictEqual(errors, [], "no error on the page"); done(rest); } } catch (x) { no(e && e.killed ? new Error("the probe was stopped after 200 s (a Mac this busy?): " + JSON.stringify(o)) : e || x); } }));
const once = (fn) => { let got; return () => (got ||= fn()); }, SMALL = { width: 320, height: 568, root: 24 }, MAC = { width: 1280, height: 800, touch: false };
const looks = once(async () => { const [dark, light, small, mac] = await Promise.all([{ dark: true }, {}, { dark: true, ...SMALL }, { dark: true, ...MAC }].map((o) => probe({ what: "look", ...o }))); return { dark, light, small, mac }; });   // the owner's iPhone in both looks, the smallest phone at the largest Text Size, a Mac
const rest = once(async () => { const [tick, hands, ways, macWays, keys, smallKeys, own] = await Promise.all([{ what: "tick", only: ["superset", "giant", "skip superset"] }, { what: "hands", only: ["giant", "skip workout", "parent"], ...SMALL }, { what: "ways", dark: true }, { what: "ways", ...MAC }, { what: "keys", only: ["folder", "parent"] }, { what: "keys", only: ["folder", "parent"], keys: 315, ...SMALL }, { what: "look", only: ["finish"], theme: "dark" }].map(probe)); return { tick, hands, ways, macWays, keys, smallKeys, own }; });
const slow = once(async () => { const [hers, his, mac] = await Promise.all([{ what: "twice", only: ["finish", "superset", "skip exercise", "skip workout, client"], more: true }, { what: "twice", only: ["skip workout", "late cancel", "folder", "rename", "parent"] }, { what: "twice", only: ["finish"], more: true, ...MAC }].map(probe)); return { hers, his, mac }; });
const WHY = ["Short on Time", "Fatigue", "Discomfort", "Other"], SKIP = ["Sick", "Injury", "No Time", "Travelling", "Rest Day", "Other"];
// each card's title and every button on it but the cross, top to bottom, first as it opens and then with one of its list ticked: all of what the old card had, but its Cancel
const HAS = {
  finish: [["Finish this exercise?", [...WHY, "Finish & Move On"]]],
  superset: [["Finish Early", ["Select All", "ABarbell Bent-Over Row1 of 3", "BPush-Up1 of 3", ...WHY, "Skip Superset"]], ["Finish 1 exercise?", ["Select All", "ABarbell Bent-Over Row1 of 3", "BPush-Up1 of 3", ...WHY, "Finish Selected", "Skip Superset"]]],
  giant: [["Finish Early", ["Select All", "ARomanian Deadlift2 of 3", "BWalking Lunge2 of 3", "CStep-Up2 of 3", "DPlank2 of 3", ...WHY, "Skip Giant Set"]], ["Finish 1 exercise?", ["Select All", "ARomanian Deadlift2 of 3", "BWalking Lunge2 of 3", "CStep-Up2 of 3", "DPlank2 of 3", ...WHY, "Finish Selected", "Skip Giant Set"]]],
  "skip exercise": [["Skip this exercise?", [...WHY, "Skip"]]], "skip superset": [["Skip Exercises", ["Select All", "APush-Up0 of 3", "BStep-Up0 of 3", ...WHY, "Skip Superset"]], ["Skip 1 exercise?", ["Select All", "APush-Up0 of 3", "BStep-Up0 of 3", ...WHY, "Skip Selected", "Skip Superset"]]],
  "skip workout": [["Skip this workout?", [...SKIP, "Skip Workout"]]], "skip workout, client": [["Skip this workout?", [...SKIP, "Skip Workout"]]], "late cancel": [["Late Cancel?", [...SKIP, "Late Cancel"]]],
  folder: [["New Folder", ["Add"]]], rename: [["Rename Folder", ["Save"]]], parent: [["Alexandria’s Parent or Guardian", ["Add"]]],
};
const every = async (fn) => { for (const [where, cards] of Object.entries(await looks())) { assert.deepStrictEqual(Object.keys(cards), Object.keys(HAS), where); for (const [n, c] of Object.entries(cards)) for (const k of ["first", "ticked", "picked"]) if (c[k]) fn(where, n, c[k], k, c); } };

test("each low card has the cross every other card has, at the same place, in place of its Cancel: one way out in sight, told to VoiceOver as Cancel, no line across the card; on the owner's iPhone light and dark, the smallest phone at the largest Text Size, a Mac", async () => {
  await every((where, n, c, k) => { const at = where + ", " + n + ", " + k + ": "; assert.ok(c.up, at + "up"); assert.strictEqual(c.crosses, 1, at + "one cross");
    assert.deepStrictEqual([c.cross.at, c.cross.says, c.cross.words, c.cross.mark, c.cross.role], k === "picked" ? [c.cross.at, "Cancel", "", 1, "BUTTON"] : [[16, 16, 44, 44], "Cancel", "", 1, "BUTTON"], at + JSON.stringify(c.cross)); assert.ok(c.cross.hit && c.cross.first, at + "under a finger, and the first thing a keyboard or VoiceOver comes to");
    assert.deepStrictEqual([c.cross.at[0], c.cross.at[1]], [16, 16], at + "there however far its words are scrolled"); assert.deepStrictEqual(c.buttons.filter((b) => /cancel|keep/i.test(b) && b !== "Late Cancel"), [], at + "no Cancel"); assert.deepStrictEqual(c.lines, [], at + "a line"); });
});

test("\"I still want all the options I had now\": every reason, every row of the list and every button of the old card, in the same order and words", async () => {
  const seen = {}; await every((where, n, c, k) => { const want = HAS[n][k === "first" ? 0 : HAS[n].length - 1]; assert.deepStrictEqual([c.title.text, c.buttons], want, where + ", " + n + ", " + k); (seen[n] ||= []).push(c.says.join(" | ")); });
  assert.deepStrictEqual(seen.finish[0], "2 of 3 sets completed. | What you logged stays saved. The remaining 1 set will stay incomplete. | Reason (Optional)"); assert.ok(seen.superset[0].endsWith(" | Select Exercises to Finish") && seen["skip superset"][0].endsWith(" | Select Exercises to Skip"), "nothing ticked: the words where its button comes");
});

test("its title stands in the middle of the bar at every card's own size, beside the cross and whole: a long one, or large letters, take a second line, never \"…\"; no word of the card is cut", async () => {
  let lines = 0; await every((where, n, c, k) => { const at = where + ", " + n + ", " + k + ": "; assert.deepStrictEqual([c.title.size, c.title.whole, c.title.clear >= 9.9, Math.abs(c.title.mid) <= 0.6], [17, true, true, true], at + JSON.stringify(c.title)); assert.deepStrictEqual(c.cut, [], at + "cut"); if (where === "small") lines = Math.max(lines, c.title.lines); else assert.ok(c.title.lines === 1, at + c.title.lines + " lines"); for (const [w, room] of c.letters) assert.ok(Math.abs(w - 20) < 0.2 && room >= 6, at + "a row's letter and its name apart, however large the letters (at the largest they touched): " + [w, room]); });
  assert.ok(lines >= 2, "the largest letters need more than one line, or this looked at nothing");
});

test("\"Card stays low .. it think it's better\": on the owner's iPhone each is only as tall as its words, at the screen's foot, the page in sight above it, nothing to scroll, even a giant set's; on a Mac a card at the foot of the window", async () => {
  await every((where, n, c, k) => { const at = where + ", " + n + ", " + k + ": "; assert.ok(/(^| )low( |$)/.test(c.mark) && !/(^| )tall( |$)/.test(c.mark), at + c.mark); assert.strictEqual(c.foot, 0, at + "at the foot"); if (where !== "small") { assert.ok(c.card[1] >= 60, at + "its top at " + c.card[1]); assert.strictEqual(c.longer, 0, at + "nothing to scroll"); } });
  const { dark } = await looks(); for (const [n, top] of [["finish", 380], ["skip exercise", 400], ["skip workout", 340], ["folder", 530], ["parent", 470]]) assert.ok(dark[n].first.card[1] >= top, n + ": " + dark[n].first.card[1]);
});

test("the reasons are round grey buttons, two beside each other, or all under each other where the longest would not fit in half the card (a large Text Size): each as wide as the next, its words whole; the main button under them, as wide as the card's words", async () => {
  await every((where, n, c, k) => { const at = where + ", " + n + ", " + k + ": ", l = c.reasons, w = c.main.at[2]; assert.strictEqual(c.main.at[0], 16, at); if (/folder|rename|parent/.test(n)) { assert.deepStrictEqual([l.length, c.field.round, c.field.at[2]], [0, "26px", w], at + "the box as round and as wide as the button"); return; }
    assert.strictEqual(l.length, n.startsWith("skip workout") || n === "late cancel" ? 6 : 4, at); assert.strictEqual(c.round, "25px", at); const cols = new Set(l.map((r) => r[0])).size; assert.strictEqual(cols, where === "small" ? 1 : 2, at + "beside each other"); for (const [j, r] of l.entries()) { assert.ok(Math.abs(r[2] - (cols === 2 ? (w - 8) / 2 : w)) < 0.6 && r[3] >= 50, at + r); if (j >= cols) assert.ok(Math.abs(r[1] - l[j - cols][1] - l[j - cols][3] - 8) < 0.6, at + "8 between the rows"); }
    assert.ok(c.main.at[1] > l[l.length - 1][1] + 50, at + "under them"); });
});

test("\"slightly more transparent ... so it looks different from the button\": the picked reason wears the app's purple seen through, plainly another colour than the solid button under it and than the grey ones beside it, its words easy to read, light and dark, whichever way the dark comes (the phone's, Settings'); another picked takes its place, and a tap on it again leaves none", async () => {
  const far = (a, b) => a.reduce((s, x, k) => s + Math.abs(x - b[k]), 0), { dark, light } = await looks(), { own } = await rest(); let n0 = 0;
  await every((where, n, c, k, all) => { if (k !== "picked") return; n0++; const at = where + ", " + n + ": ", p = c.picked; assert.ok(p, at + "picked"); assert.deepStrictEqual([p.word, p.pressed, p.weight], [n.startsWith("skip workout") || n === "late cancel" ? "No Time" : "Discomfort", "true", "600"], at); assert.ok(/^rgba\(111, 107, 153, 0\.\d+\)$/.test(p.own), at + "the purple, seen through: " + p.own); assert.ok(far(p.ground, c.rest.ground) >= 40, at + "beside the others' grey: " + p.ground + " / " + c.rest.ground); if (!all.ticked) { assert.deepStrictEqual(c.main.ground, [111, 107, 153], at + "the button solid"); assert.ok(far(p.ground, c.main.ground) >= 100, at + "beside the button: " + p.ground); } assert.ok(p.ratio >= 4.5 && c.rest.ratio >= 4.5, at + "its words on it, " + p.ratio + " and " + c.rest.ratio);
    assert.deepStrictEqual([all.moved.filter((x) => x === "true,true").length, all.moved[1], all.none.filter((x) => x !== "false,false"), all.still], [1, "true,true", [], true], at + "one at a time, and none again: " + JSON.stringify([all.moved, all.none])); });
  assert.strictEqual(n0, 32, "eight cards with reasons, four times"); assert.notDeepStrictEqual(dark.finish.picked.picked.ground, light.finish.picked.picked.ground); assert.deepStrictEqual([own.finish.picked.picked.own, own.finish.picked.picked.ink], [dark.finish.picked.picked.own, dark.finish.picked.picked.ink], "Dark chosen in Settings on a phone in light");
});

test("a tick in a superset's list turns the words above it, and nothing under the finger moves: its rows, the reasons and both buttons stay where they are, the button as tall as the words it takes the place of; the card's top alone goes up or down by a line", async () => {
  const { tick } = await rest(); assert.deepStrictEqual(Object.keys(tick), ["superset", "giant", "skip superset"]);
  for (const [n, l] of Object.entries(tick)) { assert.ok(l.length >= 4, n); const tops = l.map((s) => s.top); for (const s of l) assert.deepStrictEqual([s.rows, s.all, s.go, s.tall, s.foot], [l[0].rows, l[0].all, l[0].go, l[0].tall, 0], n + ": " + JSON.stringify(s)); assert.ok(Math.max(...tops) - Math.min(...tops) <= 26, n + ": the card's top " + tops); }
});

test("a card longer than its phone (the smallest, the largest letters): its bar stays at the top with the cross in it, see-through as soon as something goes under it, nothing pressed through it; a pull on its words scrolls them back, a small one on the bar lets it back where it stood, a long one closes it, its words scrolled or not", async () => {
  const { hands } = await rest(); assert.deepStrictEqual(Object.keys(hands), ["giant", "skip workout", "parent"]); assert.ok(hands.giant.room > 300 && hands["skip workout"].room > 100, "longer than the phone: " + JSON.stringify([hands.giant.room, hands["skip workout"].room]));
  for (const [n, r] of Object.entries(hands)) { const long = r.room > 60; assert.deepStrictEqual(r.veil, long ? [[0, 0, 16, 16, 0], [5, 0.5, 16, 16, 0], [10, 1, 16, 16, 0], [60, 1, 16, 16, 0]] : Array(4).fill([0, 0, 16, 16, 0]), n + ": scrolled by, the veil, the cross, the bar's height"); assert.deepStrictEqual([r.through, r.words, r.nudge, r.pulled], [[], [true, true, ""], [true, long ? 60 : 0, ""], true], n + ": " + JSON.stringify(r)); }
});

test("a name to type: the cross, Escape, the dim beside it and a pull down all say no, and leave nothing behind; its button gives the name, its blanks taken off, and waits for one; a keyboard goes round the button, the cross and the box, and Enter on the cross closes it", async () => {
  const { ways, macWays } = await rest(), no = [true, false, false, 0, "sheet-bg"];
  assert.deepStrictEqual([ways.cross, ways.escape, ways.dim, ways.pull, macWays.cross, macWays.escape, macWays.dim, macWays.enter], Array(8).fill(no)); for (const w of [ways, macWays]) { assert.deepStrictEqual(w.yes, [true, "Rehab, week 2", false, 0, "sheet-bg"]); assert.deepStrictEqual(w.empty, [true, 0, 1], "nothing typed: Add waits, no Cancel, the cross"); }
  assert.deepStrictEqual(macWays.tabs, ["askYes", "askX", "askInput", "askYes"]);
  let boxes = 0; await every((where, n, c, k) => { if (!c.field) return; boxes++; assert.ok(c.field.hint >= 4.5, where + ", " + n + ": the empty box's word reads (the page's pale one was 1.5 to 1 on the white box): " + c.field.hint); }); assert.ok(boxes >= 12, "every name's card, each time: " + boxes);
});

test("a slow second tap on the spot of a card's cross, or anywhere on the place of the button that answers it, 0.4 to 0.7 s on, the card still going down or just gone, presses nothing behind it: over Complete Last Set it logged a set, unasked; a tap beside that spot, a key, the spot itself a second on, and what is seen through the dim, tapped again once the card has gone, work as ever; and from Skip Workout, where the keyboard starts, Tab goes to the cross, never to the page behind", async () => {
  const { hers, his, mac } = await slow(), logged = (r) => JSON.parse(r.now)[0][0][0] - JSON.parse(r.was)[0][0][0]; let n0 = 0;
  for (const [who, cards] of Object.entries({ hers, his, mac })) for (const [n, r] of Object.entries(cards)) if (n !== "more") { n0++; assert.deepStrictEqual([r.cross.got, r.cross.typing, r.cross.up, r.cross.now], [1, false, false, r.cross.was], who + ", " + n + ", the cross: " + JSON.stringify(r.cross)); for (const k of ["main", "wide"]) if (r[k]) assert.deepStrictEqual([r[k].got, r[k].typing, r[k].up], [1, false, false], who + ", " + n + ", its button, " + k + ": " + JSON.stringify(r[k])); }
  assert.strictEqual(n0, 10); for (const { finish, more } of [hers, mac]) { assert.match(finish.cross.under, /complete/, "the cross stood over Complete Last Set"); assert.match(more.late.under, /complete/); assert.deepStrictEqual([more.late.got, logged(more.late), logged(more.beside), logged(more.after), logged(more.dim)], [1, 0, 1, 1, 1], JSON.stringify(more)); }
  assert.strictEqual(logged(mac.more.key), 1, "Enter on it, 60 ms after the cross"); assert.deepStrictEqual(mac.more.tabs, ["skKeep", "Sick"]);
});

test("the question in the middle of the screen, the same card asked for something else, is as it was: Cancel under its button, no cross and no bar there for an eye, a finger, Tab or VoiceOver, its title at the left", async () => {
  const { ways, macWays } = await rest(); for (const w of [ways, macWays]) { assert.deepStrictEqual(w.question, { cross: 0, bar: "contents", veil: 0, cancel: "Cancel 1", title: ["left", "600"], focus: "askNo" }); assert.deepStrictEqual(w.no, [true, false, false, 0, "sheet-bg mid"]); }
});

test("with the keyboard up a name's card stands on it, the cross in reach, the box above the keys, and on the owner's iPhone its button too; it stands where it stood once they have gone", async () => {
  const { keys, smallKeys } = await rest(); for (const [where, r] of [["iPhone", keys], ["small", smallKeys]]) for (const [n, k] of Object.entries(r)) { const at = where + ", " + n + ": " + JSON.stringify(k); assert.ok(k.typing, at); assert.ok(k.up.cross[0] >= 0 && k.up.cross[2] && k.up.box[2] && k.up.box[1] <= k.keys && k.up.cross[1] <= k.up.box[0], at); if (where === "iPhone" || n === "folder") assert.ok(k.up.yes[2] && k.up.yes[1] <= k.keys, at); assert.deepStrictEqual(k.after, k.before, at); }
});
