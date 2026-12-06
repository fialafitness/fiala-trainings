// Run by look-v300.test.js in its own process: a Health details wheel (the real wheelCol, v300: its rows no longer each ask for a layer of their
// own: smoother on an iPhone) built in headless Chrome's real page (chrome-page.js) and asked what each row is drawn with.
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => { const { fns } = window.__i; if (!fns.wheelCol) return { wheel: false };
  const w = fns.wheelCol({ items: Array.from({ length: 30 }, (_, i) => String(100 + i)), sel: 10, label: "Weight", pos: "", onPick() {} });
  const host = document.createElement("div"); host.className = "hd-wheels"; host.append(w.el || w); document.body.append(host); await __wait(200);
  const rows = [...host.querySelectorAll(".hd-it")]; const out = { wheel: true, rows: rows.length, willChange: [...new Set(rows.map((r) => getComputedStyle(r).willChange))] };
  host.remove(); return out; })()`));
