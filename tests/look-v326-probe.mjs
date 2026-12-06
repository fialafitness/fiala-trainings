// Run by look-v326.test.js in its own process: the Workouts page's W | M | 6M | Y control (v326: each part's tap area reaches 10 points above
// and under it, 44 in all, nothing drawn differently), laid out and hit-tested by headless Chrome (chrome-page.js: the real page, its CSS and app
// code, a made-up client's Progress tab, This week opened) on a 375-point phone, and pressed 9 points off a part (exactly there: a mouse press, as Chrome's touch taps snap to a nearby button).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => {
  await p.send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 3, mobile: true });
  const opened = await p.evalJs(`(async () => { const i = window.__i; __seed({ view: "client" }); i.set({ view: { name: "client", id: "c1" }, tab: "profile" }); i.fns.render(); await __wait(300);
    const wk = document.getElementById("pgWeek"); if (!wk) return false; wk.click(); await __wait(500); const r = document.getElementById("wkRange"); return !!(r && r.getClientRects().length); })()`);
  if (!opened) return { opened };
  const out = { opened, parts: await p.evalJs(`(() => [...document.querySelectorAll("#wkRange button")].map((b) => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, hit = (y) => { const e = document.elementFromPoint(x, y); return e ? (e.closest("#wkRange button") === b ? "it" : (e.closest("#wkRange button") ? "another" : "none")) : "none"; };
    return { range: b.dataset.range, box: __box(b), above9: hit(r.top - 9), below9: hit(r.bottom + 9), above12: hit(r.top - 12), below12: hit(r.bottom + 12) }; }))()`) };
  const tap = async (range, dy) => { const c = await p.evalJs(`(() => { const r = document.querySelector('#wkRange button[data-range="${range}"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: ${dy} < 0 ? r.top + ${dy} : r.bottom + ${dy} }; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await p.send("Input.dispatchMouseEvent", { type, x: c.x, y: c.y, button: "left", clickCount: 1 }); await p.evalJs("__wait(300)");   /* a press exactly there (Chrome's touch taps snap to a nearby button by themselves, which would hide the tap area) */
    return p.evalJs(`(() => { const b = document.querySelector('#wkRange button[aria-checked="true"]'); return b ? b.dataset.range : null; })()`); };
  out.tapUnderM = await tap("M", 9); out.tapAboveY = await tap("Y", -9); out.tapUnderW = await tap("W", 9);
  return out;
});
