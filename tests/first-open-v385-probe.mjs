// v385: a first open of the real page (index.html and the real app/*.js) in headless Chrome with a brand-new profile, run by
// first-open-v385.test.js in a process of its own. Its own file server on 127.0.0.1 serves this copy of the repo (the folder above tests/), with
// main.js held back HOLD_MAIN ms and a stand-in for Google's font stylesheet (the page's link pointed at it; an @font-face for Inter from the
// repo's own fonts/Inter-Regular.ttf) held back HOLD_CSS ms, both counted from the page's own request. Every other name is refused but the
// Supabase project's, which goes to a counting socket on 127.0.0.1 (it closes each connection: no data leaves, the count is what is asked).
// sw.js answers 404, as in chrome-page.js (no worker in the way); the library is served, so the first screen is the sign-in page a new client sees.
// Prints one JSON line: every request with the time it came in (ms after the page's own request), when main.js and the stylesheet were sent,
// when boot ran (its first line writes "Version N" in Settings), when the first words were on screen and whether Inter was in at that frame (and
// how many frames showed words before it was), the connections to the Supabase address, and the stylesheet and Inter at the end.
// The case is the first argument: "hold" (the default: the stylesheet 6 s), "late" (2.2 s: after main.js, within boot's wait for Inter) or
// "fail" (the stylesheet answers 404 at once).
import http from "node:http";
import net from "node:net";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CHROME } from "./chrome-page.js";
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "..");
const CASE = process.argv[2] || "hold", HOLD_MAIN = 1500, HOLD_CSS = CASE === "late" ? 2200 : CASE === "fail" ? 0 : 6000;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".ttf": "font/ttf" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const html0 = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const fontLink = (/<link rel="stylesheet"[^>]*href="(https:\/\/fonts\.googleapis\.com\/[^"]+)"/.exec(html0) || [])[1];
const supaHost = new URL((/const SUPABASE_URL = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "app", "main.js"), "utf8")) || [])[1]).host;
const out = { case: CASE, requests: [], mainSent: null, cssSent: null, boot: null, text: null, supa: [], end: null };
let t0 = 0;
const at = () => (t0 ? Date.now() - t0 : -1);
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  if (p === "/index.html" && !t0) t0 = Date.now();
  out.requests.push({ at: at(), path: p + u.search });
  if (p === "/__boot") { if (out.boot === null) out.boot = at(); res.writeHead(204); res.end(); return; }
  if (p === "/__text") { if (out.text === null) out.text = at(); res.writeHead(204); res.end(); return; }
  if (p === "/__gf/css") {
    await sleep(Math.max(0, t0 + HOLD_CSS - Date.now()));
    out.cssSent = at();
    if (CASE === "fail") { res.writeHead(404, { "Cache-Control": "no-store" }); res.end(); return; }
    res.writeHead(200, { "Content-Type": "text/css", "Cache-Control": "no-store" });
    res.end("@font-face { font-family: 'Inter'; font-style: normal; font-weight: 400; src: url(/fonts/Inter-Regular.ttf) format('truetype'); }\n");
    return;
  }
  if (p === "/index.html") {
    res.writeHead(200, { "Content-Type": "text/html", "Cache-Control": "no-store" });
    res.end(fontLink ? html0.split(fontLink).join("/__gf/css") : html0);
    return;
  }
  const f = path.join(ROOT, p);
  if (p === "/sw.js" || !f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  if (p === "/app/main.js") { await sleep(Math.max(0, t0 + HOLD_MAIN - Date.now())); out.mainSent = at(); }
  res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(f).pipe(res);
});
const supa = net.createServer((s) => { out.supa.push(at()); s.on("error", () => {}); s.destroy(); });
const BOOT_WATCH = `(() => { const iv = setInterval(() => { const v = document.getElementById("appVersion"); if (v && v.textContent) { clearInterval(iv); fetch("/__boot").catch(() => {}); } }, 10);
  const L = window.__letters = { first: null, interAtFirst: null, fallback: 0, frames: 0 };   // every frame from the page's start: words on screen, and Inter in or not
  const inter = () => { try { let ok = false; document.fonts.forEach((f) => { if (f.family.replace(/["']/g, "") === "Inter" && f.status === "loaded") ok = true; }); return ok; } catch (_) { return false; } };
  const tick = () => {
    L.frames++;
    const words = document.body ? document.body.innerText.replace(/\\s+/g, "").length : 0, i = inter();
    if (words > 0) { if (L.first === null) { L.first = Math.round(performance.now()); L.interAtFirst = i; fetch("/__text").catch(() => {}); } if (!i) L.fallback++; }
    if (L.first === null || (!i && performance.now() - L.first < 3000)) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick); })();`;
