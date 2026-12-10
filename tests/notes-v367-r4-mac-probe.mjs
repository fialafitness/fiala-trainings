// Run by notes-v367-r4.test.js in its own process: v367's check round 4, R4-3, in a Mac window (1280 by 900, a mouse and a trackpad, no touch), in
// headless Chrome (chrome-page.js: the real page, its CSS and app code, made-up people): the swipe back's copy of the bar names its pill from the page
// Back lands on, never from whichever page painted the live pill last.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => {
    window.__notesSeed = async () => { const i = __i, f = i.fns; if (f.closePosts) f.closePosts(); await __wait(60);
      const d = f.today(), W = { id: "t1", title: "Upper body", date: d }, EX = { id: "a", name: "Back squat" }, at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view: "client", c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6. Drop to 95 lb next time.", workout: W, ex: EX }] } }, rows: [{ id: "a", label: "1", name: "Back squat", posts: [{ id: "herpost0001", at: at(5), by: "client", text: "Felt my lower back round. Can you check?" }] }, { id: "b", label: "2", name: "Leg curl" }] });
      await __wait(250); return true; };
    window.__incoming = () => [...document.querySelectorAll("header .bar #barThread")].filter((x) => !x.hidden && getComputedStyle(x).display !== "none").map((x) => (x.querySelector("#btName") || {}).textContent);
    return true; })()`);
  const mouse = async (type, x, y) => p.send("Input.dispatchMouseEvent", { type, x, y, button: "left", buttons: type === "mouseReleased" || type === "mouseMoved" ? 0 : 1, clickCount: 1 });
  const click = async (b) => { const x = b.x + Math.min(20, b.w / 2), y = b.y + b.h / 2; await mouse("mouseMoved", x, y); await mouse("mousePressed", x, y); await mouse("mouseReleased", x, y); };
  const swipeMid = async () => { for (let k = 0; k < 14; k++) { await p.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 200, y: 400, deltaX: -9, deltaY: 0 }); await sleep(16); } await sleep(30); const r = await p.evalJs(`__incoming()`); await sleep(1200); return r; };

  // a note's exercise opened its workout; Add Note there painted the shared pill with the workout; Back; the swipe back brings in the first note's exercise
  await own("note", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); const b = document.querySelector('#coachSeg button[data-side="own"]'); if (b) b.click(); await __wait(300); return true; })()`);
    await click(await p.evalJs(`__box([...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)))`)); await sleep(600);
    await click(await p.evalJs(`__box(document.getElementById("btName"))`)); await sleep(700);
    await p.evalJs(`(async () => { document.getElementById("tMore").click(); await __wait(500); [...document.querySelectorAll("#whenPop .wopt")].find((x) => x.textContent.trim() === "Add Note").click(); await __wait(500); return true; })()`);
    const painted = await p.evalJs(`document.getElementById("btName").textContent`);
    await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(700); return true; })()`);
    return { painted, onWorkout: await p.evalJs(`({ name: __i.get().view.name, from: __i.get().view.from })`), incoming: await swipeMid() }; });

  // the same from a conversation: its exercise opened the workout; Add Note there; Back; the swipe back brings in the conversation's exercise
  await own("post", async () => {
    await p.evalJs(`(async () => { await __notesSeed(); __i.fns.openPost("t1", "a", null, null, false); await __wait(500); return true; })()`);
    await click(await p.evalJs(`__box(document.getElementById("btName"))`)); await sleep(700);
    await p.evalJs(`(async () => { document.getElementById("tMore").click(); await __wait(500); [...document.querySelectorAll("#whenPop .wopt")].find((x) => x.textContent.trim() === "Add Note").click(); await __wait(500); return true; })()`);
    const painted = await p.evalJs(`document.getElementById("btName").textContent`);
    await p.evalJs(`(async () => { document.getElementById("back").click(); await __wait(700); return true; })()`);
    return { painted, onWorkout: await p.evalJs(`({ name: __i.get().view.name, from: __i.get().view.from })`), incoming: await swipeMid() }; });
  return out;
}, { width: 1280, height: 900, scale: 1, mobile: false, touch: false });
