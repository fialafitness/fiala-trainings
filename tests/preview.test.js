// His asks, 10 Nov: "I want to create a workout preview very simple and clean … and add it to the swipe options … at the bottom there will be
// something like go to workout and cancel"; "it can look like my closed cards in actual workout", "not exactly like that but aesthetically
// pleasing and simple"; then "I want nicer preview", "no green lines in preview", "I don't need any buttons and chevrons", "I want the preview
// option on the same swipe as reschedule and skip", "leave it as is just add preview" (Today stays a missed workout's), "it can say start
// workout … whatever Apple would say" (Apple's Fitness: Start Workout on a planned one). A sheet on the page's grey: the workout's title and
// day as its page writes them, its cards as Apple draws an inset grouped list (one card per number, a superset together): each exercise's
// number, name (and subtitle), and sets and reps as the workout's cards write them; a finished card says so in a quiet line, nothing green;
// Start workout and Cancel at the foot. The swipe itself runs in row-swipe-probe.mjs, the sheet's buttons in month-menu-probe.mjs.
import fs from "node:fs";
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
import { TEMPLATES_ID } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return fns.localIso(d); };   // the app's local day (never UTC)
const longDay = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d, 12).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", ...(y !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
const row = (id, label, name, sets, reps, extra = {}) => ({ id, label, name, sets, reps, rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...extra });
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); fns.closePreview(); };
const page = (client, rows, extra = {}) => {
  quiet(); app.reset(); app.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts" });
  maps.clients.set("c1", { id: "c1", name: "Jane", unit: "lb" }); maps.clients.set(TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates" });
  maps.trainings.set("w1", { id: "w1", clientId: "c1", title: "Shoulders + back", date: day(1), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...extra });
  maps.trainings.set("tp", { id: "tp", clientId: TEMPLATES_ID, title: "Push", date: null, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [] });
  app.set({ view: { name: "client", id: "c1" } }); fns.render();
};
// elements that keep what is put in them while fn runs (the shared stand-in drops them); the sheet's cards are kept as they are drawn, and
// every element made (got.all); a chip's lookups answer (the workout page's cards ask for them)
function seeing(fn) {
  const make = document.createElement, cards = $("pvCards"), got = { cards: [], all: [] };
  const chip = (sel) => (sel === ".chip" ? make("div") : null);
  document.createElement = (tag) => { const e = make(tag); e.kids = []; e.append = (...k) => { e.kids.push(...k); }; e.appendChild = (c) => { e.kids.push(c); return c; }; e.closest = chip; e.querySelector = () => { const c = make("input"); c.closest = chip; return c; }; e.querySelectorAll = (sel) => (sel === ".specs .chip" ? [make("div"), make("div")] : []); got.all.push(e); return e; };
  cards.replaceChildren = (...k) => { got.cards = k; };
  try { return fn(got); } finally { document.createElement = make; delete cards.replaceChildren; }
}
const walk = (n, f) => { f(n); for (const k of n.kids || []) if (k && typeof k === "object") walk(k, f); };
const capOf = (el) => el.textContent + el.kids.map((k) => k.textContent).join("");   // a caption's words, its "· Superset" included
const tx = (k) => (k && typeof k === "object" ? (k.kids && k.kids.length ? k.kids.map(tx).join("") : String(k.textContent || "")) : "").replace(/\u00a0/g, " ");   // v395: a line's words as VoiceOver reads them, its spans' and text nodes' together (the checkmark heard as "Finished")
const card = (w) => { const c = w.kids[1]; return { grp: w.className, cap: w.kids[0].className + ":" + capOf(w.kids[0]), cls: c.className, rows: c.kids.filter((k) => k.className === "pv-row").map((r) => ({ l: r.kids[0].textContent, b: r.kids[1].kids.map((k) => (k.className === "pv-sum" ? "sum:" + k.kids.map((s) => s.textContent).join(" \u00b7 ") : k.className + ":" + tx(k))) })), foot: c.kids.filter((k) => k.className === "pv-foot").map((f) => f.kids.map(tx)) }; };   // a card under its caption

test("the preview: the title and day as the workout page writes them; one card per number (a superset together) under its caption as the client's workout page writes it (\"EXERCISE 2 \u00b7 SUPERSET\", his pick B), each exercise's number, name and subtitle, and its sets and reps as the workout's cards write them; both views", () => {
  for (const client of [false, true]) {
    page(client, [row("a", "1", "Back squat", 4, "8"), row("b", "2a", "Seated dumbbell front raise (neutral-grip)", 3, "10, 8, 6"), row("c", "2b", "Plank", 3, "30 sec"), row("d", "3", "Walking lunge", 1, "8 / side")]);
    seeing((got) => {
      assert.strictEqual(fns.openPreview("w1"), true);
      assert.deepStrictEqual([$("pvTitle").textContent, $("pvDay").textContent], ["Shoulders + back", longDay(day(1))], "its title, its day (\"Wednesday, Nov 11\")");
      assert.deepStrictEqual(got.cards.map(card), [
        { grp: "pv-grp", cap: "pv-cap:Exercise 1", cls: "pv-card", rows: [{ l: "1", b: ["pv-n:Back squat", "sum:4 sets \u00b7 8 reps"] }], foot: [] },
        { grp: "pv-grp", cap: "pv-cap:Exercise 2 \u00b7 Superset", cls: "pv-card", rows: [{ l: "2a", b: ["pv-n:Seated dumbbell front raise", "pv-sub:neutral-grip", "sum:3 sets \u00b7 10, 8, 6 reps"] }, { l: "2b", b: ["pv-n:Plank", "sum:3 sets \u00b7 30 sec"] }], foot: [] },
        { grp: "pv-grp", cap: "pv-cap:Exercise 3", cls: "pv-card", rows: [{ l: "3", b: ["pv-n:Walking lunge", "sum:1 set \u00b7 8 reps / side"] }], foot: [] },
      ], (client ? "client" : "coach") + ": the cards");
    });
  }
  quiet();
});

test("a finished card says so in a line (green on a finished workout's cards since his pick of 11 Nov, \"green just like in history\"; before, plain at his ask): finished, finished early, or skipped with nothing logged, the same lines its folded card writes; nothing added: a line", () => {
  const full = { done: true, setsDone: 3 };
  page(true, [row("a", "1a", "Bench press", 3, "8", full), row("b", "1b", "Row", 3, "8", full),
    row("c", "2", "Dip", 4, "12", { done: true, setsDone: 2, earlyReason: "Tired" }),
    row("d", "3", "Curl", 3, "10", { done: true, setsDone: 0, earlyReason: "Pain" }), row("e", "4", "Shrug", 3, "10")]);
  seeing((got) => {
    fns.openPreview("w1");
    assert.deepStrictEqual(got.cards.map(card), [
      { grp: "pv-grp", cap: "pv-cap:Exercise 1 \u00b7 Superset", cls: "pv-card done", rows: [{ l: "1a", b: ["pv-n:Bench press", "sum:3 sets \u00b7 8 reps", "pv-st:Finished, \u2713 3 of 3 sets"] }, { l: "1b", b: ["pv-n:Row", "sum:3 sets \u00b7 8 reps", "pv-st:Finished, \u2713 3 of 3 sets"] }], foot: [] },   // v395 (his pick, 26 Dec 2026): a superset's exercises each say their own count under their name
      { grp: "pv-grp", cap: "pv-cap:Exercise 2", cls: "pv-card done", rows: [{ l: "2", b: ["pv-n:Dip", "sum:4 sets \u00b7 12 reps"] }], foot: [["Finished early, \u2713 2 of 4 sets", "Tired"]] },
      { grp: "pv-grp", cap: "pv-cap:Exercise 3", cls: "pv-card", rows: [{ l: "3", b: ["pv-n:Curl", "sum:3 sets \u00b7 10 reps"] }], foot: [["Skipped \u00b7 Pain"]] },
      { grp: "pv-grp", cap: "pv-cap:Exercise 4", cls: "pv-card", rows: [{ l: "4", b: ["pv-n:Shrug", "sum:3 sets \u00b7 10 reps"] }], foot: [] },
    ]);
    assert.deepStrictEqual(fns.groupSummary({ rows: [row("x", "1", "A", 3, "8", full)] }), { early: false, skipped: false, rich: [[{ t: "\u2713\u00a03\u00a0of\u00a03\u00a0sets", k: "ok", mark: true }]], per: null, lines: ["\u2713\u00a03\u00a0of\u00a03\u00a0sets"] }, "the workout page's folded card and the preview write the same lines (one helper)");
  });
  page(false, []);
  seeing((got) => { fns.openPreview("w1"); assert.deepStrictEqual(got.cards.map((c) => [c.className, c.textContent]), [["pv-none", "Nothing added yet"]]); });
  quiet();
});

test("a finished workout's preview greens only the cards that were done, as its page in History does: one skipped with nothing logged, or never started, stays plain (the review's catch, 11 Nov: every card of a finished workout had gone green)", () => {
  for (const client of [true, false]) {
    page(client, [row("a", "1", "Bench press", 3, "8", { done: true, setsDone: 3 }), row("b", "2", "Pull-up", 3, "8", { done: true, setsDone: 0, earlyReason: "Tired" }),
      row("c", "3", "Dip", 4, "12", { done: true, setsDone: 2 }), row("d", "4", "Plank", 3, "30 sec")], { date: day(-1), completedAt: new Date().toISOString() });
    seeing((got) => {
      fns.openPreview("w1");
      assert.strictEqual($("pvCards").className, "pv-cards st-done", "a finished workout");
      assert.deepStrictEqual(got.cards.map((w) => [w.kids[1].className, (w.kids[1].kids.find((k) => k.className === "pv-foot") || { kids: [] }).kids.map(tx).join(" / ")]), [
        ["pv-card done", "Finished, \u2713 3 of 3 sets"], ["pv-card", "Skipped \u00b7 Tired"], ["pv-card done", "Finished early, \u2713 2 of 4 sets"], ["pv-card", ""]],
        (client ? "client" : "coach") + ": the fern on the done (finished, finished early with sets logged), plain on the skipped with nothing logged and on the one never started");
    });
  }
  quiet();
});

test("it opens for a workout of a client's, in both views, and holds the page while it is up; never for a template, never twice, never over another question; rows next to each other under one number are one card", () => {
  for (const client of [false, true]) {
    page(client, [row("a", "1", "Squat", 3, "5")]);
    assert.strictEqual(fns.openPreview("w1"), true, client ? "client" : "coach");
    assert.deepStrictEqual([$("pvSheet").hidden, app.get().asking, fns.previewState()], [false, true, { id: "w1" }], "up: a sync swaps nothing under it");
    assert.strictEqual(fns.openPreview("w1"), false, "never twice");
    assert.strictEqual(fns.closePreview(), true); assert.deepStrictEqual([$("pvSheet").hidden, app.get().asking, fns.previewState()], [true, false, null], "closed: the page is the page's again");
  }
  assert.strictEqual(fns.closePreview(), false, "nothing to close");
  assert.strictEqual(fns.openPreview("tp"), true, "a template too (v288, his ask, 13 Nov: from its row on the Templates pages)"); fns.closePreview();
  assert.strictEqual(fns.openPreview("gone"), false, "deleted meanwhile: no");
  app.set({ asking: true }); assert.strictEqual(fns.openPreview("w1"), false, "another question up: it waits for that one"); app.set({ asking: false });
  assert.deepStrictEqual(fns.groupsOf([row("a", "1a", "A", 1, "1"), row("b", "1b", "B", 1, "1"), row("c", "2", "C", 1, "1"), row("d", "1", "D", 1, "1")]).map((g) => g.rows.map((r) => r.id).join("")), ["ab", "c", "d"]);
  quiet();
});

test("a sync's redraw while it is up: it shows the workout as it is now, and goes with it when it is gone", () => {
  page(true, [row("a", "1", "Squat", 3, "5")]);
  fns.openPreview("w1"); maps.trainings.get("w1").title = "Legs"; fns.render();
  assert.deepStrictEqual([$("pvTitle").textContent, fns.previewState()], ["Legs", { id: "w1" }], "renamed on the coach's side: the new title");
  maps.trainings.delete("w1"); fns.render();
  assert.deepStrictEqual([fns.previewState(), $("pvSheet").hidden, app.get().asking], [null, true, false], "deleted: it goes, and the page is free");
  quiet();
});

test("Preview in the row's touch and hold and right-click and in a missed workout's \u2026, last; each opens the preview; on the swipe no more (v407, the owner's ask of 29 Dec 2026: \"now I don't need the preview on the swipe of the workout can we change that to add time\", a tap on the row opening it since v405): Time in its place, beside Reschedule, and none on a missed one", () => {
  page(false, [row("a", "1", "Squat", 3, "5")]);
  const menu = fns.rowMenu("w1"); assert.deepStrictEqual(menu.map((it) => it.label), ["Reschedule", "Add Time", "Skip", "Preview", "Delete"]); assert.strictEqual(menu[3].icon, fns.menuIcons().eye);   // (the coach's own Delete after it, v298)
  menu[3].onPick(); assert.deepStrictEqual(fns.previewState(), { id: "w1" }, "its pick opens the preview"); fns.closePreview();
  maps.trainings.get("w1").date = day(-2); const miss = fns.missItems("w1");
  assert.deepStrictEqual(miss.map((it) => it.label), ["Do it today", "Reschedule", "Skip", "Preview", "Delete"]);
  miss[3].onPick(); assert.deepStrictEqual(fns.previewState(), { id: "w1" }); fns.closePreview();
  const make = document.createElement; document.createElement = (tag) => { const e = make(tag); e.kids = []; e.on = {}; e.appendChild = (c) => { e.kids.push(c); return c; }; e.append = (...k) => { e.kids.push(...k); }; e.addEventListener = (t, f) => { (e.on[t] ||= []).push(f); }; return e; };
  try {
    for (const [mode, classes, words] of [["next", ["swipe-act sa-skip", "swipe-act sa-time", "swipe-act sa-resched"], "Skip,Time,Reschedule"], ["missed", ["swipe-act sa-skip", "swipe-act sa-resched"], "Skip,Reschedule"]]) {
      const t = maps.trainings.get("w1"); t.date = day(mode === "missed" ? -2 : 1); for (const time of [undefined, "17:30"]) { if (time) t.time = time; else delete t.time;   // set or not, the button says the same: Time
        const li = fns.workoutRow(t, mode, true), acts = li.kids.find((k) => k.className === "swipe-acts").kids;
        assert.deepStrictEqual(acts.map((a) => a.className), classes, mode); assert.strictEqual(acts.map((a) => /<span class="sa-lbl">([^<]*)<\/span>/.exec(a.innerHTML)[1]).join(), words, mode);
        for (const a of acts) assert.ok(/<svg class="mi"[^]*fill="currentColor"/.test(a.innerHTML) && (!/sa-time/.test(a.className) || !/stroke=/.test(a.innerHTML)), "each picture filled, as the swipe's are (the calendar's two rings are lines): " + a.className);
        assert.ok(!li.kids.some((k) => /swipe-lead/.test(k.className || "")), "no swipe to the right (his pick: the same swipe)"); }
    }
  } finally { document.createElement = make; }
  quiet();
});

test("what was inert stays inert (#ctxLift, inert in the markup, lets a tap on a touch and hold's lifted row through to open it); the page behind is held while the sheet is up and given back after; the sheet itself never held", () => {
  page(true, [row("a", "1", "Squat", 3, "5")]);
  const main = { inert: false }, lift = { inert: true }, sheet = $("pvSheet"); sheet.inert = false; document.body.children = [main, lift, sheet];
  try {
    fns.openPreview("w1"); assert.deepStrictEqual([main.inert, lift.inert, sheet.inert], [true, true, false], "up: the page held, the sheet free");
    fns.closePreview(); assert.deepStrictEqual([main.inert, lift.inert, sheet.inert], [false, true, false], "closed: the page given back, the lifted copy still inert");
  } finally { document.body.children = []; }
});

test("it opens at its first card and goes into the sheet (a keyboard or VoiceOver reads it from its title); a sync's repaint keeps the reader's place; a sync's new record (mergeDown puts a new object) is what it shows", async () => {
  page(true, [row("a", "1", "Squat", 3, "5")]);
  $("pvScroll").scrollTop = 240; await tick(5); let f = 0; $("pvBox").focus = () => { f++; };
  try {
    fns.openPreview("w1"); assert.strictEqual($("pvScroll").scrollTop, 0, "at the top"); await tick(5); assert.strictEqual(f, 1, "focus into the sheet");
    $("pvScroll").scrollTop = 240; fns.render(); assert.strictEqual($("pvScroll").scrollTop, 240, "a repaint keeps the place");
    maps.trainings.set("w1", { ...maps.trainings.get("w1"), title: "Legs" }); fns.render(); assert.strictEqual($("pvTitle").textContent, "Legs", "the new record");
  } finally { delete $("pvBox").focus; quiet(); }
});

test("nothing to tap inside the cards (his ask: no buttons, no chevrons): a row is its number and its body alone; a half-done superset says nothing yet; blank reps read as the page's grey 10; a nameless exercise and an untitled workout read as their rows do", () => {
  page(true, [row("a", "1a", "Bench press", 3, "8", { done: true, setsDone: 3 }), row("b", "1b", "Row", 3, "8"), row("c", "2", "", 4, "")], { title: "  " });
  seeing((got) => {
    fns.openPreview("w1");
    assert.deepStrictEqual(got.cards.map((w) => [w.className, w.kids[1].kids.filter((k) => k.className === "pv-foot").length]), [["pv-grp", 0], ["pv-grp", 0]], "no status line until the whole card is done");
    const bad = []; for (const c of got.cards) walk(c, (n) => { if (n.tagName === "BUTTON" || /\bchev\b/.test(n.className || "")) bad.push(n.className || n.tagName); });
    assert.deepStrictEqual(bad, [], "no buttons, no chevrons");
    assert.deepStrictEqual(got.cards.map((w) => w.kids.map((k) => k.className)), [["pv-cap", "pv-card"], ["pv-cap", "pv-card"]], "each card under its caption, nothing else beside it");
    for (const w of got.cards) for (const r of w.kids[1].kids.filter((k) => k.className === "pv-row")) assert.deepStrictEqual(r.kids.map((k) => k.className), ["pv-l", "pv-b"], "a row: its number and its body, nothing else");
    assert.deepStrictEqual(card(got.cards[1]).rows, [{ l: "2", b: ["pv-n:Exercise", "sum:4 sets · 10 reps"] }], "blank: Exercise, and the page's 10 reps");
    assert.strictEqual($("pvTitle").textContent, "Workout");
  });
  quiet();
});

test("a card's caption, one helper for the client's workout page and the preview: Exercise and its number, a superset, tri-set or giant set beside it, Warmup for the warm-up, a label without a number just Exercise", () => {
  const C = (label, n) => fns.groupCaption({ key: fns.groupKey(label, 0), rows: Array(n).fill(0) });
  assert.deepStrictEqual([C("1", 1), C("2a", 2), C("3a", 3), C("4a", 4), C("W", 1), C("Wa", 2), C("A1", 1)], [{ main: "Exercise 1", kind: "" }, { main: "Exercise 2", kind: "Superset" }, { main: "Exercise 3", kind: "Tri-set" }, { main: "Exercise 4", kind: "Giant set" }, { main: "Warmup", kind: "" }, { main: "Warmup", kind: "Superset" }, { main: "Exercise", kind: "" }]);
});

test("the status lines' edge cases, as v257's folded card wrote them: a superset of unequal sets counts the larger, one set left, no reason given, a one-set exercise", () => {
  const L = (rows) => fns.groupSummary({ rows }).lines.map((x) => x.replace(/\u00a0/g, " "));   // (v395: the one rule's words; a superset's line here is Reorder's, each exercise's own count in turn when one fell short)
  assert.deepStrictEqual(L([row("a", "1a", "A", 4, "8", { done: true, setsDone: 4 }), row("b", "1b", "B", 3, "8", { done: true, setsDone: 3 })]), ["✓ 4 of 4 sets"]);
  assert.deepStrictEqual(L([row("a", "1", "A", 3, "8", { done: true, setsDone: 2, earlyReason: "Tired" })]), ["✓ 2 of 3 sets", "Tired"]);
  assert.deepStrictEqual(L([row("a", "1", "A", 3, "8", { done: true, setsDone: 0 })]), ["Skipped"]);
  assert.deepStrictEqual(L([row("a", "1", "A", 1, "8", { done: true, setsDone: 1 })]), ["✓ 1 of 1 set"]);
});

test("the workout page's own finished cards (one helper with the preview now): their lines, Resume only on one finished early, grey only when nothing was logged, as v257", () => {
  page(true, [row("a", "1", "Bench", 3, "8", { done: true, setsDone: 3 }), row("b", "2", "Dip", 4, "12", { done: true, setsDone: 2, earlyReason: "Tired" }), row("c", "3", "Curl", 3, "10", { done: true, setsDone: 0, earlyReason: "Pain" }), row("d", "4", "Shrug", 3, "10")]);
  seeing((got) => {
    app.set({ view: { name: "training", id: "w1" }, renderedTraining: null }); fns.render();
    assert.deepStrictEqual(got.all.filter((e) => e.className === "card-sum").map((s) => s.kids.map(tx)), [["Finished, ✓ 3 of 3 sets"], ["Finished early, ✓ 2 of 4 sets", "Tired"], ["Skipped · Pain"], []]);
    assert.deepStrictEqual(got.all.filter((e) => e.className === "resume").map((b) => b.hidden), [true, false, false, true], "Resume: on the two finished early");
    assert.deepStrictEqual(got.all.filter((e) => e.className === "block").map((b) => b.classList.contains("skipped")), [false, false, true, false], "grey: the one with nothing logged");
    assert.deepStrictEqual(got.all.filter((e) => e.className === "num").map(capOf), ["Exercise 1", "Exercise 2", "Exercise 3", "Exercise 4"], "the client's own captions, from the same helper as the preview's");
  });
  app.set({ view: { name: "client", id: "c1" } }); quiet();
});

test("the keyboard's place: back to what had it when the preview opened if it is still there and not a swipe button, else to the row's button on the client's page; never the body; given after the page is free", () => {
  page(false, [row("a", "1", "Squat", 3, "5")]);
  const main = { inert: false }, sheet = $("pvSheet"); sheet.inert = false; document.body.children = [main, sheet];
  const rowBtn = { n: 0, focus() { this.n++; } }, vc = $("vClient"); vc.querySelector = (s) => (s === 'li[data-tid="w1"] > button' ? rowBtn : null);
  const mk = (x = {}) => ({ n: 0, held: null, isConnected: true, closest: () => null, focus() { this.n++; this.held = main.inert; }, ...x });
  try {
    for (const [k, back, own] of [["live", mk(), true], ["gone", mk({ isConnected: false }), false], ["body", document.body, false], ["swipe", mk({ closest: (s) => (s === ".swipe-acts" ? {} : null) }), false]]) {
      rowBtn.n = 0; document.activeElement = back; fns.openPreview("w1"); document.activeElement = $("pvBox"); fns.closePreview(true);
      if (own) assert.deepStrictEqual([back.n, back.held, rowBtn.n], [1, false, 0], k + ": back to it, the page already free");
      else assert.deepStrictEqual([rowBtn.n, back === document.body ? 0 : back.n], [1, 0], k + ": the row's button");
    }
    const live = mk(); rowBtn.n = 0; document.activeElement = live; fns.openPreview("w1"); fns.closePreview(); assert.deepStrictEqual([live.n, rowBtn.n], [0, 0], "a tap's close (no refocus) moves nothing");
  } finally { delete vc.querySelector; document.activeElement = null; document.body.children = []; quiet(); }
});

test("the day's sheet (sheetList: a day of two workouts, Copy workout to) holds the page and gives back only that; #ctxLift, inert in the markup, stays inert; never its own sheet", async () => {
  const lift = { inert: true }, main = { inert: false }, bg = $("pickSheet"); bg.inert = false; document.body.children = [main, lift, bg];
  let no = null; const pn = $("pickNo"); pn.addEventListener = (t, f) => { if (t === "click") no = f; };
  try {
    const p = fns.sheetList({ title: "Tuesday", rows: [] });
    assert.deepStrictEqual([main.inert, lift.inert, bg.inert], [true, true, false], "up");
    no(); assert.strictEqual(await p, null);
    assert.deepStrictEqual([main.inert, lift.inert, bg.inert], [false, true, false], "closed");
  } finally { document.body.children = []; delete pn.addEventListener; }
});

test("his colour rule in any spelling (every colour one place, one reason, one use): the teal is the swipe's Time capsule alone (Preview's until v407, whose place it took), Steel blue Away's alone (v361; saved for rest before); blank or missing reps read as the page's grey 10, the reps box's own default", () => {
  const appJs = fs.readdirSync(new URL("../app/", import.meta.url)).filter((f) => f.endsWith(".js")).map((f) => fs.readFileSync(new URL("../app/" + f, import.meta.url), "utf8")).join("\n");
  const all = html + appJs;
  assert.deepStrictEqual([(all.match(/var\(--swipe-time\)/g) || []).length, /swipe-preview|sa-prev/.test(all)], [1, false], "one use: Time's capsule; nothing left of Preview's");
  assert.strictEqual((all.match(/#006072|\b0[,\s]+96[,\s]+114\b/gi) || []).length, 1, "the value once, in any spelling");
  const steel = all.split("\n").filter((l) => /#5e8ca7|\b94[,\s]+140[,\s]+167\b/i.test(l));   /* v361 (his pick of 6 Dec 2026, "I do like the circle and maybe blue progress line as well"): Steel blue is Away's, the rest timer gets another colour */
  assert.ok(steel.length > 0 && steel.every((l) => /\.plan-away\b|\.plan-card\.away\b|\.plan-bar i::after|Away's colour/.test(l)), "Steel blue only in Time Away's look (" + steel.length + " lines)");
  assert.ok(/<input class="reps tab" inputmode="decimal" placeholder="\$\{REPS_DEFAULT\}"/.test(appJs) && /const REPS_DEFAULT = "10";/.test(appJs), "the reps box's grey and the preview's blank reps: one constant");
  for (const reps of [null, undefined]) {
    page(false, [row("a", "1", "Squat", 3, reps)]);
    seeing((got) => { fns.openPreview("w1"); assert.deepStrictEqual(card(got.cards[0]).rows, [{ l: "1", b: ["pv-n:Squat", "sum:3 sets · 10 reps"] }], String(reps)); });
  }
  quiet();
});

test("the page around the preview: every sheet's own height cap (right under the status bar on a phone, as Apple's: his ask of 28 Dec 2026; 24 below it on a wider window), and the preview always that whole height, however few its exercises (his ask, 11 Nov: \"make sure the card is always the same height … its ok to have an empty space bellow in the card\"); the list's keyboard ring; the hairline's 30 is the row's left padding plus its gap", () => {
  assert.ok(/\n  \.sheet \{[^}]*max-height: calc\(100% - env\(safe-area-inset-top, 0px\) - var\(--sheet-gap\)\);/.test(html) && html.includes("\n  :root { --sheet-gap: 24px; ") && /\n  @media \(max-width: 520px\) \{\n?\s*:root \{ --sheet-gap: 0px; /.test(html), "the base cap the preview stands on");
  const css = html.slice(html.indexOf("<style>"), html.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, "");   // the page's own rules, their comments out (a size after a comment is still a size)
  const sizing = /(?:^|;)\s*(?:(?:max|min)-)?(?:height|block-size)\s*:/, decl = /^(?:(?:max|min)-)?(?:height|block-size)\s*:/;
  const own = [...css.matchAll(/([^{}]*)\{([^{}]*)\}/g)].filter((m) => /pv-sheet|#pvBox|#pvSheet/.test(m[1]) && sizing.test(m[2])).map((m) => m[1].trim().split("\n").pop().trim() + " | " + m[2].split(";").map((d) => d.trim()).filter((d) => decl.test(d)).join("; "));   // by class or by id
  assert.deepStrictEqual(own, [".sheet.pv-sheet | height: calc(100% - env(safe-area-inset-top, 0px) - var(--sheet-gap))"], "its one height: the cap itself, nothing else sizing it");
  assert.ok(html.includes(".pv-scroll:focus-visible { outline: 2px solid var(--brand); outline-offset: -2px; }"), "a keyboard sees where it is");
  const m = /\.pv-row \{[^}]*\bgap: (\d+)px;[^}]*\bpadding: \d+px \d+px \d+px (\d+)px;/.exec(html);
  assert.ok(m && +m[1] + +m[2] === 30, "the 30 in calc(30px + 2rem): the row's 18 plus its 12");
});

test("the page: the sheet on the page's grey (in dark Apple's raised pair, so it has an edge on the dimmed black), its title and day in the workout page's type, the cards as Apple's inset grouped list (green only on a finished workout's, no buttons or chevrons in them), Start workout at the foot and Apple's close cross in the corner (no Cancel); the swipe's Time capsule his peacock teal (its one job; Preview's until v407)", () => {
  assert.ok(html.includes('<div class="sheet-bg" id="pvSheet" hidden><div class="sheet pv-sheet" id="pvBox" role="dialog" aria-modal="true" aria-labelledby="pvTitle" tabindex="-1"><div class="pv-bar" id="pvBar"><button class="pv-x" id="pvX" type="button" aria-label="Close"><svg viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M1.7 1.7 16.3 16.3M16.3 1.7 1.7 16.3"/></svg></button><p class="pv-bar-title" id="pvBarTitle" aria-hidden="true"></p><div class="pv-tools"><button class="pv-x pv-more" id="pvMore" type="button" aria-label="More" aria-haspopup="menu"><svg viewBox="0 0 22 22" aria-hidden="true" fill="currentColor"><circle cx="3.13" cy="11" r="1.97"/><circle cx="11" cy="11" r="1.97"/><circle cx="18.87" cy="11" r="1.97"/></svg></button><button class="pv-edit" id="pvEdit" type="button" hidden>Edit</button><div class="pv-pager" role="group" aria-label="Workouts"><button id="pvPrev" type="button" aria-label="Previous workout"><svg viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11.5 3.2 5.7 9l5.8 5.8"/></svg></button><button id="pvNext" type="button" aria-label="Next workout"><svg viewBox="0 0 18 18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 3.2 12.3 9l-5.8 5.8"/></svg></button></div></div></div><div class="pv-scroll" id="pvScroll" tabindex="0" role="group" aria-labelledby="pvTitle"><h3 id="pvTitle"></h3><p class="pv-day" id="pvDay"></p><div class="pv-cards" id="pvCards" role="group" aria-label="Exercises"></div></div><div class="ask-actions"><button class="btn" id="pvGo" type="button">Start workout</button></div><div class="pv-miss" id="pvMiss" hidden><button class="btn tint wide soft" id="pvMissMove" type="button">Reschedule</button><button class="btn tint wide soft" id="pvMissSkip" type="button">Skip</button></div><p class="vh" id="pvSay" aria-live="polite"></p></div></div>'), "a dialog named by its title; its header first (the close cross, named Close, the name it shows once the big title is under it, not read twice, then the \u2026 named More and the arrows' pill, Previous workout and Next workout), then the list a keyboard can reach and scroll (named by the workout), the title, the day and the cards in it; Start workout filled (Apple's Fitness word), alone (no Cancel, his ask)");
  assert.ok(/\.pv-x \{[^}]*border-radius: 50%;[^}]*margin: 0;[^}]*background: var\(--disc-fill\); color: var\(--disc-ink\);[^}]*width: 44px; height: 44px;/.test(html) && html.includes(".pv-x svg { width: 18px; height: 18px; flex: none; }") && html.includes(".pv-x:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }"), "the cross: a 44-point circle in the app's round-button grey (as the back button), its 18-point mark, a keyboard's ring");
  assert.ok(html.includes("\n  .sheet.pv-sheet { background: var(--pv-bg); display: flex; flex-direction: column; padding-top: 0; position: relative; overflow: hidden; will-change: transform; height: calc(100% - env(safe-area-inset-top, 0px) - var(--sheet-gap)); }"), "a column (the list, the button) always the base sheet's whole height, under the status bar (on a phone right under it since 28 Dec 2026, as Apple's); its header floats over the list; its own layer while it is up (put back at its place mid-touch, iOS's scroll of its list goes on: measured)");
  assert.ok(html.includes(".pv-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; margin: 0 -16px; padding: 94px 16px 0; scroll-padding-top: 70px; border-radius: var(--sheet-r) var(--sheet-r) 0 0 / calc(var(--sheet-r) - var(--sheet-line)) calc(var(--sheet-r) - var(--sheet-line)) 0 0; }") && html.includes(".pv-cards { display: grid; gap: 18px; align-content: start; }"), "the title, the day and the cards scroll together, the button stays at its foot; the title 24 under the header's edge (Calendar's 30 to its bigger title); what is brought into view comes clear of the header (VoiceOver, a keyboard); the sheet's own top corners (a keyboard's ring follows them)");
  assert.ok(html.includes("\n  @media (pointer: coarse) { .pv-scroll.pv-top { overscroll-behavior-y: none; } }"), "at its top and still the list does not bounce there (iOS turns its bounce off), so a pull from it moves the sheet alone (checked on the test iPhone frame by frame); on a touch screen only (a Mac's list bounces at both ends)");
  assert.ok(html.includes("\n  .pv-scroll.pv-fits { touch-action: none; }"), "a list with nothing to scroll has no pan of its own: a touch on it is the sheet's, and nothing behind it moves (checked on the test iPhone)");
  assert.ok(html.includes(".pv-bar { position: absolute; top: 0; left: 0; right: 0; z-index: 2; height: 70px; padding: 16px; display: flex; }"), "Calendar's header (measured, iOS 27.2): 70 from the sheet's top, the cross 16 in");
  assert.ok(html.includes(".pv-bar::before { content: \"\"; position: absolute; inset: 0; background: var(--pv-strip); -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); opacity: var(--pv-on, 0); }") && !/pv-bar[^{]*\{[^}]*mask/.test(html), "see-through: blurred 6 and veiled, shown by the list's scroll, a hard edge (no fade mask)");
  assert.ok(html.includes("--pv-strip: rgba(255,255,255,0.64);") && (html.match(/--pv-strip: rgba\(44,44,46,0\.55\);/g) || []).length === 2, "the veil (measured): light 64% white, dark (both blocks) #2c2c2e at 55%");
  assert.ok(/\.pv-bar-title \{[^}]*left: 68px; right: 180px; top: 16px; height: 44px;[^}]*text-align: center; font-size: 1\.0625rem; font-weight: 600;[^}]*color: var\(--text-primary\);[^}]*opacity: 0; pointer-events: none; \}/.test(html) && !/\.pv-bar-title \{[^}]*transition/.test(html) && html.includes(".pv-bar.pv-titled .pv-bar-title { opacity: 1; }"), "the name in the header, 17 semibold, centred clear of the cross, there at once (no fade, measured) as the big title goes under");
  assert.ok(html.includes(".pv-cap { margin: 0 0 0 18px; font-size: 0.9375rem; font-weight: 600; letter-spacing: 0.015em; line-height: 1.25rem; text-transform: uppercase; color: var(--text-secondary); }") && html.includes(".pv-cap i { font-style: normal; color: var(--text-tertiary); }") && html.includes(".pv-grp { display: grid; gap: 7px; }"), "the caption in the client's workout page's small caps (15, 600, 0.015em: Apple's capitals since v292, two sizes up since v293, Steel), \"\u00b7 SUPERSET\" a shade lighter, over the number's column, 7 above its card");
  assert.ok(html.includes("    --pv-bg: var(--surface); --pv-card: var(--card); --pv-strip: rgba(255,255,255,0.64);") && (html.match(/--pv-bg: #1c1c1e; --pv-card: #2c2c2e; --pv-strip: rgba\(44,44,46,0\.55\);/g) || []).length === 2, "light: the page's grey and white cards; dark (both blocks): Apple's raised #1c1c1e and #2c2c2e");
  assert.ok(html.includes(".pv-sheet h3 { margin: 0 4px 2px; font-size: 1.625rem; line-height: 1.15; font-weight: 600;") && html.includes(".pv-day { margin: 0 4px 16px; font-size: 1.0625rem; color: var(--text-secondary); }"), "the workout page's title (26, semibold) and its day (17, Steel)");
  const pvCss = html.slice(html.indexOf("/* the workout preview (his asks"), html.indexOf(".pv-sheet .ask-actions")); assert.ok(pvCss.length > 500, "the preview's own rules");
  assert.ok(html.includes(".pv-card { background: var(--pv-card); border: 1px solid var(--card-edge); border-radius: var(--r-card); }") && pvCss.split("\n").filter((l) => /--done|#3c7a4e|#bfe8c2/i.test(l)).every((l) => /\.st-done/.test(l)) && /\.st-done/.test(pvCss), "a workout still to do: every card as the page's; green only on a finished workout's (his pick, 11 Nov: \"green just like in history\"), never by value");
  assert.ok(html.includes(".pv-row + .pv-row::before { content: \"\"; position: absolute; top: 0; right: 0; left: calc(30px + 2rem); border-top: 1px solid var(--card-border); }") && html.includes(".pv-foot { padding: 0 16px 13px calc(30px + 2rem);"), "Apple's inset hairline, from the name to the card's edge, and the finished line under the name: both move with the number's column");
  assert.ok(html.includes(".pv-l { flex: none; width: 2rem; font-size: 1.0625rem; font-weight: 500; color: var(--text-tertiary);") && /\.pv-n \{[^}]*font-size: 1\.0625rem;[^}]*font-weight: 600;[^}]*color: var\(--text-primary\);/.test(html) && /\.pv-sum \{[^}]*font-size: 0\.9375rem;[^}]*color: var\(--text-secondary\);/.test(html), "the number quiet in a column that grows with Text Size (\"12b\" stays clear of the name), the name 17 semibold in ink, sets and reps 15 in Steel (what a client acts on is never tertiary)");
  assert.ok(html.includes(".pv-sum .si + .si::before { content: \"\\00b7\"; margin: 0 6px; }"), "sets \u00b7 reps");
  assert.ok(html.includes(".swipe-act.sa-time .sa-cap { background: var(--swipe-time); }") && (html.match(/--swipe-time: [^;]*;/g) || []).join() === "--swipe-time: #006072;", "Time's capsule: his peacock teal, one value in both modes, its one job (his pick of 10 Nov for Preview, whose place Time took in v407)");
  assert.deepStrictEqual([(html.match(/#006072/gi) || []).length, html.split("\n").filter((l) => /#5e8ca7/i.test(l)).every((l) => /\.plan-away\b|\.plan-bar i::after|Away's colour/.test(l))], [1, true], "the teal nowhere else, and Steel blue Away's alone (his rule: every colour one place, one reason, one use; v361)");
});
