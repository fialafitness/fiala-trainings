// The owner's ask, 29 Dec 2026: "When I am in today's workout preview .. next to day and time can we give people clear way to see it's today just in
// case they start scrolling between workouts ?" His pick from the pictures: the word Today first on the line under the workout's name, in white
// ("I do like A", then "Stay with your pick": the title's ink, near-black in light mode), the rest of the line as it was; one finished today says
// Today too, its Finished green as before. In the client's app and in both of the coach's views; other days' lines and the templates' as they were.
// The real page is today-v405-probe.mjs's, in headless Chrome; made-up people only.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { TEMPLATES_ID as TPL } from "../app/model.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const run = (args) => new Promise((done) => execFile(process.execPath, [path.join(here, "today-v405-probe.mjs"), ...args.split(" ")], { encoding: "utf8", timeout: 180000 }, (e, so) => { try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ error: String((e && e.message) || so || "no answer").slice(0, 600) }); } }));
const [lookClient, lookCoach, lookCview] = await Promise.all(["look client", "look coach", "look cview"].map(run)), [slideClient, slideCoach, tight] = await Promise.all(["slide client", "slide coach", "tight client"].map(run));
const scene = (o) => { assert.ok(o && !o.error, (o && o.error) || "the scene ran"); return o; };
const VIEWS = [["the client's app", lookClient], ["Coach view", lookCoach], ["Client view", lookCview]], nb = (s) => s.replace(/ /g, "\u00a0"), whole = (s) => s.replace(/ (?=\d+$)/, "\u00a0");   // (the day of the month stays with its month)
const each = (fn) => { for (const [who, o] of VIEWS) for (const mode of ["dark", "light"]) { const m = scene(o)[mode]; fn(m, m.ink, (k) => who + ", " + mode + ", " + k + ": " + JSON.stringify(m[k])); } };

test("a workout of today: Today first on the line under its name, bold and in the title's ink, white in dark mode and near-black in light, then its day, and its time if it has one, grey as before; in all three views", () => {
  each((m, ink, say) => {
    assert.strictEqual(ink.title, m === lookClient.dark || m === lookCoach.dark || m === lookCview.dark ? "rgb(255, 255, 255)" : "rgb(29, 29, 31)", "the title's ink"); assert.notStrictEqual(ink.grey, ink.title);
    const day = whole(m.names[0]);
    for (const [k, time] of [["plain", ""], ["timed", "\u00a0\u00b7 " + nb(m.clock[0])], ["going", "\u00a0\u00b7 " + nb(m.clock[1])]]) {
      assert.strictEqual(m[k].text, "Today\u00a0\u00b7 " + day + time, say(k)); assert.strictEqual(m[k].cls, "pv-day", say(k)); assert.strictEqual(m[k].lines.length, 1, say(k)); assert.ok(m[k].inside, say(k));
      assert.deepStrictEqual(m[k].kids[0], ["Today", "pv-today", ink.title, "600"], say(k)); for (const x of m[k].kids.slice(1)) assert.deepStrictEqual(x.slice(1), [time && x === m[k].kids[m[k].kids.length - 1] ? "pv-time" : "", ink.grey, "400"], say(k));   // (v407: the time a piece of its own, its wheel's; the same grey)
    }
  });
});

test("one finished today, on its own day or ahead of it, and one skipped today: Today in the same ink, then what it says already, in its own colour", () => {
  each((m, ink, say) => {
    for (const [k, word, cls, st, colour] of [["fin", "\u2713 Finished", "finished", "st-done", ink.done], ["ahead", "\u2713 Finished", "finished", "st-done", ink.done], ["skip", "Skipped", "skipped", "st-skip", ink.skip]]) {
      assert.strictEqual(m[k].text, "Today\u00a0\u00b7 " + word + " \u00b7 " + whole(m.names[0]), say(k)); assert.strictEqual(m[k].cls, "pv-day " + st, say(k)); assert.strictEqual(m[k].lines.length, 1, say(k));
      assert.deepStrictEqual(m[k].kids[0], ["Today", "pv-today", ink.title, "600"], say(k)); assert.deepStrictEqual(m[k].kids[2], [word, cls, colour, "500"], say(k)); for (const x of [m[k].kids[1], m[k].kids[3]]) assert.deepStrictEqual(x.slice(1), ["", colour, "500"], say(k));
    }
  });
});

test("as they were: tomorrow's with its time, one weeks away, a missed, an unfinished and an older finished one: no Today, the same words and colours", () => {
  each((m, ink, say) => {
    assert.deepStrictEqual([m.next.text, m.next.kids], [m.names[1] + "\u00a0\u00b7 " + nb(m.clock[0]), [[m.names[1] + "\u00a0\u00b7 ", "", ink.grey, "400"], [nb(m.clock[0]), "pv-time", ink.grey, "400"]]], say("next")); assert.deepStrictEqual([m.later.text, m.later.kids.length], [m.names[40], 1], say("later"));
    for (const [k, word, cls, st, colour, n] of [["miss", "Missed", "missed", "st-miss", ink.red, -1], ["part", "Unfinished", "unfinished", "st-part", ink.part, -1], ["was", "\u2713 Finished", "finished", "st-done", ink.done, -4]]) assert.deepStrictEqual([m[k].cls, m[k].kids], ["pv-day " + st, [[word, cls, colour, "500"], [" \u00b7 " + m.names[n], "", colour, "500"]]], say(k));
  });
});

