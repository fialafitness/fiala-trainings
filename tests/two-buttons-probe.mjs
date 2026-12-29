// Run by two-buttons.test.js in its own process: a card looking back at a set done, Mark not done and Back to set N, at every phone width and Text
// Size, in both views (his "Yes I want that fix", 28 Dec 2026: at larger Text Sizes the words ran over both ends of the buttons; now one stands above
// the other where they don't fit). The real page in headless Chrome (chrome-page.js), a made-up client; then real touches on both, stacked and not.
import { runScene } from "./chrome-page.js"; import { textSize } from "./card-list.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await runScene(async (p) => {
  const out = { sizes: [], taps: {} }; let u = 0;
  const seed = (client, sets, done) => { u++; return `__seed({ client: ${client}, rows: [{ id: "x${u}", label: "${u}", name: "Bench press", sets: ${sets}, setsDone: ${done}, weights: ${JSON.stringify(Array(done).fill("50"))}, repsDone: ${JSON.stringify(Array(done).fill("8"))} }] });`; };
  // looking back at the first set: the pair, each button's box and its words'
  const look = `(async () => { await __wait(30); const c = document.querySelector("#rows .tracker .tr-chips > *"); if (c) c.click(); await __wait(40);
    const pair = document.querySelector("#rows .set-pair"); if (!pair || !pair.getClientRects().length) return null; pair.scrollIntoView({ block: "center" });
    const one = (e) => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), b = e.getBoundingClientRect(), hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { words: e.textContent, w: +a.width.toFixed(2), left: +(a.left - b.left).toFixed(2), right: +(b.right - a.right).toFixed(2), lines: [...r.getClientRects()].sort((p, q) => p.top - q.top).reduce(([n, foot], q) => (q.top >= foot - 4 ? [n + 1, q.bottom] : [n, Math.max(foot, q.bottom)]), [0, -1e9])[0], box: __box(e), hit: !!hit && (hit === e || e.contains(hit)) }; };
    return { pair: __box(pair), undo: one(pair.querySelector(".undo-set")), back: one(pair.querySelector(".complete")), wide: document.documentElement.scrollWidth > innerWidth }; })()`;
  for (const client of [true, false]) for (const w of [440, 402, 390, 375, 360, 320, 1280]) {
    await p.send("Emulation.setDeviceMetricsOverride", { width: w, height: 812, deviceScaleFactor: 2, mobile: w < 500 });
    for (const root of w === 1280 ? [16] : [16, 17.88, 19.76, 21.65, 24]) for (const [sets, done] of root === 16 || root === 21.65 ? [[4, 2], [20, 12]] : [[4, 2]]) {
      await p.evalJs(`(() => { ${textSize(root)} ${seed(client, sets, done)} return 1; })()`);
      out.sizes.push({ client, w, root, sets, m: await p.evalJs(look) });
    }
  }
  // a finger on each, side by side (the usual size) and stacked (a large one): Back to set 3 goes back to it, Mark not done asks as before
  await p.send("Emulation.setDeviceMetricsOverride", { width: 402, height: 812, deviceScaleFactor: 2, mobile: true });
  const tap = async (b) => { const x = b.x + b.w / 2, y = b.y + b.h / 2; await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] }); await sleep(50); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(500); };
  for (const [name, root] of [["side", 16], ["stack", 24]]) {
    const o = out.taps[name] = {};
    await p.evalJs(`(() => { ${textSize(root)} ${seed(true, 4, 2)} return 1; })()`);
    const a = await p.evalJs(look); await sleep(400); await tap(a.back.box);
    o.back = await p.evalJs(`(() => { const c = document.querySelector("#rows .card-foot .complete"); return { pair: !!document.querySelector("#rows .set-pair"), words: c && c.textContent }; })()`);
    await sleep(400); const b = await p.evalJs(look); await sleep(400); await tap(b.undo.box);
    o.undo = await p.evalJs(`(() => { const s = document.getElementById("askSheet"); const r = { asks: !s.hidden && document.getElementById("askTitle").textContent }; document.getElementById("askNo").click(); return r; })()`);
    await sleep(500);
  }
  return out;
}, { width: 402, height: 812, dark: true, touch: true, mobile: true });
