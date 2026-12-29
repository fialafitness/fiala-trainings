// Run by alert-cards.test.js, in parts side by side, each a process of its own: one of the coach's phone alerts tapped while a slide-up card is up.
// Every card of the coach's app, from card-list.js, so a card added there is tried here too: open; on its way down; with words half typed in it. What the
// worker gives the page as an alert is tapped is given to it here (alertIn), as in alerts-probe.mjs. The real page in headless Chrome (chrome-page.js) at
// the owner's iPhone's home-screen size, made-up people only.
//   alert-cards-probe.mjs '{"part":[k,n],"only":["note"]}'    every n-th card from the k-th; only those named
// Prints one JSON line: base, the page an alert opens with no card there; cards, by name: open, going, typed, each the page the tap came to.
import { runScene } from "./chrome-page.js"; import { CARDS } from "./card-list.js";
const A = JSON.parse(process.argv[2] || "{}"), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// (the card list's own question for a name gives it no key to keep it under; every such question of the app does: askName)
const keeps = (c) => (c.name === "rename" ? { ...c, open: c.open.replace("max: 40 }", 'max: 40, keep: "name:try" }') } : c);
const LIST = CARDS.map(keeps).filter((c) => c.who === "coach" && (!A.only || A.only.includes(c.name))).filter((c, k) => !A.part || k % A.part[1] === A.part[0]);

await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  await p.evalJs(`(() => {
    window.__errs = []; window.addEventListener("error", (e) => window.__errs.push(String(e.message).slice(0, 160))); window.addEventListener("unhandledrejection", (e) => window.__errs.push("promise: " + String((e.reason && e.reason.message) || e.reason).slice(0, 160)));
    const drawn = (el) => !!el && !el.hidden && el.getClientRects().length > 0;
    window.__up = async (id) => { for (let k = 0; k < 150 && !drawn(document.getElementById(id)); k++) await __wait(16); await __wait(20); const s = document.getElementById(id)?.querySelector(".sheet, .hq-sheet"); for (let k = 0; k < 90 && s && s.getAnimations().some((a) => a.playState !== "finished"); k++) await __wait(16); await __wait(380); return drawn(document.getElementById(id)); };   /* up, its slide over */
    window.__n = 0; window.__tap = (open) => window.__i.fns.alertIn({ open, at: Date.now() + (++window.__n) });
    /* the page as it stands: which one, no card or layer over it, none of the app's own marks for a card left on it, the strip under the phone's clock in the page's own colour */
    window.__look = () => { const i = window.__i, s = i.get(), over = document.elementFromPoint(201, 406);
      return { view: s.view.name + "/" + (s.view.id || ""), tab: s.tab, page: i.fns.settingsPage().open || "", sections: [...document.querySelectorAll("section[id^=v]")].filter(drawn).map((e) => e.id).join(), up: [...document.querySelectorAll(".sheet-bg, .hq-ask, .pa-ask, #whenBg, #ctxDim")].filter(drawn).map((e) => e.id || e.className).join(),
        body: [...document.body.classList].sort().join(" "), off: document.querySelectorAll(".card-off").length, inert: [...document.body.children].filter((e) => e.inert && e.id !== "ctxLift").map((e) => e.id || e.tagName).join(), strip: getComputedStyle(document.getElementById("topEdge")).backgroundColor, asking: !!s.asking, under: over && over.closest(".sheet-bg, .hq-ask, #whenBg, #ctxDim") ? "a card" : "the page" }; };
    /* a workout of the made-up client's, finished by them, that no card stands on: where the alert goes */
    window.__news = () => window.__i.maps.trainings.set("t77", { id: "t77", clientId: "c1", title: "Alert day", date: window.__i.fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: new Date(Date.now() - 180000).toISOString(), completedBy: "client", rows: [{ id: "q1", label: "1", name: "Row", sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: ["8", "8", "8"], setsDone: 3, done: true, note: "", alts: [] }] });
    window.__asked = () => { const f = window.__i.fns; return f.dqAsked() ? "discard" : drawn(document.getElementById("askSheet")) ? "question" : ""; };
    window.__settle = async (want) => { for (let k = 0; k < 60; k++) { if (__asked() || JSON.stringify(__look()) === want) break; await __wait(50); } await __wait(250); return { ...__look(), asked: __asked() }; };   /* standing as it should, or 3 s gone; and still so a moment later */
    return true; })()`);
  const GO = `__tap({ k: "done", c: "c1", t: "t77" });`, out = { cards: {} };
  out.base = await ev(`__seed({ view: "clients" }); __news(); await __wait(120); ${GO} await __wait(900); return __look();`); const settle = `return __settle(${J(J(out.base))});`;
  const open = async (c) => { const up = await ev(`${c.open} return __up(${J(c.id)});`); await ev(`__news(); return 1;`); return up; };
  for (const c of LIST) {
    const r = out.cards[c.name] = {};
    r.up = await open(c); r.open = await ev(`${GO} ${settle}`); r.back = await ev(`$("back").click(); await __wait(500); const s = i.get(); return s.view.name + "/" + s.view.id + " " + s.tab;`);
    // its own cross (or Cancel) pressed, the alert told while it slides away
    await open(c); r.going = await ev(`const x = [...document.querySelectorAll(${J(c.x)})].find((e) => e.getClientRects().length); x.click(); await __wait(30); ${GO} ${settle}`); await ev(`$("back").click(); await __wait(400); return 1;`);
    // words half typed in its box: asked first, or kept for the next time it is opened
    if (!c.box) continue;
    await open(c); const at = await ev(`const b = [...document.querySelectorAll(${J(c.box)})].find((e) => e.getClientRects().length); if (!b) return null; b.focus(); return b.value;`); if (at == null) { r.typed = null; continue; }
    await p.send("Input.insertText", { text: "Half a word" }); await sleep(120); r.typed = await ev(`${GO} ${settle}`);
    if (r.typed.asked) { r.stays = r.typed.up; r.typed = { ...(await ev(`if (fns.dqAsked()) fns.dqAnswer(true); else $("askYes").click(); await __wait(120); ${settle}`)), first: r.typed.asked }; }
    await ev(`$("back").click(); await __wait(400); return 1;`); await open(c);
    r.again = await ev(`const b = [...document.querySelectorAll(${J(c.box)})].find((e) => e.getClientRects().length); return b ? b.value : null;`); r.was = at; await ev(`${GO} await __wait(500); if (fns.dqAsked()) { fns.dqAnswer(true); await __wait(500); } return 1;`);
  }
  out.errors = await ev(`return __errs;`); return out;
}, { height: 812 });