test("sliding between the workouts, by the arrows and under a finger: today's page says Today going out, coming in and at rest, the next day's never does; VoiceOver hears today with the day; past midnight it is yesterday's, and the next one Today", () => {
  for (const [who, o] of [["the client's app", slideClient], ["Coach view", slideCoach]]) {
    scene(o); const say = who + ": " + JSON.stringify(o), today = (x) => x[2] === true && /^Today\u00a0\u00b7 /.test(x[1]), other = (x) => x[2] === false && !/Today/.test(x[1]);
    for (const k of ["open", "back", "landedBack"]) assert.ok(o[k].own[0] === "Today's" && today(o[k].own) && !o[k].beside.length, k + ", " + say); for (const k of ["next", "landed"]) assert.ok(o[k].own[0] === "Next" && other(o[k].own) && !o[k].beside.length, k + ", " + say);
    assert.ok(o.arrow.beside.length === 2 && today(o.arrow.beside[0]) && o.arrow.beside[0][3] === true && other(o.arrow.beside[1]), "the arrow: today's going out, the next day's coming in, " + say); assert.ok(o.arrowBack.beside.length === 2 && other(o.arrowBack.beside[0]) && today(o.arrowBack.beside[1]) && o.arrowBack.beside[1][3] === true, "and back, " + say);
    assert.ok(today(o.under.own) && o.under.beside.length === 1 && other(o.under.beside[0]), "under the finger, " + say); assert.ok(other(o.underBack.own) && o.underBack.beside.length === 1 && today(o.underBack.beside[0]) && o.underBack.beside[0][3] === true, "and back, " + say);
    assert.ok(/^Today's, today, \w+day, \w{3} \d+$/.test(o.back.say) && /^Next, \w+day, \w{3} \d+(, \d{4})?$/.test(o.next.say), say);
    assert.ok(/^Missed \u00b7 \w+day, /.test(o.after.own[1]) && other(o.after.own), "the day gone: missed, " + say); assert.ok(o.afterNext.own[0] === "Next" && today(o.afterNext.own) && /^Next, today, /.test(o.afterNext.say), say);
  }
});

test("a small phone, a large Text Size: the line stays inside the page, on two lines at most, Today never alone on one, no day of the month or time cut in two", () => {
  const sizes = Object.entries(scene(tight)).filter(([k]) => / /.test(k)); assert.deepStrictEqual(sizes.map(([k, x]) => k + " " + x.size), ["320 17 16", "320 22 20.71", "320 25.5 24", "375 17 16", "375 22 20.71", "375 25.5 24", "402 17 16", "402 22 20.71", "402 25.5 24"]);
  for (const [k, x] of sizes) for (const [id, name, lines, inside] of x.o) {
    const say = k + ", " + id + ", " + name + ": " + JSON.stringify(lines); assert.ok(inside && lines.length <= 2, say); assert.ok(/^Today\u00a0\u00b7 \S/.test(lines[0]), say); for (const l of lines) assert.ok(!/^(\d+|AM|PM)\b(?!:)/.test(l.trim()), say);
    if (k === "402 17") assert.strictEqual(lines.length, 1, say);   // his iPhone's width at the usual size: one line, whatever the day
  }
});

// ---- by the record alone ----
test("a template has no day, whatever its record holds, so no Today; a workout with no day neither", () => {
  const make = document.createElement, el = () => ({ textContent: "", className: "", replaceChildren(...k) { this.textContent = k.map((x) => x.textContent).join(""); } }), kid = () => ({ textContent: "", className: "", classList: { add() {}, toggle() {} }, style: {}, setAttribute() {}, append() {}, appendChild() {}, replaceChildren() {} });
  const d = new Date(), today = fns.localIso(d), line = (t) => { const e = el(); document.createElement = kid; try { fns.pvFill(t, el(), e, el()); } finally { document.createElement = make; } return e.textContent; };   // the app's local day (never UTC)
  const W = (id, x) => ({ id, clientId: "c1", title: "Upper body", date: today, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [], ...x });
  try {
    app.reset(); maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" }); maps.clients.set(TPL, { id: TPL, name: "Templates", kind: "templates" });
    assert.ok(/^Today\u00a0\u00b7 \w+day, /.test(line(W("w", {}))), line(W("w", {}))); assert.ok(!/Today/.test(line(W("m", { clientId: TPL, template: { program: "My templates", phase: 0, stage: 0, n: 1 } }))), "a template made today");
    assert.strictEqual(line(W("n", { date: "" })), "", "no day at all: no line, as before");
  } finally { document.createElement = make; app.reset(); }
});
