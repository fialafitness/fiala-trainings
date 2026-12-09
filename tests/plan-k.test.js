// v359, the plan card in his style K (the owner's asks and picks of 6 Dec 2026, after the pictures in .claude/mockups/sessions/: "redo the anymation/
// picture of the way we show sessions in the clients profile ... I dont think its apple like"; "I kinda like where the buttons and text is today but with
// the line of C .. and can we make it even visually more aesthetic and possibly a little more compact"; "package completed is good enough for the last
// session"; "Definitely K one line and also show me What 4 week package look like"; "I like it in the k style"): a small purple calendar and the plan's
// name as its title, one smooth line (a lilac-to-purple gradient, red once a 4-week plan has ended), the number large with "of 10" beside it and what is
// left on the same line, and Change; a 4-week plan the same, its days left and its last day, Change opening its page. The words here, in the tests'
// stand-in page; the look (one line, the line's length and colour, its slide, a narrow phone) on the real page in headless Chrome (plan-k-probe.mjs).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
import { fmtDate, daysLater, laToday } from "../app/util.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const here = path.dirname(fileURLToPath(import.meta.url));
const day = (n) => daysLater([fns.today(), laToday()].sort()[1], n);   // (v360's round 3, R3-2) from the day the card counts from (the later of this device's and Los Angeles's), at noon: no clock change or far zone moves it

function page(plan, { client = false } = {}) {
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", unit: "lb", createdAt: "2026-01-01T10:00:00.000Z", notes: { log: [] }, plan });
  app.set({ view: { name: "client", id: "c1" }, renderedTraining: null }); fns.render();
  return { hidden: $("planCard").hidden, name: $("planName").textContent, right: $("planRight").textContent, big: $("planBig").textContent, small: $("planSmall").textContent, done: $("planSmall").classList.contains("done"), over: $("planBig").classList.contains("over"), bar: !$("planBar").hidden, ended: $("planBar").classList.contains("ended"), change: !$("planAdjust").hidden };
}
const tenOf = (adjust, extra) => ({ id: "p10", name: "10 sessions", kind: "sessions", size: 10, startedOn: "2026-01-01", adjust, ...(extra || {}) });

test("a sessions package: its name, the line, \"4 of 10\" and \"6 sessions left\" on one line, Change for him", () => {
  assert.deepStrictEqual(page(tenOf(4)), { hidden: false, name: "10 sessions", right: "", big: "4 of 10", small: "6 sessions left", done: false, over: false, bar: true, ended: false, change: true });
  assert.strictEqual(page(tenOf(9)).small, "1 session left");
});

test("the last session: \"Package complete\" alone, with its check (his words: \"package completed is good enough for the last session\")", () => {
  const r = page(tenOf(10)); assert.deepStrictEqual([r.big, r.small, r.done], ["10 of 10", "Package complete", true]);
  const n = page(tenOf(13)); assert.deepStrictEqual([n.right, n.big, n.small, n.done], ["Package 2", "3 of 10", "7 sessions left", false], "the next package: its number on the right, the count again");
});

test("every package size gets the same line (no switch to another look past 24)", () => {
  const r = page({ id: "p30", name: "30 sessions", kind: "sessions", size: 30, startedOn: "2026-01-01", adjust: 12 });
  assert.deepStrictEqual([r.big, r.small, r.bar], ["12 of 30", "18 sessions left", true]);
  assert.strictEqual($("planBar").classList.contains("cont"), false);
});

test("a 4-week plan: its days left and its last day on one line, the line, and Change (which opens its page, as a tap on the card)", () => {
  const r = page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(19) });
  assert.deepStrictEqual(r, { hidden: false, name: "4-week plan", right: "", big: "20 days left", small: "Until " + fmtDate(day(19)), done: false, over: false, bar: true, ended: false, change: true });
  assert.strictEqual(page({ id: "pm", kind: "monthly", until: day(1) }).big, "2 days left", "v365 (his rule of 8 Dec 2026): today counted in: tomorrow its last day, 2 days left");
  assert.deepStrictEqual([page({ id: "pm", kind: "monthly", until: day(0) }).big, page({ id: "pm", kind: "monthly", until: day(0) }).small], ["Ends today", ""]);
  assert.strictEqual(page({ id: "pm", kind: "monthly", until: day(19) }).name, "4-week plan", "a plan with no name of its own reads 4-week plan, as before");
});

test("a 4-week plan that ended: \"Ended Dec 4\" in red, \"On hold\" for him, the whole line red; her own app says no more than Ended", () => {
  const r = page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(-2) });
  assert.deepStrictEqual([r.big, r.small, r.over, r.ended, r.change], ["Ended " + fmtDate(day(-2)), "On hold", true, true, true]);
  const h = page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(-2) }, { client: true });
  assert.deepStrictEqual([h.big, h.small, h.change], ["Ended " + fmtDate(day(-2)), "", false]);
});

