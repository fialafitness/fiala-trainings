// Run by notes-v367-r1.test.js in its own process: v367's check round 1 in a Mac window (1280 by 900, a mouse and a trackpad, no touch), in headless
// Chrome (chrome-page.js: the real page, its CSS and app code, made-up people). The phone's findings are in notes-v367-r1-probe.mjs.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async ({ view = "training" } = {}) => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view, c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX }, { id: "noten00003", at: at(3), text: "Prefers morning sessions. Old left knee injury." }] } }, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: at(5), by: "client", text: "Felt my lower back round. Can you check?" }] }, { id: "b", label: "2", name: "Leg curl" }] });
      await __wait(250); return true; };
    window.__coachOwn = async () => { __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); return true; };
    window.__barHits = () => { const o = {}; for (const id of ["barThread", "barMsg", "noteSave"]) { const el = document.getElementById(id); o[id] = el && !el.hidden && el.getClientRects().length ? __box(el) : null; }
      const ht = document.querySelector("#barThread .ht"); o.pill = ht ? __box(ht) : null; o.hits = []; const el = document.getElementById("btName"), b = el && __box(el);
      if (b) for (const fx of [0.1, 0.5, 0.9]) { const h = document.elementFromPoint(b.x + b.w * fx, b.y + b.h / 2); o.hits.push(h && h.closest("#barThread") ? "pill" : h && h.closest("#barMsg") ? "barMsg" : h ? h.id || h.tagName : null); }
      return o; };
    return true; })()`);
  const mouse = async (type, x, y) => p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" || type === "mouseMoved" ? 0 : 1, clickCount: 1 });
  const click = async (b) => { const x = b.x + Math.min(20, b.w / 2), y = b.y + b.h / 2; await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };

  // R1-1 in a Mac window: the note page of a client with a phone: Messages beside Done, the whole name opens the workout
  await own("bar", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); await __coachOwn(); const x = [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)); x.click(); await __wait(500); return true; })()`);
    const r = await p.evalJs(`__barHits()`); await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(400); return true; })()`); return r; });

  // R1-2: Coaching > Notes > Only you > a note > its exercise in the bar > its workout; the trackpad's swipe back shows the note with its words and its exercise in the bar
  await own("swipe", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); await __coachOwn(); return true; })()`);
    const rb = await p.evalJs(`__box([...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)))`); await click(rb); await sleep(600);
    const pb = await p.evalJs(`__box(document.getElementById("btName"))`); await click(pb); await sleep(700);
    const r = { onWorkout: await p.evalJs(`({ name: __i.get().view.name, from: __i.get().view.from })`) };
    for (let k = 0; k < 14; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 200, y: 400, deltaX: -9, deltaY: 0 }); await sleep(16); }
    await sleep(30);
    r.mid = await p.evalJs(`(() => { const u = document.querySelector(".swipe-under"); if (!u) return null; const ta = u.querySelector("textarea"); const bars = [...document.querySelectorAll("header .bar")].map((b) => [...b.children].filter((k) => !k.hidden && getComputedStyle(k).display !== "none").map((k) => k.id)); const pill = [...document.querySelectorAll("header .bar #barThread")].filter((x) => !x.hidden).map((x) => (x.querySelector("#btName") || {}).textContent); return { words: ta ? ta.value : null, bars, pill }; })()`);
    await sleep(1200); r.after = await p.evalJs(`({ page: __i.get().settingsOpen, name: __i.get().view.name })`); return r; });

  // R1-7 (a): a link's menu over the opened banner: Escape closes the menu alone, the message stays open
  await own("bannerEsc", async () => {
    await p.evalJs(`(async () => { await __notesSeed({ view: "client" }); __i.set({ syncedOnce: true }); const f = __i.fns, t = __i.maps.trainings.get("t1"); f.bnNews(); t.rows[0].posts.push({ id: "herpost0009", at: new Date().toISOString(), by: "client", text: "Is my form close to this one? https://youtu.be/Fr2pTqYk3cM" }); f.bnNews(); await __wait(300); f.bnExpand(); await __wait(500); return true; })()`);
    const a = await p.evalJs(`__box(document.querySelector("#mbFull a.th-link"))`); await click(a); await sleep(500);
    const r = { menu: await p.evalJs(`!document.getElementById("whenBg").hidden`) };
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(500);
    r.afterEsc = await p.evalJs(`({ menu: !document.getElementById("whenBg").hidden, open: document.getElementById("msgBanner").classList.contains("open") && !document.getElementById("msgBanner").hidden })`);
    await p.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await p.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); await sleep(500);
    r.secondEsc = await p.evalJs(`({ open: document.getElementById("msgBanner").classList.contains("open") && !document.getElementById("msgBanner").hidden })`);
    return r; });
  return out;
}, { width: 1280, height: 900, scale: 1, mobile: false, touch: false });
