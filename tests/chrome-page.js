// The real page (index.html, its CSS and the real app/*.js) in headless Chrome, for what only a browser's layout shows: sizes, places, gaps, and
// which CSS rule really wins on an element. Used by the layout probes (layout-probe.mjs), each in its own process. A stand-in file server on
// 127.0.0.1 serves this copy of the repo (the folder above tests/), so a run on an older copy measures that copy's own page. Nothing leaves the
// computer: every name but 127.0.0.1 is refused (no Google Fonts, no Supabase library, never the live server), so the app runs as a device that
// never signed in (localBackend), with made-up people seeded through internals(). sw.js answers 404 (no service worker in the way) unless a probe asks for
// it (`worker`: a script run before the worker's own, its stand-in for what only a device has; p.push hands the worker an alert). Since v384 the
// library is the app's own file (vendor/): it answers 404 too, as jsDelivr's was refused, unless a probe asks for it (`lib: true`).
// Chrome is Blink, not WebKit: these checks measure boxes (layout), never the iPhone's own drawing (glass, blur, the keyboard), which only
// the simulator or the iPhone shows.
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(here, "..");
export const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json", ".webmanifest": "application/manifest+json", ".ico": "image/x-icon", ".ttf": "font/ttf" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Chrome never outlives the run that opened it: one stopped at its test's time limit (SIGTERM), or ended by an error, left its Chrome running for good
// (30 Dec 2026: eleven of them, up to nine days old, on the owner's Mac, whose window server had stopped that morning while tests ran)
const open = new Set(); process.on("exit", () => { for (const done of open) done(); }); for (const s of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(s, () => process.exit(1));
export async function openPage({ width = 402, height = 874, scale = 3, dark = false, mobile = true, touch = true, scrollbars = false, lib = false, init = "", worker = null, until = "complete" } = {}) {   // until (v396): "interactive" goes on before the page's load event, which a file held back (Inter) keeps waiting   // init (v384): a script run before the page's own (a stand-in for the server)   // scrollbars: a computer's classic scroll bar (a Mac set to show them always, Windows)   // mobile and touch false: a Mac's window (a wheel, no touch screen)
  if (!fs.existsSync(CHROME)) throw new Error("these checks need Google Chrome at " + CHROME + " (or CHROME=<path>)");
  const server = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
    const f = path.join(ROOT, p);
    if (p === "/sw.js" && worker !== null) { res.writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" }); res.end(worker + "\n" + fs.readFileSync(f, "utf8")); return; }
    if (p === "/sw.js" || (!lib && p.startsWith("/vendor/")) || !f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream", "Cache-Control": worker === null ? "no-store" : "no-cache" }); fs.createReadStream(f).pipe(res);   // (no-store: Chrome holds a line of its six for each big file until it is read, and the worker, which asks for all of a release at once, waited for ever)
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const port = server.address().port, prof = fs.mkdtempSync(path.join(os.tmpdir(), "fiala-chrome-"));
  const proc = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + prof, "--no-first-run", "--no-default-browser-check", ...(scrollbars ? [] : ["--hide-scrollbars"]), "--font-render-hinting=none",
    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1", "about:blank"], { stdio: "ignore" });
  const done = () => { open.delete(done); try { proc.kill("SIGKILL"); } catch (_) {} try { server.close(); } catch (_) {} try { fs.rmSync(prof, { recursive: true, force: true }); } catch (_) {} }; open.add(done);
  let ws = null, id = 0; const wait = new Map(), regs = new Map();
  try {
    let dport = 0; for (let i = 0; i < 150 && !dport; i++) { await sleep(100); try { dport = Number(fs.readFileSync(path.join(prof, "DevToolsActivePort"), "utf8").split("\n")[0]) || 0; } catch (_) {} }
    let tgt = null; for (let i = 0; i < 100 && !tgt; i++) { try { tgt = (await (await fetch("http://127.0.0.1:" + dport + "/json")).json()).find((t) => t.type === "page"); } catch (_) {} if (!tgt) await sleep(100); }
    if (!tgt) throw new Error("Chrome did not start");
    ws = new WebSocket(tgt.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } if (d.method === "ServiceWorker.workerRegistrationUpdated") for (const r of d.params.registrations) regs.set(r.scopeURL, r); };
  } catch (e) { done(); throw e; }
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJs = async (expr) => { const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 1200)); return r.result && r.result.result ? r.result.result.value : undefined; };
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile });
  if (touch) await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setFocusEmulationEnabled", { enabled: true });   // the page as the window in front: :focus matches the box with the caret
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: dark ? "dark" : "light" }] });
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), v = (/main\.js\?v=(\d+)/.exec(html) || [])[1];
  if (init) await send("Page.addScriptToEvaluateOnNewDocument", { source: init });
  if (worker !== null) await send("ServiceWorker.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:" + port + "/" });
  let ok = false; for (let i = 0; i < 200 && !ok; i++) { await sleep(100); try { ok = await evalJs("['complete', '" + until + "'].includes(document.readyState)"); } catch (_) {} }
  // the app's own module (the page imported it by this very address: one instance), its internals for seeding made-up people
  await evalJs("(async () => { const m = await import('/app/main.js?v=" + v + "'); window.__i = m.internals(); return true; })()");
  for (let i = 0; i < 100; i++) { await sleep(50); if (await evalJs("!!(window.__i && window.__i.get().backend)")) break; }   // boot done: the device's own backend
  await sleep(200);
  const url = "http://127.0.0.1:" + port, push = async (data) => { const r = regs.get(url + "/"), a = r && await send("ServiceWorker.deliverPushMessage", { origin: url, registrationId: r.registrationId, data: JSON.stringify(data) }); if (!a || a.error) throw new Error("no worker to hand the alert to " + JSON.stringify((a && a.error) || [...regs.keys()])); };
  return { send, evalJs, url, push, pid: proc.pid, close: () => { try { ws.close(); } catch (_) {} done(); }, release: Number(v) };
}

