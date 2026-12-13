// v377, About (his picks of 12 Dec 2026, after the pictures in .claude/mockups/client-brief/: "Yes, one page", the name About, "like icons" and "i dont
// need the watch out for", About-three-looks.jpg and About-icons-rest.jpg; "in settings it stays as is"): Coaching's first tile is About, in his app
// and hers. It opens one page with the client's goals and Health & Safety: the Settings list he likes, the Coaching tiles' purple circle on every row,
// every line in full, a call button for the emergency contact and the doctor (his app). A row opens the sheet the Goals and Health & Safety pages
// open, with their rules: the health rows greyed and closed until the client agrees, a child's records never. Her Settings and his card keep Goals and
// Health & Safety as they were. The page plays in about-v377-probe.mjs (the real page, headless Chrome). All fail on v376.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");
const page = html.slice(html.indexOf('<section id="vAbout"'), html.indexOf("</section>", html.indexOf('<section id="vAbout"')));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "about-v377-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

test("v377, About: the markup: the tile reads About with a card icon (the same tile, Notes and Videos after it); the page's four lists under Goals, Training, Medical, In an emergency, the line under Training, the health policy's link", () => {
  assert.ok(/<button type="button" class="co-tile" id="tileGoals"><span class="ti"><svg viewBox="0 0 24 24" aria-hidden="true"><rect [^>]+\/>.*?<\/svg><\/span><span class="tn" id="tileGoalsN"><\/span><span class="tw">About<\/span><\/button><button type="button" class="co-tile" id="tileNotes">/.test(html), "the first tile: a card icon and About");
  assert.ok(page.length > 0 && html.includes('<section id="vAbout" hidden>'), "the page");
  const order = ['id="aboutTitle"', 'id="aboutIntro"', ">Goals<", 'id="aboutGoals"', ">Training<", 'id="aboutTraining"', 'id="aboutFoot"', ">Medical<", 'id="aboutMedical"', ">In an emergency<", 'id="aboutEmergency"', 'href="health-privacy.html"'].map((x) => page.indexOf(x));
  assert.ok(order.every((n, k) => n > 0 && (k === 0 || n > order[k - 1])), "in that order: " + order.join(","));
  assert.ok(!/<input|<textarea|<select/.test(page), "nothing to type in on the page: a row opens its sheet");
});

test("v377, About: the tile opens it, his app: About <first>, who sees it, the rows in Health & Safety's order with every line, the purple circle on each, the call buttons, the Pregnant switch; the place kept for a reload", () => {
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.tile, { label: "About", aria: "About", card: true, target: false });
  assert.deepStrictEqual([r.page.shown, r.page.others, r.page.title, r.page.intro, r.page.back, r.page.msg], [true, [], "About Jane", "Only you and Jane can see this. Jane can change it too.", "Back", true]);
  assert.deepStrictEqual(r.page.rows.map((x) => [x.f, x.name, x.off]), [["week", "Workouts a Week", false], ["goals", "Goals", false], ["limits", "Injuries and limits", false], ["conditions", "Conditions", false], ["medications", "Medications", false], ["allergies", "Allergies", false], ["emergency", "Emergency contact", false], ["doctor", "Doctor", false]]);
  assert.strictEqual(r.page.rows[0].val, "3"); assert.strictEqual(r.page.rows[4].sub.split("\n").length, 3, "every medication on its own line");
  assert.deepStrictEqual(r.page.heads, ["Goals", "Training", "Medical", "In an emergency"]);
  assert.strictEqual(r.page.foot, "Shown at the top of Jane’s workouts while you build them.");
  assert.deepStrictEqual(r.page.calls, [["tel:+13105550137", "Call Sam Smith"], ["tel:+13105550110", "Call Dr. Priya Shah"]], "the emergency contact and the doctor: a call button each");
  assert.deepStrictEqual(r.page.preg, { label: "Pregnant", on: "false", off: false });
  assert.deepStrictEqual([r.page.icons, r.page.disc], [9, { w: 30, round: "50%", fill: true }], "a purple circle on all nine rows, the Coaching tiles' own");
  assert.deepStrictEqual(r.page.stored, { open: "about", from: false }, "a reload comes back to it");
  assert.ok(r.gaps.goals >= 20 && r.gaps.emergency >= 20 && r.gaps.foot > 0 && r.gaps.policy > 0, "each list apart from what comes under it, as on Health & Safety: " + JSON.stringify(r.gaps));
  assert.deepStrictEqual(r.phoneLine, { lines: 2, text: "Sam Smith (husband)\n(310)\u00a0555\u20110137" }, "the number on a line of its own, never broken across two");
  assert.ok(r.bigText.sub >= 1.3 && r.bigText.title >= 1.2 && r.bigText.iconOff <= 2, "the largest Text Size: lines with room, the circle on the first line (check round 1): " + JSON.stringify(r.bigText));
  assert.deepStrictEqual(r.whole, { clamp: ["none", "none", "none", "none", "none", "none", "none"], hidden: 0, medLines: 5 }, "never cut with an ellipsis: the long medication wraps (3 written, 5 lines at 402 points)");
});

