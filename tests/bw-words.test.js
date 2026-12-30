// "BW × 12" (his ask, 29 Dec 2026: "right now when I have an exercise in bodyweight .. last time and best only shows reps .. can it say BW x 12"): Last time and Best on a set logged as Bodyweight, on the card, in
// its bubble, in the exercise looked up, the Progress tab and the monthly PDF, in both apps. The pages play in bw-words-probe.mjs (the real page, headless Chrome). Every test fails on v404 ("12 reps").
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { topSet, betterSet, bwWord, repsWords, weightIn, liftsOf, bestOf, strongerLifts } from "../app/model.js";
import { parseTtf, pdfDoc } from "../app/pdf.js";
const here = path.dirname(fileURLToPath(import.meta.url)), { fns, maps, reset } = await load();
const play = async (...a) => JSON.parse((await promisify(execFile)(process.execPath, [path.join(here, "bw-words-probe.mjs"), ...a], { encoding: "utf8", timeout: 240000 })).stdout.trim().split("\n").pop());
const both = await Promise.all([play("coach", "375"), play("client", "402")]), views = [["Coach view", both[0]], ["client's app", both[1]]], X = "\u00d7";   // the two pages side by side: half the time

test("Last time and Best say BW " + X + " 12 and BW " + X + " 14 for an exercise done in bodyweight, whole on the screen, and so does the bubble, in the Coach view and in the client's app", () => {
  for (const [who, o] of views) {
    assert.ok(!o.error, who + ": " + o.error); assert.strictEqual(o.client, who !== "Coach view");
    assert.deepStrictEqual(o.bw, [`BW ${X} 12`, `BW ${X} 14`, false, true], who); assert.deepStrictEqual(o.bubble, [`BW ${X} 14`, `BW ${X} 12`], who + ", the bubble: best, then last time");
    assert.deepStrictEqual(o.one, [`BW ${X} 1`, `BW ${X} 10`, true, true], who + ": one rep, then today's own set the best");
  }
});
test("a new best typed while the weight box still shows its grey Bodyweight turns gold as BW " + X + " 15 at once, in the day's first set too; fewer reps leave the best alone", () => {
  for (const [who, o] of views) { assert.deepStrictEqual(o.set2, [`BW ${X} 12`, `BW ${X} 15`, true, true], who); assert.deepStrictEqual(o.set1, [`BW ${X} 12`, `BW ${X} 15`, true, true], who); assert.deepStrictEqual(o.set2less, [`BW ${X} 12`, `BW ${X} 14`, false, true], who); }
});
test("what was logged is what it says: BW+10 as written (in the client's unit when it was the other), a weight beside bodyweight; an empty weight box, a band and a hold as before", () => {
  for (const [who, o] of views) {
    assert.deepStrictEqual(o.plus, [`BW+10 ${X} 12`, `BW ${X} 15`, false, true], who); assert.deepStrictEqual(o.kg, [`BW+10 kg ${X} 12`, `BW+10 kg ${X} 12`, false, true], who); assert.deepStrictEqual(o.kgHome, [`BW ${X} 12`, `BW ${X} 12`, false, true], who);
    assert.deepStrictEqual(o.weight, [`BW ${X} 12`, `25 lb ${X} 8`, false, true], who + ": a weight still beats bodyweight"); assert.deepStrictEqual(o.mixed, ["12 reps", "12 reps", false, true], who + ": a set left empty speaks for itself, beside a Bodyweight one of that day too");
    assert.deepStrictEqual(o.empty, ["12 reps", "12 reps", false, true], who + ": nothing in the weight box may be a weight forgotten"); assert.deepStrictEqual(o.band, ["12 reps", "12 reps", false, true], who); assert.deepStrictEqual(o.hold, ["45 sec", "45 sec", false, true], who); assert.deepStrictEqual(o.set1typed, [`25 lb ${X} 8`, `25 lb ${X} 8`, false, true], who);
  }
});
test("the gold best says, as she types, what Complete set will save: a grey Band 3, BW+10 or a kilo's word in the box is never called plain Bodyweight; a set done, one typed ahead and one finished early read as kept", () => {
  for (const [who, o] of views) {
    const same = (k, words, kept, why) => assert.deepStrictEqual(o[k], { said: [[words, true], [words, true]], kept }, who + ": " + why);
    same("nowBand", "12 reps", ["BW", "Band 3", "Band 3", ""], "the set before was done with a band"); same("nowPlus", `BW+10 ${X} 12`, ["BW", "BW+10", "BW+10", ""], "the set before was done with 10 added");
    same("nowSet1", `BW+5 ${X} 15`, ["BW+5", "BW+5", "", ""], "today's set 1, not last time's plain Bodyweight"); same("nowKg", `BW+10 kg ${X} 15`, ["BW+10 kg", "", "", ""], "last time's word was in kilos");
    same("nowSet2", `BW+10 ${X} 15`, ["", "BW+10", "", ""], "last time's word of this very set, its first having none");
    assert.deepStrictEqual(o.nowTyped, { said: [[`BW ${X} 10`, false], ["12 reps", true], ["12 reps", true]], kept: ["BW", "Band 3", "", ""] }, who + ": Band 3 typed over the grey Bodyweight");
    assert.deepStrictEqual(o.cleared, { said: [[`BW ${X} 15`, true], ["15 reps", true]], kept: ["", "", "", ""] }, who + ": a set done, its Bodyweight taken out again");
    assert.deepStrictEqual(o.ahead, { said: [[`BW ${X} 10`, false], ["15 reps", true], ["15 reps", true]], kept: ["BW", "", "", ""] }, who + ": reps typed into set 3 while set 2 is the one to do");
    assert.deepStrictEqual(o.early, { said: [["15 reps", true]], kept: ["BW", "", ""] }, who + ": finished early, the superset going on");
  }
});
test("no word is ever cut: on a narrow phone at a large Text Size the card's two are as much smaller as it takes, and the bubble's stand one under the other; at the usual size nothing changes", () => {
  for (const [who, o] of views) {
    for (const [k, z] of Object.entries(o.narrow)) assert.ok(z.cut <= 0.01 && z.up && z.past <= 1 && z.size >= 10, who + ", " + k + ": " + JSON.stringify(z));
    const at = (k) => [o.narrow[k].words, o.narrow[k].stacked]; assert.deepStrictEqual([Object.keys(o.narrow).length, at("320/24 BW lb>lb"), at("320/24 BW+12.5 kg>lb"), at("402/16 BW+10 lb>lb"), at("320/24 BW+12.5 kg>lb best BW"), at("320/24 102.5 kg>lb")], [8, [[`BW ${X} 12`, `BW ${X} 14`], true], [[`BW+12.5 kg ${X} 12`, `BW+12.5 kg ${X} 14`], true], [[`BW+10 ${X} 12`, `BW+10 ${X} 14`], false], [[`BW+12.5 kg ${X} 12`, `BW ${X} 14`], true], [[`226 lb ${X} 12`, `226 lb ${X} 14`], true]], who);
    assert.strictEqual(o.narrow["402/16 BW+10 lb>lb"].size, 15, who + ": as large as ever where there is room");
    assert.deepStrictEqual(o.hair, [false, true], who + ": words a hair too long count, the browser would cut them");
    assert.ok(o.refit.length === 3 && o.refit[0] < o.refit[1] && o.refit[1] === o.refit[2], who + ": a shorter word in a longer one's place, as large as if it had stood there alone: " + o.refit);
  }
});
test("the phone turned upright with a long word on the card, a larger Text Size, Inter coming late or not at all: nothing drawn anew, the words are made to fit again, and grow back where there is room", () => {
  for (const [who, { turn: t }] of views) {
    const all = (first, ...more) => [0, [first, ...more]], usual = all(15, 15, 15), narrow = all(11.5, 11.4, 11.4);   // how far the longest is cut, and the letters of each of the three cards in sight: a done exercise resumed, a superset's two
    assert.deepStrictEqual([t.side, t.up, t.back, t.wide], [usual, narrow, usual, usual], who + ", turned: 320 points wide, sideways again, 402 (cut by 28 points at 320 where they were measured only as the card is drawn)");
    assert.deepStrictEqual([t.larger, t.asBefore], [all(16.7, 16.6, 16.6), usual], who + ", the largest Text Size and back: cut by 46 points before"); assert.deepStrictEqual(t.letters, [usual, narrow], who + ": measured again once Inter is in");
    assert.deepStrictEqual(t.own.map(([, px]) => px.length), [3, 3, 3, 1]); for (const [cut, px] of t.own) assert.ok(cut <= 0.01 && Math.min(...px) > 7, who + ", in the phone's own letters: " + JSON.stringify(t.own)); assert.deepStrictEqual(t.errs, [], who + ": and no error on the page (a ResizeObserver's loop would say so)");
  }
});
test("a bubble taller than the room over the keyboard scrolls inside, its last line in reach, and stays open; the next one is as ever", () => {
  for (const [who, o] of views) {
    assert.ok(o.tall.rows === 3 && o.tall.below > 8 && o.tall.scrolled <= 0 && o.tall.up, who + ": " + JSON.stringify(o.tall)); assert.deepStrictEqual(o.tall.rim, ["none", "none"], who + ": no pointer, which would scroll away with the lines");
    const [was, one, two, three] = o.drags; assert.ok(was[0] && was[1] === 0 && one[0] && one[1] > 40, who + ", a finger's drag: " + JSON.stringify(o.drags)); assert.deepStrictEqual([two, three, one[2]], [one, one, was[2]], who + ": more drags past its end move nothing, the page behind neither, and it stays open");
    assert.deepStrictEqual(o.after, [true, "visible", "block", "block"], who);
  }
});
test("a word logged in the other unit says it in New bests, the look up and the exercise's page too; a long value goes under the exercise's name where it would leave it no room, and stands beside it otherwise", () => {
  for (const [who, o] of views) {
    const kg = `BW+12.5 kg ${X} 12`; assert.deepStrictEqual([o.names.map((x) => x.words), o.other.lookup.toLowerCase(), o.other.page], [[kg, `25 lb ${X} 12`, kg, kg], kg.toLowerCase() + " best", kg], who);
    const under = [true, false, true, true, true], beside = [false, true, true, true, true]; assert.deepStrictEqual(o.names.map((x) => [x.under, x.beside, x.together, x.inside, x.ems >= 4.25]), [under, under, beside, beside], who + ": " + JSON.stringify(o.names));
    assert.deepStrictEqual(o.names.map((x) => [x.edge, x.under && x.gap]), [[0, 2], [0, 2], [0, false], [0, false]], who + ": the chevron at the row's edge as in every row, under the name too, the value close below it");
  }
});
test("a set with an empty weight box reads the same on the card, in the look up, on the exercise's page and in the list under it", () => {
  for (const [who, o] of views) { assert.deepStrictEqual([o.oneDay.card.slice(0, 2), o.oneDay.lookup.toLowerCase(), o.oneDay.page], [["12 reps", "12 reps"], "12 reps best", "12 reps"], who); assert.ok(o.oneDay.list.endsWith(`BW ${X} 10 \u00b7 12 reps`), who + ": " + o.oneDay.list); }
});
test("the Progress tab says it too: Getting stronger's two ends and what VoiceOver reads, an exercise looked up, and its own page", () => {
  for (const [who, o] of views) {
    assert.ok(o.strong.includes(`BW ${X} 14`) && o.strong.includes(`BW ${X} 8`) && !/\d reps\b(?! than)/.test(o.strong.replace(/6 more reps/, "")), who + ": " + o.strong); assert.ok(o.strongSay.includes(`BW ${X} 14`) && o.strongSay.includes(`BW ${X} 8`), o.strongSay);
    assert.strictEqual(o.lookup.toLowerCase(), `bw ${X} 14 best`, who); assert.strictEqual(o.page, `BW ${X} 14`, who);
  }
});
const day = (id, date, w, r, more) => ({ id, clientId: "c1", title: "Upper", date, createdAt: date + "T10:00:00.000Z", completedAt: new Date(date + "T18:00:00").toISOString(), skippedAt: null, rows: [{ id: "r" + id, name: "Pull-up", reps: "10", setsDone: r.length, weights: w, repsDone: r, unit: "lb", ...more }] });
const canon = (n) => n.toLowerCase().replace(/[^a-z]/g, ""), pdfRow = (days) => {
  reset(); const c = { id: "c1", name: "Jane Smith", unit: "lb" }; maps.clients.set("c1", c); for (const t of days) maps.trainings.set(t.id, t);
  const s = Buffer.from(fns.buildReport("2026-10", null, c).bytes).toString("latin1"), cells = [...s.matchAll(/\(((?:[^()\\]|\\.)*)\)/g)].map((m) => m[1]), at = cells.indexOf("BEST") + 1; reset(); return cells.slice(at, at + 5);
};
test("the monthly PDF: START, END and BEST of a bodyweight exercise; of two equal bests the newer, in the words of the app's own Best", () => {
  assert.deepStrictEqual(pdfRow([day("a", "2026-10-06", ["BW", "BW"], ["10", "8"]), day("b", "2026-10-13", ["BW"], ["14"]), day("d", "2026-10-20", ["BW"], ["12"])]), ["Pull-up", "3", `BW ${X} 10`, `BW ${X} 12`, `BW ${X} 14`]);
  for (const [first, then, want] of [["", "BW", `BW ${X} 12`], ["BW", "BW+10", `BW+10 ${X} 12`]]) {
    const days = [day("a", "2026-10-05", [first], ["12"]), day("b", "2026-10-12", [then], ["12"]), day("d", "2026-10-19", ["BW"], ["9"])], top = bestOf(liftsOf(days, canon, "2026-10-28", "lb").get("pullup"), "lb").top;
    assert.deepStrictEqual([pdfRow(days)[4], repsWords("", top, "lb")], [want, want], first + " then " + then);
  }
  assert.deepStrictEqual(pdfRow([day("a", "2026-10-06", ["BW+10"], ["12"], { unit: "kg" }), day("b", "2026-10-13", ["BW+10"], ["13"], { unit: "kg" })]).slice(2), [12, 13, 13].map((n) => `BW+10 kg ${X} ${n}`), "logged in kilos, the client in pounds");
  // the exercise twice on one day, in one workout or in two: both take the newest workout's first row; one weight in two units: the heavier, whichever came first
  const two = (w1, w2) => { const t = day("a", "2026-10-05", [w1], ["12"]); t.rows.push({ ...t.rows[0], id: "rb", weights: [w2] }); return [t]; }, later = (w1, w2) => [day("a", "2026-10-05", [w1], ["12"]), { ...day("b", "2026-10-05", [w2], ["12"]), createdAt: "2026-10-05T15:00:00.000Z" }];
  const lb = day("a", "2026-10-05", ["135"], ["5"]), kg = day("b", "2026-10-12", ["61.2"], ["5"], { unit: "kg" }), swap = [{ ...kg, date: lb.date, completedAt: lb.completedAt }, { ...lb, date: kg.date, completedAt: kg.completedAt }];
  for (const [days, want] of [[two("BW", ""), `BW ${X} 12`], [two("", "BW"), "12 reps"], [later("", "BW"), `BW ${X} 12`], [later("BW", ""), "12 reps"], [[day("c", "2026-10-01", ["BW"], ["12"]), ...two("", "BW")], "12 reps"], [[lb, kg], `135 lb ${X} 5`], [swap, `135 lb ${X} 5`]]) {
    const st = bestOf(liftsOf(days, canon, "2026-10-28", "lb").get("pullup"), "lb").top; assert.deepStrictEqual([pdfRow(days)[4], repsWords(st.w == null ? "" : weightIn(String(st.w), st.u, "lb") + " lb", st, "lb")], [want, want], JSON.stringify(days.map((t) => [t.date, ...t.rows.map((x) => x.weights)])));
  }
});
test("a set too long for its column in the PDF is printed in smaller letters, whole; what fits is as large as ever, and only what is still too long at 7 points is cut", () => {
  const ttf = (f) => { const b = fs.readFileSync(path.join(here, "..", "fonts", "Inter-" + f + ".ttf")); return parseTtf(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, fonts = { regular: ttf("Regular"), bold: ttf("Bold") }, text = (b) => Buffer.from(b).toString("latin1");
  const at = (s, t, bold) => { const f = bold ? fonts.bold : fonts.regular, hex = [...t].map((ch) => f.gid(ch).toString(16).padStart(4, "0")).join(""); return [...s.matchAll(/BT \/(F\d) ([\d.]+) Tf ([\d.]+) [\d.]+ Td <([0-9a-f]*)> Tj/g)].filter((m) => m[4] === hex && m[1] === (bold ? "F2" : "F1")).map((m) => [+m[2], +m[3]]); };   // each time the words are printed: the letters' size, and where they begin
  const month = (was, then) => { reset(); const c = { id: "c1", name: "Jane Smith", unit: "lb" }; maps.clients.set("c1", c); for (const [k, [w, r]] of [was, then].entries()) maps.trainings.set("t" + k, day("t" + k, "2026-10-0" + (k + 5), [w], [r], { unit: "kg" })); const s = text(fns.buildReport("2026-10", fonts, c).bytes); reset(); return s; };
  const inTable = (s, t, bold) => at(s, t, bold).filter(([, x]) => x === 289 || x === 380 || x === 471), up = month(["BW+12.5", "12"], ["BW+12.5", "100"]), same = month(["BW+102.5", "1000"], ["BW+102.5", "1000"]), W = "BW+12.5 kg " + X + " ";   // under START, END or BEST: the list of sessions below says the same words
  assert.deepStrictEqual(inTable(same, `BW+102.5 kg ${X} 1000`), [[8.8, 289], [8.8, 380], [8.8, 471]], "all three, in one size");
  assert.deepStrictEqual([inTable(up, W + "12"), inTable(up, W + "100", true), inTable(up, W + "100")], [[[10, 289]], [[9.9, 380]], [[10, 471]]], "START as ever, the green END a hair smaller and whole (it read \"BW+12.5 kg \u00d7 1\u2026\"), BEST in the thinner letters as ever");
  const doc = pdfDoc(fonts), long = "BW+a green band and a chain " + X + " 12"; doc.row([{ x: 60, text: long, maxW: 87, fit: true }, { x: 200, text: long, maxW: 87 }], { size: 10 }); const words = [...text(doc.bytes()).matchAll(/BT \/F1 ([\d.]+) Tf ([\d.]+) [\d.]+ Td <([0-9a-f]*)>/g)].map((m) => [+m[1], +m[2], m[3].endsWith(fonts.regular.gid("\u2026").toString(16).padStart(4, "0"))]);
  assert.deepStrictEqual(words, [[7, 60, true], [10, 200, true]], "never smaller than 7 points; a cell that does not ask for it is cut at its own size, as before");
});
test("the words: bodyweight however it was written, with what was added or taken off; no other word is one", () => {
  for (const s of ["BW", "bw", " Bw ", "Bodyweight", "body weight"]) assert.strictEqual(bwWord(s), "BW", s);
  for (const [s, want] of [["BW+10", "BW+10"], ["bw + 10", "BW+10"], ["BW+10 lb", "BW+10 lb"], ["BW +12.5kg", "BW+12.5 kg"], ["BW-20", "BW-20"], ["bodyweight \u2013 20 lbs", "BW-20 lb"], ["BW\u221220", "BW-20"], ["BW+2,5", "BW+2,5"]]) assert.strictEqual(bwWord(s), want, s);
  for (const s of ["", null, undefined, "25", "Band 3", "BW x 2", "BWs", "2x20", "10+BW"]) assert.strictEqual(bwWord(s), "", String(s));
  assert.strictEqual(repsWords("50 lb", { w: 50, rp: 8 }, "lb"), `50 lb ${X} 8`); assert.strictEqual(repsWords("50 lb", { w: 50, rp: null }, "lb"), "50 lb"); assert.strictEqual(repsWords("", { w: null, rp: 1 }, "lb"), "1 rep"); assert.strictEqual(repsWords("", { w: null, rp: 1, bw: "BW" }, "lb"), `BW ${X} 1`);
});
test("the word never counts: the same set is the top one, the same session the best and the same exercises the stronger ones as without it; a best matched later in the same words keeps its first day", () => {
  const plain = (r) => { const st = topSet(r, false); return st && { w: st.w, rp: st.rp }; }, blank = (r) => ({ ...r, weights: r.weights.map((w) => (bwWord(w) ? "" : w)) });
  for (const r of [{ weights: ["BW", "BW"], repsDone: ["10", "12"] }, { weights: ["BW", "20"], repsDone: ["30", "3"] }, { weights: ["BW+10", "BW"], repsDone: ["8", "9"] }, { weights: ["", "BW"], repsDone: ["9", "9"] }]) assert.deepStrictEqual(plain(r), plain(blank(r)), JSON.stringify(r));
  assert.ok(betterSet({ w: null, rp: 13 }, { w: null, rp: 12, bw: "BW" }, false) && betterSet({ w: 5, rp: 1 }, { w: null, rp: 50, bw: "BW" }, false) && !betterSet({ w: null, rp: 12, bw: "BW+10" }, { w: null, rp: 12, bw: "BW" }, false));
  assert.strictEqual(topSet({ weights: ["BW"], repsDone: ["45"] }, true).bw, undefined, "a hold says its seconds alone");
  for (const [w, want] of [[["BW", ""], undefined], [["BW", "Band 3"], undefined], [["BW+10", ""], undefined], [["", "BW"], "BW"], [["BW", "BW-20"], "BW-20"]]) assert.strictEqual(topSet({ weights: w, repsDone: ["10", "12"] }, false).bw, want, JSON.stringify(w) + ": the top set's own word, never its neighbour's");
  const L = liftsOf([day("a", "2026-10-06", [""], ["12"]), day("b", "2026-10-13", ["BW"], ["12"]), day("d", "2026-10-20", ["BW"], ["12"])], canon, "2026-10-28", "lb").get("pullup"), b = bestOf(L, "lb");
  assert.deepStrictEqual([b.top.bw, b.date], ["BW", "2026-10-13"], "BW " + X + " 12 beside the first day it was logged so");
  const best = (w, u) => { const x = bestOf(liftsOf([day("a", "2026-10-06", ["BW+10"], ["12"], { unit: "kg" }), day("b", "2026-10-13", [w], ["12"], { unit: u })], canon, "2026-10-28", "lb").get("pullup"), "lb"); return [repsWords("", x.top, "lb"), x.date]; };
  assert.deepStrictEqual([best("BW+10 kg", "lb"), best("BW+10", "lb")], [[`BW+10 kg ${X} 12`, "2026-10-06"], [`BW+10 ${X} 12`, "2026-10-13"]], "the client's unit switched: the first day that reads the same on the screen, whatever stands in the record");
  const first = (w1, w2) => bestOf(liftsOf([day("a", "2026-10-06", w1, w1.map(() => "10")), day("b", "2026-10-13", w2, w2.map(() => "10"))], canon, "2026-10-28", "lb").get("pullup"), "lb").date;
  assert.deepStrictEqual([first(["BW", "BW+10", "BW+10"], ["BW+10"]), first(["", "BW"], ["BW"]), first(["BW", ""], ["BW+10"]), first(["BW", ""], [""])], ["2026-10-06", "2026-10-06", "2026-10-13", "2026-10-06"], "the first day with any set that reads the same, not only its first of as many reps, one with no word among them");
  assert.strictEqual(strongerLifts(liftsOf([day("a", "2026-10-06", ["BW"], ["8"]), day("b", "2026-10-20", ["BW"], ["12"])], canon, "2026-10-28", "lb"), "2026-10-28").length, 1);
});
