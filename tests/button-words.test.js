// v415. His rule of 30 Dec 2026: "use it like Apple for every button in my app", "And everywhere on my app .. all 3 dots buttons etc". Apple writes
// its buttons, menu rows, titles and settings rows with a capital on every main word (Delete Workout, Save as Template, Turn Off); the small words
// (a, the, and, of, to, with ...) only as the first or the last. What stays as it was, as at Apple: whole sentences, the grey lines under a list,
// the status line, a hint in a box (Focus, e.g. ...), a question that names a thing (Delete this workout?), a count (4 weeks).
// The same day: "Make exercise database and the exercise show match too": an exercise is Dumbbell Bench Press in the Database and wherever it shows.
// The exercises: names-kept.test.js. Every page of both views as it shows: names-shown.test.js.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { good, sentence } from "./caps.js";
import { titled } from "../app/util.js";
const read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), html = read("index.html"), CODE = fs.readdirSync(new URL("../app", import.meta.url)).filter((f) => f.endsWith(".js") && f !== "catalog.js").sort();
const plain = (s) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/&amp;/g, "&").replace(/&nbsp;|\u00a0/g, " ").replace(/&rsquo;/g, "\u2019").replace(/&hellip;/g, "\u2026").replace(/&middot;/g, "\u00b7").replace(/&ldquo;/g, "\u201c").replace(/&rdquo;/g, "\u201d").replace(/&#8209;/g, "-").replace(/&(?:[lr]saquo|times);/g, "").replace(/\s+/g, " ");

test("the rule itself: every main word, the little ones only first or last, a verb's own little word too; a capital, a number and a unit stay as typed", () => {
  const same = ["Delete Workout", "Save as Template", "Turn Off", "Back Extension with EZ Bar Behind Head", "(Tucked) Front Lever", "45\u00b0 Incline Dumbbell Curl (Arms Away from Body)", "Band Up and Over", "Jump In and Out of Tire", "Bench Jump Over with Hand Support",
    "Crunch over Bench", "Knee over Toe Lunge", "Running (1500-2500 m)", "Plank Hop In-and-Out", "Bent Over Row", "Bent-Over Row", "Tri-Set", "DB Press w/ Band", "EZ-Bar Curl", "Single-Leg RDL", "Plank 30 sec", "Child\u2019s Pose", "Move To", "TRX Row (Underhand, To Chest)", ""];
  for (const s of same) { const small = s.toLowerCase(); if (!/EZ|TRX/.test(s)) assert.strictEqual(titled(small), s, "from small letters: " + s); assert.strictEqual(titled(s), s, "said twice, nothing changes: " + s); }
  assert.deepStrictEqual([titled("back extension with EZ bar behind head"), titled("Dumbbell bench press"), titled("4 weeks"), titled("4-week plan"), titled("10 sessions"), titled(null), titled(undefined), titled("McGill curl-up")], ["Back Extension with EZ Bar Behind Head", "Dumbbell Bench Press", "4 Weeks", "4-Week Plan", "10 Sessions", "", "", "McGill Curl-Up"]);
  assert.deepStrictEqual([titled("Db row"), titled("Ez curl"), titled("developpe\u0301 couche\u0301")], ["DB Row", "EZ Curl", "Developpe\u0301 Couche\u0301"], "a gym's short forms as the list writes them, also after a phone's own capital; an accent typed on its own ends no word");
  assert.deepStrictEqual(["Turn off", "Sign in", "Move up", "Carry over Unused Sessions", "Delete workout", "Save As Template", "Save as template"].map(good), [false, false, false, false, false, true, false], "and what the two checks below catch");
});

// every text of the page: buttons, titles, rows, options, hints and tooltips
test("every label written in the page (index.html) has Apple's capitals, in both views", () => {
  const STAY = new Set(["workouts", "1 hour before", "4 times", "lb", "kg", "Save a copy to this device", "From a backup file", "Saved on this device", "Video \u00b7 play it in the conversation", "Fiala is open in another window",   // a unit, values, what a row does, a status, a sentence about the app
    "Paste a YouTube link", "Add goals in your own words", "Injuries, preferences, anything to remember", "Instructions for the client", "name@example.com"]);   // hints in a box
  const body = html.slice(html.indexOf("<body"), html.indexOf('<script type="module">')).replace(/<!--[\s\S]*?-->/g, "").replace(/<svg[\s\S]*?<\/svg>/g, ""), bad = [], seen = [];
  const notes = body.replace(/<p\b[^>]*>[\s\S]*?<\/p>/g, (p) => (sentence(plain(p.replace(/<[^>]+>/g, "")).trim()) ? "" : p));   // a paragraph of sentences goes as one
  for (const m of notes.matchAll(/(?:placeholder|title)="([^"]*)"|>([^<]+)(?=<)/g)) { const s = plain(m[1] !== undefined ? m[1] : m[2]).trim(); if (!/[A-Za-z]{2}/.test(s)) continue; seen.push(s); if (!sentence(s) && !STAY.has(s) && !good(s)) bad.push(s); }
  assert.ok(seen.length > 380 && ["Sign Out", "Save Template"].every((s) => seen.includes(s)), "(the texts were found: " + seen.length + ")");
  assert.deepStrictEqual(bad, [], "small letters on a label");
  for (const s of STAY) assert.ok(seen.includes(s), "the list above names a text that is gone: " + s);
});

// the words of one value in the code: every literal from its start to its comma (a choice between two labels gives both)
const lits = (s, i) => { const out = []; let d = 0; for (; i < s.length; i++) { const c = s[i]; if (c === '"' || c === "'" || c === "`") { let j = i + 1; while (j < s.length && s[j] !== c) j += s[j] === "\\" ? 2 : 1; if (!/[!=]==?\s*$/.test(s.slice(Math.max(0, i - 5), i)) && !/^\s*[!=]==?/.test(s.slice(j + 1, j + 6))) out.push(s.slice(i + 1, j)); i = j; } else if (c === "/" && s[i + 1] === "*") i = s.indexOf("*/", i) + 1; else if (c === "/" && s[i + 1] === "/") i = s.indexOf("\n", i); else if ("([{".includes(c)) d++; else if (")]}".includes(c)) { if (!d) break; d--; } else if ((c === "," || c === ";") && !d) break; } return out; };
const word = (s) => plain(s.replace(/\\u([0-9a-f]{4})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\n/g, " ").replace(/\\(.)/g, "$1").replace(/<[^>]+>/g, "").replace(/\$\{[^}]*\}/g, " X "));
const inComment = (s, at) => { const line = s.slice(s.lastIndexOf("\n", at) + 1, at).replace(/"(?:[^"\\]|\\.)*"/g, ""); if (/(?:^|\s)\/\/(?:\s|$)/.test(line)) return true; let a = at; while ((a = s.lastIndexOf("/*", a - 1)) > 0 && /[\w"']/.test(s[a - 1])); return a >= 0 && s.indexOf("*/", a) > at; };
const AT = /(?<![\w$.])(?:label|title|yes|no|hint|empty|sub|k|awEnds|kind)\s*:|\.(?:textContent|title|placeholder)\s*=(?!=)|(?<![\w$.])(?:askName|say|sayOk|tile|pgHead|planWords|act|leaf|placeRow|whole|addRow)\(/g;
test("every label the app writes from its code (menu rows, titles, questions' buttons, segments) has Apple's capitals, in both views", () => {
  // what stands in those places and is not a label: a status, a count, a row's sentence, the start of a sentence
  const STAY = [
    " match", " matches", "No matches", " exercise", " exercises", " workout", " workouts", " notes", " more", " more ", " a week", " set", " sets", " set, ", " sets, ", " set only", " sets only", " planned", " extra", "2-digit",   // counts and their words
    "Not saved on this device \u00b7 free up space", "Offline \u00b7 will sync", "Nothing logged yet", "Nothing added yet", "Finished early, ",   // a status
    "New best: longer, or heavier", "New best: farther, or heavier", "New best: heavier, or more reps", "Name, phone and email", "New message from ", "the client",   // a line that explains, VoiceOver's sentence
    " didn\u2019t agree", " is under 13", " is ", " now", "13 or older", "Your gym holds ", "This exercise holds ",   // a title that is a sentence about a person or a place
    "Add another note, picture or video", "Describe your gym, or add a picture or video of it", "Describe the gym, or add a picture or video of it", "Add another note or video", "Add a note or video only you see", "Add a note or video for ", "Add a note, or a video of your form", "Something noticed on this exercise",   // hints in a box
    "Days, weeks or months",   // a wheel's name, for VoiceOver alone
  ], used = new Set(), bad = []; let n = 0;
  for (const f of CODE) { const s = read("app/" + f); for (const m of s.matchAll(AT)) { if (/\$\("(?:status|dataNote)"\)$/.test(s.slice(0, m.index).slice(-24)) || inComment(s, m.index)) continue;   // the status line and Data's: sentences
    const all = lits(s, m.index + m[0].length).map(word); if (!all.length || all.some((w) => /\?\s*$/.test(w) && !/^\W*$/.test(w)) && all.some((w) => /\b(?:this|the|your)\b/i.test(w))) continue; const whole = all.join(" ");
    for (const w of all) { if (!/[A-Za-z]{2}/.test(w) || /^[a-z][\w-]*:?$/.test(w)) continue; n++; if (sentence(w) || sentence(whole) || good(w)) continue; if (STAY.includes(w)) { used.add(w); continue; } bad.push(f + ":" + s.slice(0, m.index).split("\n").length + " " + m[0] + " " + w); } } }
  assert.ok(n > 700, "(the labels were found: " + n + ")");
  assert.deepStrictEqual(bad, [], "small letters on a label. A status, a count or a piece of a sentence goes on the list above; a label gets its capitals");
  assert.deepStrictEqual(STAY.filter((w) => !used.has(w)), [], "the list above names words that are gone");
});

// words put together from pieces, which the check above reads one by one
test("a label put together from pieces has them too: Copy 2 Workouts, a title and Message for a client with no name (Copy to Client), Starts Tomorrow on his Clients list", () => {
  const s = read("app/main.js"), none = [...s.matchAll(/(?:title: "[^"]+" \+|"Message " \+)[^\n;]{0,160}?\|\| "([Cc])lient"\)/g)]; assert.ok(none.length >= 7, "(found: " + none.length + ")"); assert.deepStrictEqual(none.filter((m) => m[1] === "c").map((m) => m[0].slice(0, 80)), []);
  assert.ok(s.includes('m.verb + " " + (n === 1 ? "Workout" : n + " Workouts")'), "the several days' button (its words on the page: copy-days-v387.test.js)"); assert.ok(s.includes('"Starts " + (n <= 0 ? "Today" : n === 1 ? "Tomorrow" :'), "as Ends Today beside it");
});

// what his "Fix everything everywhere" of 30 Dec 2026 still found, in places the checks above pass over
test("the same words are written one way: Ends Today in his Notifications as on the package's card, Couldn't Sync alone or with its reason, a name given as an example in a hint", () => {
  const s = read("app/main.js"), y = read("app/sync.js");
  assert.ok(s.includes('? "Renews Today" : "Ends Today")') && !/"(?:Renews|Ends) today"/.test(s), "a package's last day, in his Notifications (reminders.test.js) and on her card");
  assert.ok(s.includes('"Couldn\\u2019t Sync"') && y.split('"Couldn\\u2019t Sync \\u00b7 "').length === 3 && !/"Couldn\\u2019t sync/.test(s + y), "the bar at the top says it in one way, with the server's reason or without");
  assert.ok(s.includes('"Injuries and Limits: " + lim') && !s.includes('"Injuries and limits: "'), "what VoiceOver reads for the note at the top of a workout");
  const eg = [...(html + s).matchAll(/\be\.g\. ([A-Z][^"<]*)"/g)].map((m) => m[1]); assert.ok(eg.length >= 3, "(found: " + eg.join(" | ") + ")"); assert.deepStrictEqual(eg.filter((x) => !good(x)), [], "a workout's name given as an example reads as a name does");
});

// the two privacy pages (policies/*.md, built into the two .html by tools/build_policies.py)
test("the section titles of the two privacy pages have them too, and a line that sends the reader to a section names it as it stands there", () => {
  const heads = [], said = [];
  for (const f of ["privacy", "health-privacy"]) {
    const md = read("policies/" + f + ".md"), page = plain(read(f + ".html").replace(/&#39;/g, "'")), mine = [...md.matchAll(/^#{1,3} (.+)$/gm)].map((m) => m[1]); assert.ok(mine.length >= 8, f + ": " + mine.length); heads.push(...mine); said.push(...[...md.matchAll(/"([A-Z][^"\n]*)"/g)].map((m) => m[1]));
    for (const h of mine) assert.ok(new RegExp("<h[12][^>]*>" + h.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/'/g, "['\u2019]") + "</h[12]>").test(page), f + ".html was built from the text as it stands: " + h);
  }
  assert.deepStrictEqual(heads.filter((h) => !good(h.replace(/, and /g, " and "))), [], "small letters on a section's title");
  const low = new Map(heads.map((h) => [h.toLowerCase(), h])), named = said.filter((w) => low.has(w.toLowerCase())); assert.ok(named.length >= 8, "(found: " + named.length + ")"); assert.deepStrictEqual(named.filter((w) => low.get(w.toLowerCase()) !== w), []);
});