test("v377, About: Goals opens Health & Safety's own sheet and Save keeps the words; Workouts a Week opens today's sheet; a health row opens its sheet; the Pregnant switch; a sync shows at once; Back to Coaching", () => {
  assert.deepStrictEqual(r.goalsSheet, { up: true, title: "Goals", lead: "Jane sees these too and can change them.", value: "Ski all day in March\nLose 10 lb by June", ok: "Save" });
  assert.deepStrictEqual(r.goalsSaved, { goals: "Ski all day in March\nRun a 10K", up: false, row: "Ski all day in March\nRun a 10K", page: true, dirty: true });
  assert.deepStrictEqual([r.week, r.weekSet], [{ up: true, num: "3" }, { goalWeek: 4, val: "4", up: false }]);
  assert.deepStrictEqual(r.hSheet, { up: true, title: "Allergies", lead: "Jane sees this too.", value: "Penicillin" });
  assert.deepStrictEqual(r.hSaved, { allergies: "Penicillin\nShellfish", row: "Penicillin\nShellfish", page: true });
  assert.deepStrictEqual(r.preg, { on: "true", stored: true, kept: true }, "it shows at once; the page is not drawn again under the finger");
  assert.deepStrictEqual(r.synced, { row: "Hike Whitney in August", shown: true });
  assert.deepStrictEqual(r.back, { client: true, about: false, tab: "notes", tiles: true, stored: null });
});

test("v377, About: his card keeps Goals and Health & Safety, each opening its own page as before (\"in settings it stays as is\")", () => {
  assert.ok(r.card.goals.startsWith("Goals") && r.card.safety.startsWith("Health & Safety"), JSON.stringify(r.card));
  assert.deepStrictEqual([r.card.goalsPage, r.card.safetyPage], [{ goals: true, about: false }, { safety: true, about: false }]);
});

test("v377, About: nothing agreed yet: the goals as ever, the health rows Not set, greyed and closed, no call buttons, the line under Training says why", () => {
  assert.deepStrictEqual(r.waiting.rows, [["week", "3", false], ["goals", "Ski all day in March\nLose 10 lb by June", false], ["limits", "Not set", true], ["conditions", "Not set", true], ["medications", "Not set", true], ["allergies", "Not set", true], ["emergency", "Not set", true], ["doctor", "Not set", true]]);
  assert.deepStrictEqual([r.waiting.greyed, r.waiting.preg, r.waiting.calls, r.waiting.dim], [[false, true, true, true], true, 0, "0.45"]);
  assert.strictEqual(r.waiting.foot, "Waiting for Jane to agree in the app. Injuries, medical details and who to call show here once Jane agrees.");
});

test("v377, About: her app: the same tile, About You, her words, no call buttons; her Goals go through her rule (queued); a child's records never open", () => {
  assert.strictEqual(r.herTile, "About");
  assert.deepStrictEqual([r.her.shown, r.her.title, r.her.intro, r.her.foot, r.her.calls, r.her.back], [true, "About You", "Only you and your coach can see this. Your coach can change it too.", "Your coach sees these at the top of your workouts.", 0, "Back"]);
  assert.ok(r.her.rows.every((x) => x[1] === false), "every row hers to tap");
  assert.deepStrictEqual([r.herSheet, r.herSaved], [{ title: "Goals", lead: "Your coach sees these too and can change them." }, { goals: "Run a 5K", queued: true }]);
  assert.deepStrictEqual(r.child, { opened: false, page: false });
  assert.deepStrictEqual(r.errs, []);
});

test("v377, check round 1: About's Goals sheet keeps 500 as the rule counts them (code points: emoji whole); Workouts a Week gives the focus back to its row; in her app, not answered yet, nothing greyed and a tap asks her; a teen's line names the parent twice; a number after a dot or comma; the Pregnant switch dimmed once", () => {
  assert.deepStrictEqual(r.emoji, { len: 260, lone: false, len2: 261 }, "F1: saved untouched, the goals come back whole");
  assert.strictEqual(r.weekFocus, "week", "F2: the focus back on Workouts a Week (it fell to the page)");
  assert.deepStrictEqual(r.herAsk, { greyed: [false, false, false], off: false, dim: "1", asked: true }, "F3: her rows look as they act");
  assert.strictEqual(r.teen, "Waiting for Jane and a parent or guardian to agree in the app. Injuries, medical details and who to call show here once Jane and a parent or guardian agree.", "F4");
  assert.deepStrictEqual(r.seps, ["Sam Smith (husband)\n(310)\u00a0555\u20110137", "Dr. Priya Shah\n310\u2011555\u20110110"], "F5: no dot or comma left at the end of the name's line");
  assert.strictEqual(r.waiting.swOpacity, "1", "F6: the switch takes only its row's grey (it was dimmed twice, to 0.225)");
});

test("v377, check rounds 2 and 3: a full Goals sheet refuses a letter or a paste (the end kept, Undo kept, an emoji never in half); details he can see but not change are readable and look closed; a sync under the goal sheet keeps the focus's way back", () => {
  assert.deepStrictEqual(r.real, { typed: true, pasted: true, cut: 500, undone: true, emoji: true, lone: false }, "R2-1, R3-1, R3-2 (typed for real): a full box refuses a letter and a paste with the end kept; a paste past the limit is cut by the box and Undo takes it back; an emoji with no room left is refused whole (with two units left Chrome's own limit keeps half of 👍🏽: the known limit)");
  assert.deepStrictEqual(r.legacy, { greyed: [false, false, false], off: true, value: "Penicillin", dim: "1", chev: "none", title: true, preg: true }, "R2-2, R3-3, R4-1: readable, closed, and looking it (no chevron, the names grey, Pregnant's too)");
  assert.deepStrictEqual(r.syncFocus, { f: "week", up: false }, "R2-3: the focus back on Workouts a Week after a sync drew the page again");
});