// In the page, once the app has booted: a fresh app with one made-up client and a workout (as the in-process probes seed it), a box's measures,
// and a wait. __seed({ client, rows, view, c, t }): rows as { id, label, name, ...fields }; view "training" (the workout), "client" or a view name.
export const PAGE_HELPERS = `window.__seed = ({ client = false, rows = null, view = "training", c = {}, t = {} } = {}) => {
  const i = window.__i, { fns, maps } = i;
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  i.reset(); try { fns.setPreview(false); } catch (_) {}
  i.set({ signedIn: true, clientMode: client, myClientId: client ? "c1" : null, tab: "workouts", templateDraft: null });
  document.body.classList.toggle("client", !!client);   /* the client's look, as her sign-in sets it (applyLook) */
  const R = (id, label, name, extra = {}) => ({ id, label, name, sets: 5, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...extra });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", email: "jane@example.com", phone: "+1 555 0100", unit: "lb", notes: { log: [] }, ...c });
  maps.trainings.set("t1", { id: "t1", clientId: "c1", title: "Upper body", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null,
    rows: rows ? rows.map((r) => R(r.id, r.label, r.name, r)) : [R("a", "1", "Barbell bench press")], ...t });
  i.set({ view: view === "training" ? { name: "training", id: "t1" } : view === "client" ? { name: "client", id: "c1" } : { name: view }, renderedTraining: null }); fns.render();
  return true;
};
window.__box = (el) => { if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { x: +r.left.toFixed(2), y: +r.top.toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2), r: +r.right.toFixed(2), b: +r.bottom.toFixed(2) }; };
window.__color = (v) => { const s = document.createElement("span"); s.style.color = v; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };   /* a CSS colour or var(--x) as the page resolves it */
window.__wait = (ms) => new Promise((r) => setTimeout(r, ms));
window.__cardHome = async () => { const on = (el) => !!el && el.matches(".sheet-bg, .hq-ask, .hq-out"), moves = () => !!document.querySelector(".card-rises, .card-in[hidden], .card-in.hq-out") || document.getAnimations().some((a) => { const t = a.effect && a.effect.target; return a.playState !== "finished" && !!t && (on(t) || on(t.parentElement)); }); await __wait(20); for (let k = 0; k < 150 && moves(); k++) await __wait(16); return !moves(); };   /* v404: a card slides up for half a second, and longer on a busy Mac: what it holds is measured, or tapped by its place, once every card stands still */
window.__start = async (ms = 900) => { await __cardHome(); if (document.getElementById("pvSheet").hidden) return false; document.getElementById("pvGo").click(); await __wait(ms); return true; };   /* v405: a tap on a workout's row opens its preview while nothing is logged: on into the workout by its Start Workout, as a person goes; false: no preview came up */
true`;
// A probe's whole run: the page opened with the given options (width, height, dark), the scene run (scene(p) answers what it measured),
// one JSON line printed whatever happened (an error says so), Chrome closed.
export async function runScene(scene, opts = {}) {
  let out, p = null;
  try { p = await openPage(opts); await p.evalJs(PAGE_HELPERS); out = await scene(p); }
  catch (e) { out = { error: String((e && e.message) || e).slice(0, 800) }; }
  finally { if (p) p.close(); }
  console.log(JSON.stringify({ release: p ? p.release : null, ...out }));
  process.exit(0);
}
