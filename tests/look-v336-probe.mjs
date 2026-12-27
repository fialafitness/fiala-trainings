// Run by look-v336.test.js in its own process. v336 (the owner's pick of 3 Dec 2026, "Small leftovers first", then "Build it" after the picture
// Finish-early-leftovers): Resume at the end of a stopped exercise's line, and its check rounds' fixes, played in headless Chrome (chrome-page.js:
// the real page, its CSS and app code, a made-up client) on a 402-point phone in the client's look: real clicks and a real Enter key.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const enter = async (p) => {                                       // a keyboard's Enter on what has the focus (a button takes it as a click with no count)
  const k = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 };
  await p.send("Input.dispatchKeyEvent", { type: "keyDown", ...k, text: "\r", unmodifiedText: "\r" }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", ...k }); await sleep(50);
};
// a superset running: Walking lunge stopped after its first set (Discomfort), Step-up on with 2 of 3 done, so the card is on set 3
const ROWS = `[{ id: "a", label: "1a", name: "Walking lunge", sets: 3, setsDone: 1, done: true, earlyReason: "Discomfort", weights: ["95"], repsDone: ["8"] },
  { id: "b", label: "1b", name: "Step-up", sets: 3, setsDone: 2, weights: ["50", "50"], repsDone: ["10", "10"] },
  { id: "c", label: "2", name: "Plank", sets: 3, reps: "30 sec" }]`;
const LOOK = `(() => { const f = window.__i.fns, b = document.querySelector('#rows .block[data-key="1"]'), vis = (e) => !!e && !!e.getClientRects().length; if (!b) return null; const c = b.querySelector(".complete");
  const res = b.querySelector('.row[data-id="a"] .short-resume'), line = b.querySelector('.row[data-id="a"] .setlog-short');
  return { resume: vis(res), label: res ? res.getAttribute("aria-label") : null, line: vis(line) ? line.textContent.replace(/Resume$/, "").replace(/\u00a0/g, " ").trim() : null, pair: vis(b.querySelector(".set-pair")), complete: vis(c) ? c.textContent.trim() : null,
    chips: [...b.querySelectorAll(".tr-chips > *")].map((x) => (x.classList.contains("cur") ? "*" : "") + x.textContent.trim()).join(","), lookingBack: (f.cardSets ? [...f.cardSets().setSel.keys()] : []).length > 0 }; })()`;
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 600) }; } };
  // Resume tapped while looking back at set 2: the look-back goes, the card back on its set (check round 2, R2-4)
  await own("tap", () => p.evalJs(`(async () => { const i = window.__i; __seed({ client: true, rows: ${ROWS} }); await __wait(300);
    const r = { start: ${LOOK} }; const b = document.querySelector('#rows .block[data-key="1"]');
    const chip = b && [...b.querySelectorAll(".tr-chips > *")][1]; if (chip) chip.click(); await __wait(200); r.back = ${LOOK};
    const res = document.querySelector('#rows .block[data-key="1"] .row[data-id="a"] .short-resume'); if (res && res.getClientRects().length) res.click(); await __wait(300); r.after = ${LOOK};
    const a = i.maps.trainings.get("t1").rows.find((x) => x.id === "a"); r.rowA = { setsDone: a.setsDone, done: a.done, reason: a.earlyReason || "" }; return r; })()`));
  // Resume from the keyboard (Enter on it): the keyboard's place lands on the exercise back in play (check round 1, F3)
  await own("keys", async () => {
    const r = {};
    r.ready = await p.evalJs(`(async () => { __seed({ client: true, rows: ${ROWS} }); await __wait(300);
      const res = document.querySelector('#rows .block[data-key="1"] .row[data-id="a"] .short-resume'); if (!res || !res.getClientRects().length) return false; res.focus(); return document.activeElement === res; })()`);
    if (!r.ready) return r;
    await enter(p); await sleep(400);
    r.after = await p.evalJs(`(() => { const a = document.activeElement, row = a && a.closest && a.closest(".row"); const t = window.__i.maps.trainings.get("t1").rows.find((x) => x.id === "a");
      return { tag: a ? a.tagName : null, label: a ? a.getAttribute("aria-label") : null, row: row ? row.dataset.id : null, shown: !!a && !!a.getClientRects().length, resumed: !t.done }; })()`);
    return r;
  });
  // no Resume on a card still to come opened for a look, nor on a finished workout (check round 2, R2-2)
  await own("peek", () => p.evalJs(`(async () => { __seed({ client: true, rows: [{ id: "p", label: "1", name: "Bench press", sets: 3 },
      { id: "a", label: "2a", name: "Walking lunge", sets: 3, setsDone: 1, done: true, earlyReason: "Discomfort", weights: ["95"], repsDone: ["8"] },
      { id: "b", label: "2b", name: "Step-up", sets: 3, setsDone: 1, weights: ["50"], repsDone: ["10"] }] }); await __wait(300);
    const b2 = () => document.querySelector('#rows .block[data-key="2"]'), vis = (e) => !!e && !!e.getClientRects().length;
    const r = { ahead: b2() ? b2().classList.contains("ahead") : null }; const card = b2() && b2().querySelector(".group"); if (card) card.click(); await __wait(300);   /* a tap on the card still to come opens it for a look */
    const line = b2().querySelector('.row[data-id="a"] .setlog-short');
    r.peek = { peek: b2().classList.contains("peek"), line: vis(line) ? line.textContent.replace(/Resume$/, "").replace(/\u00a0/g, " ").trim() : null, resume: vis(b2().querySelector('.row[data-id="a"] .short-resume')) }; return r; })()`));
  await own("finished", () => p.evalJs(`(async () => { __seed({ client: true, rows: ${ROWS}, t: { completedAt: new Date().toISOString(), completedBy: "client" } }); await __wait(300);
    const blk = () => document.querySelector('#rows .block[data-key="1"]'), vis = (e) => !!e && !!e.getClientRects().length;
    const chev = blk() && [...blk().querySelectorAll("button.card-chev")].find(vis); if (chev) chev.click(); await __wait(300);   /* the card opened for a look */
    const b = blk(), line = b.querySelector('.row[data-id="a"] .setlog-short');
    return { locked: document.getElementById("rows").classList.contains("locked"), opened: b.classList.contains("peek") || b.classList.contains("open"), rowA: vis(b.querySelector('.row[data-id="a"]')), resume: vis(b.querySelector('.row[data-id="a"] .short-resume')) }; })()`));
  return out;
});
