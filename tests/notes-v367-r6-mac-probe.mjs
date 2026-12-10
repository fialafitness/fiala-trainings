// Run by notes-v367-r6.test.js in its own process: v367's check round 6, R6-3 and R6-4 (a mouse), in a Mac window (1280 by 900, a mouse, no touch), in
// headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people).
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LONG = Array.from({ length: 41 }, (_, k) => "Line " + (k + 1) + " of the plan for the next block.").join("\n");
const LINKED = "Keep the bar close on the way up, as in this clip: https://youtu.be/Fr2pTqYk3cM and brace before each rep.";
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__open = async (re) => { const f = __i.fns, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString(); if (f.closePosts) f.closePosts(); await __wait(60);
      __seed({ view: "client", c: { notes: { log: [{ id: "notelong01", at: at(1), text: ${JSON.stringify(LONG)} }, { id: "notelink01", at: at(2), text: ${JSON.stringify(LINKED)} }] } }, rows: [{ id: "a", label: "1", name: "Back squat" }] }); await __wait(250);
      __i.set({ tab: "notes" }); f.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
      [...document.querySelectorAll("#noteList button.co-row")].find((x) => re.test(x.textContent)).click(); await __wait(600); return true; };
    return true; })()`);
  const mouse = (type, x, y, buttons = 1) => p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" || type === "mouseMoved" ? 0 : buttons, clickCount: 1 });

  // R6-3: a long note written at its foot, scrolled down; a click on Delete Note asks at once, and the page stays where it was
  await own("deleteClick", async () => {
    await p.evalJs(`__open(/Line 1 of the plan/)`);
    await p.evalJs(`(async () => { const b = document.getElementById("cNotes"); b.focus({ preventScroll: true }); b.setSelectionRange(b.value.length, b.value.length); window.scrollTo(0, document.documentElement.scrollHeight); await __wait(300); return true; })()`);
    const before = await p.evalJs(`window.scrollY`), d = await p.evalJs(`__box(document.getElementById("noteDel"))`);
    await mouse("mouseMoved", d.x + 20, d.y + d.h / 2); await mouse("mousePressed", d.x + 20, d.y + d.h / 2); await sleep(80);
    const during = await p.evalJs(`window.scrollY`); await mouse("mouseReleased", d.x + 20, d.y + d.h / 2); await sleep(500);
    const r = { before, during, asked: await p.evalJs(`!document.getElementById("askSheet").hidden ? document.getElementById("askTitle").textContent : null`) };
    await p.evalJs(`(async () => { if (!document.getElementById("askSheet").hidden) document.getElementById("askNo").click(); await __wait(400); return true; })()`);
    r.kept = await p.evalJs(`__i.maps.clients.get("c1").notes.log.some((n) => n.id === "notelong01")`); return r; });

  // R6-3: the same note, its box left another way (a click on the page's empty space): the page stays where it was
  await own("blurStays", async () => {
    await p.evalJs(`__open(/Line 1 of the plan/)`);
    await p.evalJs(`(async () => { const b = document.getElementById("cNotes"); b.focus({ preventScroll: true }); window.scrollTo(0, document.documentElement.scrollHeight); await __wait(300); return true; })()`);
    const before = await p.evalJs(`window.scrollY`); await p.evalJs(`(async () => { document.getElementById("cNotes").blur(); await __wait(300); return true; })()`);
    return { before, after: await p.evalJs(`window.scrollY`) }; });

  // R6-4: words of a note with a link dragged over with the mouse stay selected (to copy some); the box does not take their place
  await own("selectWords", async () => {
    await p.evalJs(`__open(/Keep the bar close/)`);
    const span = await p.evalJs(`(() => { const v = document.getElementById("noteView"); if (v.hidden) return null; const n = [...v.childNodes].find((x) => x.nodeType === 3 && /Keep the bar/.test(x.data)); const r1 = document.createRange(); r1.setStart(n, 0); r1.setEnd(n, 1); const r2 = document.createRange(); r2.setStart(n, 16); r2.setEnd(n, 17); const a = r1.getBoundingClientRect(), b = r2.getBoundingClientRect(); return { x0: a.left + 1, y: a.top + a.height / 2, x1: b.left + b.width / 2 }; })()`);
    if (!span) return { view: false };
    await mouse("mouseMoved", span.x0, span.y); await mouse("mousePressed", span.x0, span.y);
    for (let k = 1; k <= 8; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: span.x0 + ((span.x1 - span.x0) * k) / 8, y: span.y, button: "left", buttons: 1 }); await sleep(20); }
    await mouse("mouseReleased", span.x1, span.y); await sleep(400);
    return p.evalJs(`({ selected: String(getSelection()), view: !document.getElementById("noteView").hidden, box: !document.getElementById("cNotes").hidden })`); });
  return out;
}, { width: 1280, height: 900, scale: 1, mobile: false, touch: false });
