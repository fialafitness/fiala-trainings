// Run by notes-v368-r1.test.js in its own process: v368's check round 1, R1-3, in a Mac window (1280 by 900) set to show classic scroll bars
// (chrome-page.js's `scrollbars`), in headless Chrome: the swipe back between two short pages never makes the page a point too tall, so no scroll bar
// comes and goes, and the top bar stays where it is.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = {};
  const own = async (k, fn) => { try { out[k] = await fn(); } catch (e) { out[k] = { error: String((e && e.message) || e).slice(0, 500) }; } };
  await p.evalJs(`(() => { const st = document.createElement("style"); st.textContent = "::-webkit-scrollbar { width: 15px; height: 15px; } ::-webkit-scrollbar-thumb { background: #aaa; }"; document.head.append(st); return true; })()`);   // a classic bar whatever this Mac's own setting (Show scroll bars: Automatically draws overlays, which take no room, on a Mac with no mouse): a styled one always takes its width, as inperson-bar-sb-probe.mjs does
  await own("swipe", async () => {
    await p.evalJs(`(async () => { const at = (k) => new Date(Date.now() - (100 - k) * 60000).toISOString();
      __seed({ view: "client", c: { notes: { log: [{ id: "noten00001", at: at(1), text: "Lower back rounds after rep 6.", workout: { id: "t1", title: "Upper body" }, ex: { id: "a", name: "Back squat" } }] } }, rows: [{ id: "a", label: "1", name: "Back squat" }] }); await __wait(250);
      __i.set({ tab: "notes" }); __i.fns.render(); await __wait(200); document.getElementById("tileNotes").click(); await __wait(300); document.querySelector('#coachSeg button[data-side="own"]').click(); await __wait(300);
      [...document.querySelectorAll("#noteList button.co-row")].find((x) => /Lower back/.test(x.textContent)).click(); await __wait(600); __i.fns.forceSwipe(true); return true; })()`);
    const M = `({ cw: document.documentElement.clientWidth, barX: Math.round(document.querySelector("header .bar").getBoundingClientRect().left * 2) / 2 })`;
    const T = (type, x, y) => p.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 9 }] });
    const before = await p.evalJs(M);
    await T("touchStart", 6, 500); for (let x = 16; x <= 200; x += 14) { await sleep(16); await T("touchMove", x, 500); }
    const during = await p.evalJs(M); await T("touchEnd"); await sleep(1300);
    return { before, during, after: await p.evalJs(M), page: await p.evalJs(`__i.fns.settingsPage().open || ""`) }; });
  return out;
}, { width: 1280, height: 900, scale: 1, mobile: false, touch: true, scrollbars: true });
