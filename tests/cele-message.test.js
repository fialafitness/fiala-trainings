// v375, the Congratulations screen after a finished workout (his asks and picks of 10 Dec 2026, after the pictures in
// .claude/mockups/session-text/): "I click mesasage client after finishing their workout ... lets say it wa ssession 5/10 ... when I
// open the message could 5/10 be pre typed" (his pick of the words: "Session 5 of 10", since an iPhone underlines "5/10" as a date);
// the Message button "more in line with my current Apple like design consistent with my app" (his pick A: the app's grey button with
// the top bar's filled bubble); the screen up 10 seconds in his app and 4 in the client's ("10 seconds from coaches profile and 4 from
// clients"); and the line "Session 5 of 10" with "That's Alex's 17th workout" on the next ("keep these words"). The real app finishes
// each workout in its own process (cele-message-probe.mjs). All of it but the top bar circle's guard fails on v374.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const got = JSON.parse(execFileSync(process.execPath, [path.join(here, "cele-message-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const SMS = "sms:+13105550123";

test("his app: Session 5 of 10, then the client's workouts by first name; Message opens with Session 5 of 10 typed in; up 10 seconds", () => {
  assert.deepStrictEqual(got.coach, { text: "Session 5 of 10\nThat’s Alex’s 5th workout", msg: true, href: SMS + "&body=Session%205%20of%2010", label: "Message Alex", back: 10000, bar: SMS });
  assert.deepStrictEqual(got.coachClientView, got.coach, "his Client view: the same words, link and 10 seconds (his app, either view)");
});

test("WhatsApp clients get the same words, in WhatsApp's own form", () => {
  assert.strictEqual(got.whatsapp.href, "https://wa.me/13105550123?text=Session%205%20of%2010");
});

test("the numbers are the client's own: a 20-session package's 17th session", () => {
  assert.strictEqual(got.pack20.text, "Session 17 of 20\nThat’s Alex’s 17th workout");
  assert.strictEqual(got.pack20.href, SMS + "&body=Session%2017%20of%2020");
});

test("the workouts count every finished workout, in person or on their own; the session count only this package's sessions", () => {
  assert.strictEqual(got.ownToo.text, "Session 5 of 10\nThat’s Alex’s 7th workout", "4 sessions and 2 on their own before today's session");
});

test("no session (not In person, or no package that counts sessions): the workouts line alone, and Message opens empty, as before", () => {
  assert.deepStrictEqual({ text: got.notInPerson.text, href: got.notInPerson.href }, { text: "That’s Alex’s 5th workout", href: SMS });
  assert.deepStrictEqual({ text: got.noPackage.text, href: got.noPackage.href }, { text: "That’s Alex’s 3rd workout", href: SMS });
});

test("the first name as the client's card has it (two first names), the same on the line and the button, and no name at all", () => {
  assert.strictEqual(got.firstBox.text, "Session 5 of 10\nThat’s Mary Ann’s 5th workout");
  assert.strictEqual(got.firstBox.label, "Message Mary Ann", "check round 1, F2: the button said Message Mary under Mary Ann’s line");
  assert.strictEqual(got.noName.text, "Session 5 of 10\nThat’s their 5th workout");
});

test("the client's own app: 'your', no Message button, up 4 seconds as before", () => {
  assert.deepStrictEqual({ text: got.client.text, msg: got.client.msg, back: got.client.back }, { text: "Session 5 of 10\nThat’s your 5th workout", msg: false, back: 4000 });
  assert.strictEqual(got.clientNoPackage.text, "That’s your 3rd workout");
});

test("check round 1: the Mac's Messages link stays as before (its app not checked), an iPad's gets the words, WhatsApp's everywhere", () => {
  assert.strictEqual(got.mac.href, SMS, "the Mac: no &body=");
  assert.strictEqual(got.mac.text, got.coach.text, "the screen’s words the same on the Mac");
  assert.strictEqual(got.macWhatsapp.href, "https://wa.me/13105550123?text=Session%205%20of%2010");
  assert.strictEqual(got.ipad.href, SMS + "&body=Session%205%20of%2010");
});

test("check round 1: a child's text goes to the parent with nothing typed in (whose count it is: the owner's call), the line naming the child", () => {
  assert.deepStrictEqual({ text: got.kid.text, label: got.kid.label, href: got.kid.href }, { text: "Session 5 of 10\nThat’s Mia’s 5th workout", label: "Message Dana", href: "sms:+14155550199" });
});

test("check round 1: a Time package with sessions inside counts in its own stretch", () => {
  assert.strictEqual(got.timePkg.text, "Session 5 of 8\nThat’s Alex’s 5th workout");
  assert.strictEqual(got.timePkg.href, SMS + "&body=Session%205%20of%208");
});

test("the top bar's Messages circle types nothing (a guard: it never did)", () => {
  assert.strictEqual(got.coach.bar, SMS, "after the finish, on an iPhone, the circle's own link");
  assert.strictEqual(got.whatsapp.bar, "https://wa.me/13105550123");
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8"), i = src.indexOf("function msgTarget("), j = src.indexOf("\n  }", i);
  assert.ok(i > 0 && j > i && !/body=|text=/.test(src.slice(i, j)), "no words in msgTarget");
});

test("the page: Message is the grey button with the top bar's filled bubble, and the line keeps its two lines", () => {
  const a = html.match(/<a class="([^"]*)" id="celeMsg"[^>]*>(<svg[^>]*>.*?<\/svg>)/);
  assert.ok(a, "the Message link");
  assert.strictEqual(a[1], "btn", "no outline");
  assert.ok(a[2].includes('fill="currentColor" d="M12 3C6.48 3 2 6.58 2 11c0 2.37'), "the filled bubble of the top bar's Messages button");
  assert.ok(!/stroke=/.test(a[2]), "no line icon");
  assert.ok(/#celeMsg \{ background: var\(--glyph-fill\); color: var\(--text-primary\); \}/.test(html), "the app's grey button colours");
  assert.ok(/\.cele p \{[^}]*white-space: pre-line;/.test(html), "the line break shows");
});
