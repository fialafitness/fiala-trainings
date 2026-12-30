// v415. His asks of 30 Dec 2026: "Make exercise database and the exercise show match too" (an exercise is Dumbbell Bench Press in the Exercise Database and in every
// workout, whatever letters the workout has kept it in) and "use it like Apple for every button in my app ... everywhere on my app .. all 3 dots buttons etc".
// Every page, card and menu of page-tour.js is opened in his view and in the clients' app, with the names kept in small letters, as his clients' workouts have
// held them for months: none of them shows so anywhere (words, boxes, what VoiceOver reads), no button, menu row, title or settings row has small letters, and
// what the workouts keep is as it was. In headless Chrome (names-shown-probe.mjs). Fails on v414, which showed "Dumbbell bench press" and "Delete workout".
import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js"; import { KEPT, OWN } from "./page-tour.js"; import { good, sentence } from "./caps.js"; import { titled } from "../app/util.js";
const here = path.dirname(fileURLToPath(import.meta.url)), memo = {}; const P = (who) => memo[who] || (memo[who] = JSON.parse(execFileSync(process.execPath, [path.join(here, "names-shown-probe.mjs"), who], { encoding: "utf8", timeout: 600000, maxBuffer: 1 << 28 }).trim().split("\n").pop()));
// small letters that are right: counts and units, a value's own words, what a row does, his and his clients' typed words, a message's time
const COUNT = /^(?:\u00b7 |In )?\d[\d,]*(?: of \d+)? (?:a week|days?|weeks?|months?|workouts?|exercises?|sets?|sessions?|matches|match)(?: ago| left)?(?: \u00b7 .+)?$/;
const STAY = [/^(?:workouts|lb|kg|now|of \d+)$/, /^from [\d.]+ lb \u00d7 \d+$/, /^Weights in (?:lb|kg)$/, /^Also today: /, /^(?:Missed )?\u00b7 planned for /, /^Coach Only \u00b7 2 sessions or 3 days left$/, / \u00b7 1 note(?: and 1 answer)?$/, /^Left knee$/, /^Save a copy to this device$/, /^From a backup file$/, /@example\.com$/];
for (const [who, what, least] of [["coach", "his view", 80], ["client", "the clients' app", 43]]) {
  test("every page, card and menu of " + what + " opens (the tour itself)", () => { const r = P(who); assert.ok(!r.error, r.error); assert.deepStrictEqual(r.missing, [], "did not come up"); assert.ok(r.opened >= least, r.opened + " opened"); });
  test("an exercise reads the same everywhere in " + what + ": Dumbbell Bench Press, however the workout keeps it", () => {
    const r = P(who), as = new Map(r.names); for (const n of who === "coach" ? [...KEPT, OWN] : KEPT) assert.ok(as.has(titled(n)), "(it does show: " + titled(n) + ")");   // (and the app's own package name, 4-Week Plan)
    assert.deepStrictEqual(r.names.filter(([n]) => n !== titled(n) && n !== n.toUpperCase()).map(([n, at]) => [n, at.filter((x) => !/^add-exercise .*textarea\.name$/.test(x) && !/^add-exercise the page$/.test(x))]).filter(([, at]) => at.length), [], "shown in the letters the workout keeps");
  });
  test("every button, menu row, title and settings row of " + what + " has Apple's capitals", () => {
    const r = P(who); assert.ok(r.seen > (who === "coach" ? 1500 : 600), "(buttons were read: " + r.seen + ")");
    assert.deepStrictEqual(r.controls.filter(([t]) => /[A-Za-z]{2}/.test(t) && !good(t) && !sentence(t) && !COUNT.test(t) && !STAY.some((re) => re.test(t))), [], "small letters on a button or a title");
  });
  test("what the workouts keep is as it was after the whole tour of " + what + ": a name is only shown with its capitals", () => {
    const r = P(who); assert.deepStrictEqual(r.kept, [...KEPT, "dumbbell bench press"].sort());
  });
}
test("the exercise's page: a name he types shows its capitals once he leaves the box (Goblet Squat to Box), the line under it too, and not while he is typing; the hint says it as clients see it", () => {
  assert.deepStrictEqual(P("coach").typed, { name: "Goblet Squat to Box", typing: "heels up", sub: "Heels Up", hint: "Clients see \u201cGoblet Squat to Box\u201d with \u201cHeels Up\u201d under it." });
});