test("her own app: the same card, no Change", () => {
  const s = page(tenOf(4), { client: true }); assert.deepStrictEqual([s.big, s.small, s.change], ["4 of 10", "6 sessions left", false]);
  const m = page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(19) }, { client: true }); assert.deepStrictEqual([m.big, m.small, m.change], ["20 days left", "Until " + fmtDate(day(19)), false]);
});

test("the look on the real page (headless Chrome): one line on a 402-point phone and under the number on a 320; the line 40% long for 4 of 10, 29% for 20 days left (v365), red and whole once ended; it slides out from the left as her page opens; the title reads \"10 Sessions\"; the card is shorter than before; a 4-week plan's Change opens its page", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "plan-k-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());
  assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([r.s402.oneLine, r.s320.oneLine], [true, false], "his pick K: the number and what is left on one line; on a 320-point phone what is left goes under the number when it does not fit (v361: beside the 36-point \u2026, a 10-pack's words fit a 320; a 200-pack's go under)");
  assert.ok(Math.abs(r.s402.linePct - 40) < 1, "4 of 10: the line 40% long (" + r.s402.linePct + ")");
  assert.ok(Math.abs(r.m19.linePct - 28.6) < 1, "its last day 19 days on, 20 days left of 4 weeks (v365: today counted in, the line with it): 29% (" + r.m19.linePct + ")");
  assert.deepStrictEqual([Math.round(r.ended.linePct), r.ended.red], [100, true], "ended: the whole line, in red");
  assert.ok(r.slide.start < 25 && Math.abs(r.slide.end - 40) < 1, "as her page opens the line starts at the left and slides to its place, well short of it at the first read (round 1, R1-9: under load the first read came later in the slide) (" + JSON.stringify(r.slide) + ")");
  assert.strictEqual(r.s402.title, "10 Sessions", "the title as a card's: \"10 Sessions\"");
  assert.ok(r.s402.height < 115 && r.s402.height > 100, "his pick K is compact: " + r.s402.height + " points (132 before)");
  assert.deepStrictEqual(r.monthChange, { page: "plan", view: "client" }, "a 4-week plan's Change opens its page (the date, +4 weeks); v361: its \u2026 menu's Plan & Access");
  assert.strictEqual(r.roll, true, "a session counted while her page is up: the number rolls into place");
  // v359's check round 1
  const q = r.r1;
  assert.deepStrictEqual([q.herBefore, q.herAfter], [100, 100], "R1-1: her app's redraw (her plan ended: a new view each minute) leaves the line as it is");
  assert.deepStrictEqual([q.backBefore, q.backAfter], [40, 40], "R1-2: Back to her page leaves the line at its length (it emptied and slid again; the swipe's picture snapped)");
  assert.deepStrictEqual([q.rollGone.on, q.rollGone.after], [true, false], "R1-2: the roll's class comes off once it has played (a picture taken later rolled it again)");
  assert.deepStrictEqual([q.wideUnder, q.narrowUnder], [false, true], "R1-4: the words' place measured again as the window changes (402 -> 600: beside, -> 320: under)");
  assert.ok(q.bigText.right <= q.bigText.change, "R1-3: the largest Text Size on a 320 screen: \"Ended Dec 4\" wraps before Change (" + JSON.stringify(q.bigText) + ")");
  assert.deepStrictEqual([q.editMonthly.open, q.editMonthly.steps, q.editMonthly.actions], [true, false, false], "R1-5: a Change left open closes when the package becomes a 4-week plan");
  assert.deepStrictEqual([q.flush.wrapped, q.flush.indent], [true, 0], "R2-2: wrapped at the largest Text Size, the date starts flush under \"Ended\" (it kept a 4-point indent)");
  assert.deepStrictEqual([q.noPlanBack.before, q.noPlanBack.after], [40, 40], "R2-1: Back to her page after a client with no plan leaves the line at its length");
});

test("R1-6: his own package names read as he typed them; only the app's own names read as titles", () => {
  page(tenOf(4)); assert.strictEqual($("planName").classList.contains("appname"), true, "10 sessions: the app's name, a title");
  page({ id: "pm", name: "4-week plan", kind: "monthly", until: day(19) }); assert.strictEqual($("planName").classList.contains("appname"), true, "4-week plan: the app's name");
  page(tenOf(4, { name: "PT w/ Alex" })); assert.deepStrictEqual([$("planName").textContent, $("planName").classList.contains("appname")], ["PT w/ Alex", false], "his own: as typed");
});
