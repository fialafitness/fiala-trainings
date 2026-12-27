// Run by tempo-line.test.js in its own process: a first open whose Inter comes late. The head asks for Inter as soon as its stylesheet is in, before
// main.js has come, so document.fonts' "loading" goes by unheard; the workout is drawn, its tempo lines measured, in the phone's own letters; then Inter
// comes (a file server of its own, 127.0.0.1, holds it until then). The real page in headless Chrome, the largest Text Size. Prints one JSON line.
import http from "node:http";
import fs from "node:fs";
import { runScene } from "./chrome-page.js";
let ttf = null; const held = [], give = (res) => { res.writeHead(200, { "Content-Type": "font/ttf", "Access-Control-Allow-Origin": "*" }); res.end(ttf); }, server = http.createServer((q, res) => { if (ttf) give(res); else held.push(res); });   // (check round 2, C-4: one asked for after the letting go is answered too, or a busy Mac waits for it for good)
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const face = '@font-face { font-family: "Inter"; src: url("http://127.0.0.1:' + server.address().port + '/inter.ttf"); font-weight: 100 900; }';
const init = `window.__asked = window.__heard = null; document.fonts.addEventListener("loading", () => { __asked ??= performance.now(); });
  { const F = document.fonts, add = F.addEventListener.bind(F); F.addEventListener = (t, ...a) => { if (t === "loading") __heard ??= performance.now(); return add(t, ...a); }; }   // when the app begins to listen
  new MutationObserver((_, o) => { if (!document.head) return; o.disconnect(); const s = document.createElement("style"); s.textContent = ${JSON.stringify(face)}; document.head.append(s); document.fonts.load("1em Inter").catch(() => {}); }).observe(document, { childList: true, subtree: true });`;
await runScene(async (p) => {
  const lines = `[...document.querySelectorAll("#rows .tempo-tiles.words")].map((t) => { const b = t.getBoundingClientRect(), k = [...t.querySelectorAll(".tempo-part")].map((x) => x.getBoundingClientRect()); return { spare: k.length ? +(b.right - k[k.length - 1].right).toFixed(2) : null, lines: new Set(k.map((x) => Math.round(x.top))).size, px: parseFloat(getComputedStyle(t).fontSize) }; })`;
  const before = JSON.parse(await p.evalJs(`(async () => { __seed({ client: true, rows: [{ id: "a", label: "1a", name: "Press", reps: "8", tempo: "3121" }, { id: "b", label: "1b", name: "Row", reps: "8", tempo: "X1X1" }] }); document.documentElement.style.fontSize = "24px"; await __wait(200);
    return JSON.stringify({ asked: __asked, listening: __heard, status: document.fonts.status, lines: ${lines} }); })()`));
  ttf = fs.readFileSync(new URL("../fonts/Inter-Regular.ttf", import.meta.url)); held.forEach(give);
  const after = JSON.parse(await p.evalJs(`(async () => { const face = () => [...document.fonts].some((f) => /Inter/.test(f.family) && f.status === "loaded"); for (let i = 0; i < 400 && !(face() && document.fonts.status === "loaded"); i++) await __wait(50); await document.fonts.ready; for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r)); await __wait(50); return JSON.stringify({ inter: [...document.fonts].some((f) => /Inter/.test(f.family) && f.status === "loaded"), lines: ${lines} }); })()`));
  return { before, after };
}, { init, until: "interactive" });