let proc = null, prof = null, ws = null;
const done = () => { try { ws && ws.close(); } catch (_) {} try { proc && proc.kill("SIGKILL"); } catch (_) {} try { server.close(); supa.close(); } catch (_) {} try { prof && fs.rmSync(prof, { recursive: true, force: true }); } catch (_) {} };
process.on("exit", done); for (const s of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(s, () => process.exit(1));   // stopped at its test's time limit: its Chrome goes with it (chrome-page.js)
try {
  if (!fs.existsSync(CHROME)) throw new Error("this check needs Google Chrome at " + CHROME + " (or CHROME=<path>)");
  if (!fontLink) throw new Error("no Google Fonts stylesheet link in index.html");
  await new Promise((r) => server.listen(0, "127.0.0.1", r)); await new Promise((r) => supa.listen(0, "127.0.0.1", r));
  const port = server.address().port, sport = supa.address().port;
  prof = fs.mkdtempSync(path.join(os.tmpdir(), "fiala-first-open-"));
  proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars",
    "--disable-background-networking", "--disable-component-update", "--disable-sync",
    "--host-resolver-rules=MAP " + supaHost + " 127.0.0.1:" + sport + ", MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "about:blank"], { stdio: "ignore" });
  let dport = 0; for (let i = 0; i < 150 && !dport; i++) { await sleep(100); try { dport = Number(fs.readFileSync(path.join(prof, "DevToolsActivePort"), "utf8").split("\n")[0]) || 0; } catch (_) {} }
  let tgt = null; for (let i = 0; i < 100 && !tgt; i++) { try { tgt = (await (await fetch("http://127.0.0.1:" + dport + "/json")).json()).find((t) => t.type === "page"); } catch (_) {} if (!tgt) await sleep(100); }
  if (!tgt) throw new Error("Chrome did not start");
  ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 402, height: 874, deviceScaleFactor: 3, mobile: true });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: BOOT_WATCH });
  await send("Page.navigate", { url: "http://127.0.0.1:" + port + "/" });
  const END = `(() => { const l = [...document.querySelectorAll('link[rel="stylesheet"]')].find((x) => x.getAttribute("href") === "/__gf/css");
    const inter = [...document.fonts].filter((f) => f.family.replace(/["']/g, "") === "Inter").map((f) => f.status);
    return { media: l ? l.media : null, inter, version: (document.getElementById("appVersion") || {}).textContent || "", letters: window.__letters || null }; })()`;
  for (let i = 0; i < 400; i++) {   // until the stylesheet has been in (or failed) for a while, the words are up and Inter has loaded (unless the stylesheet failed) (or 20 s more)
    await sleep(50);
    if (out.cssSent === null || out.text === null || at() < Math.max(out.cssSent, out.text) + 300) continue;
    out.end = await evalJs(END);
    if (out.end && (CASE === "fail" || out.end.inter.includes("loaded")) && out.boot !== null) break;
  }
  out.port = port;
} catch (e) { out.error = String(e && e.stack || e); }
done();
console.log(JSON.stringify(out));
process.exit(0);
