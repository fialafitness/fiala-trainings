// v385 (the owner's pick of 18 Dec 2026, "Build A+B+C", after the measurements of 17 Dec): a first open on a weak signal. Three lines of index.html's
// head: (A) the page asks for the app's twelve modules at once (modulepreload): before, main.js was found only once Google's font stylesheet and
// win.js had come, and its ten imports only once its own 490 KB (gzip) had; (B) the line to the Supabase project is opened while the page loads
// (preconnect), not after the tap on Sign in; (C) Google's font stylesheet no longer holds up the scripts (media="print" until it has loaded, then
// "all"): a stylesheet still loading kept the library and the module script waiting. Measured with a stand-in network (perf-2026-12-17/, scratch
// tools outside the repo), the tap to her workout on screen: 17.5 s to 11.5 s on Chrome's Slow 4G, 16.9 s to 10.8 s in Safari on the iOS 27.2
// simulator, 4.7 s to 2.9 s on Fast 4G. C as first built drew the sign-in page for 0.2 s in the phone's own letters on a first open with a good
// signal (Google's stylesheet, at the lowest priority, came after main.js); his ask of 18 Dec 2026, "Can you build C but fully fixed without the
// downside": the head also asks for the stylesheet at once (preload), its onload asks for Inter at once, a failed one reads "all" too (onerror), and
// boot waits for Inter before it draws anything, at most LETTERS_WAIT (main.js's lettersIn). The real page in headless Chrome, a first open
// (first-open-v385-probe.mjs, a process of its own: main.js held back 1.5 s, the font stylesheet 6 s, 2.2 s or failing at once, a socket counting
// connections to the project's address) shows each. All but the late stylesheet's fail on v384 (it waited for the stylesheet); C's own four
// fail on C as first built (the static one, the stylesheet coming late, the bounded wait, and the failing stylesheet's, as on a build without
// the onerror, which waited LETTERS_WAIT).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8"), sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const read = (f) => fs.readFileSync(path.join(root, "app", f), "utf8");
const head = html.slice(0, html.indexOf("<style>"));
const imp = (/import\("(\.\/app\/main\.js\?v=\d+)"\)/.exec(html) || [])[1];
const firstScript = head.indexOf("<script"), fontAt = head.search(/<link rel="stylesheet"[^>]*fonts\.googleapis\.com/);
// main.js's modules, followed through their own static imports, and win.js, which the module script imports first
const modules = () => { const seen = new Set(), todo = ["win.js", "main.js"]; while (todo.length) { const f = todo.pop(); if (seen.has(f)) continue; seen.add(f); for (const [, g] of read(f).matchAll(/^import [^;]* from "\.\/([\w.-]+)";/gm)) todo.push(g); } return seen; };
const preloads = () => [...head.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => ({ href: m[1], at: m.index }));
const probed = {};
const probe = (c = "hold") => probed[c] || (probed[c] = JSON.parse(execFileSync(process.execPath, [path.join(here, "first-open-v385-probe.mjs"), c], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop()));
const WAIT = Number((/const LETTERS_WAIT = (\d+);/.exec(read("main.js")) || [])[1]);
const N = imp ? imp.split("?v=")[1] : "";

test("(v385, A) the head names every module the app starts with in a modulepreload link, main.js's by the import's own address, before any script or stylesheet", () => {
  assert.ok(imp, "the module script's import of main.js");
  const want = [...modules()].map((f) => (f === "main.js" ? imp : "./app/" + f)).sort(), got = preloads();
  assert.strictEqual(want.length, 12, "win.js, main.js and its ten imports: " + want.join(", "));
  assert.deepStrictEqual(got.map((l) => l.href).sort(), want, "one link for each, no other");
  for (const l of got) assert.ok(l.at < firstScript && l.at < fontAt, l.href + " comes after a script or the font stylesheet");
});

test("(v385, B) the head opens the line to the app's own Supabase project (the address main.js signs in at, crossorigin as the library's requests), before any script", () => {
  const url = (/const SUPABASE_URL = "([^"]+)"/.exec(read("main.js")) || [])[1];
  assert.ok(url, "SUPABASE_URL in main.js");
  const at = head.indexOf('<link rel="preconnect" href="' + new URL(url).origin + '" crossorigin>');
  assert.ok(at >= 0, "a preconnect to " + new URL(url).origin);
  assert.ok(at < firstScript, "before the first script");
});

test("(v385, C) the page's only stylesheet link, Google's Inter, holds up nothing: asked for at once by a preload of the same address, media=\"print\" until it has loaded or failed, then \"all\", its onload asking for Inter; sw.js keeps the same address (FONTS)", () => {
  const links = [...html.matchAll(/<link rel="stylesheet"[^>]*>/g)].map((m) => m[0]);
  assert.strictEqual(links.length, 1, links.join("\n"));
  assert.ok(/^<link rel="stylesheet" media="print" onload="this\.media='all';if\(document\.fonts\)document\.fonts\.load\('1em Inter'\)\.catch\(function\(\)\{\}\)" onerror="this\.media='all'" href="https:\/\/fonts\.googleapis\.com\/css2\?[^"]+">$/.test(links[0]), links[0]);
  const href = /href="([^"]+)"/.exec(links[0])[1], fonts = (/const FONTS = "([^"]+)"/.exec(sw) || [])[1];
  assert.strictEqual(href, fonts, "sw.js keeps the stylesheet the page asks for (FONTS)");
  const pre = head.indexOf('<link rel="preload" as="style" href="' + href + '">');
  assert.ok(pre >= 0, "a preload of the stylesheet, no crossorigin (as the stylesheet's own request, so the one download serves both)");
  assert.ok(pre < fontAt && pre < firstScript, "the preload comes before the stylesheet link and any script");
  assert.ok(WAIT > 0 && WAIT <= 1000, "boot waits for Inter at most a second (LETTERS_WAIT " + WAIT + ")");
});

test("(v385, A) a first open in Chrome: main.js and its ten imports are asked for together as the page starts, each once, all before main.js has come", () => {
  const r = probe(); assert.strictEqual(r.error, undefined, String(r.error));
  const asked = (p) => r.requests.filter((q) => q.path === p);
  for (const f of modules()) {
    const p = f === "main.js" ? "/app/main.js?v=" + N : "/app/" + f, q = asked(p);
    assert.strictEqual(q.length, 1, p + " asked for " + q.length + " times");
    assert.ok(q[0].at < r.mainSent, p + " asked for at " + q[0].at + " ms, after main.js came at " + r.mainSent + " ms (v384: its imports only once main.js was in)");
  }
  assert.strictEqual(asked("/app/main.js").length, 0, "main.js asked for without its release");
});

test("(v385, C) a first open in Chrome: the app boots while Google's font stylesheet is still on its way, and once it lands Inter is in and the link reads media \"all\"", () => {
  const r = probe(); assert.strictEqual(r.error, undefined, String(r.error));
  assert.ok(r.boot !== null && r.boot < r.cssSent, "boot at " + r.boot + " ms, the stylesheet at " + r.cssSent + " ms (v384: boot waited for it)");
  assert.ok(r.end, "the page read after the stylesheet came");
  assert.strictEqual(r.end.media, "all", "the stylesheet applies once loaded");
  assert.ok(r.end.inter.includes("loaded"), "Inter loaded: " + JSON.stringify(r.end.inter));
  assert.strictEqual(r.end.version, "Version " + N, "the release booted");
});

test("(v385, C) a first open in Chrome, Google's stylesheet coming after main.js (2.2 s, main.js 1.5 s): asked for once, at once, and the first words on screen wait for it, in Inter from their first frame (C as first built: 0.6 s in the phone's own letters)", () => {
  const r = probe("late"); assert.strictEqual(r.error, undefined, String(r.error));
  const css = r.requests.filter((q) => q.path === "/__gf/css");
  assert.strictEqual(css.length, 1, "the stylesheet asked for once (the preload's download is the stylesheet's): " + JSON.stringify(css));
  assert.ok(css[0].at < r.mainSent, "asked for at " + css[0].at + " ms, main.js came at " + r.mainSent + " ms");
  assert.ok(r.end && r.end.letters && r.end.letters.first !== null && r.text !== null, "words on screen: " + JSON.stringify(r.end));
  assert.strictEqual(r.end.letters.interAtFirst, true, "the first frame with words had no Inter: " + JSON.stringify(r.end.letters));
  assert.strictEqual(r.end.letters.fallback, 0, "frames with words before Inter was in: " + JSON.stringify(r.end.letters));
  assert.ok(r.text >= r.cssSent, "the words came at " + r.text + " ms, before the stylesheet at " + r.cssSent + " ms");
  assert.strictEqual(r.end.version, "Version " + N, "the release booted");
});

test("(v385, C) a first open in Chrome, Google's stylesheet held back 6 s: the first screen waits for Inter no longer than LETTERS_WAIT once main.js is in, and never for the stylesheet itself (C as first built: no wait; v384: until it came)", () => {
  const r = probe(); assert.strictEqual(r.error, undefined, String(r.error));
  assert.ok(r.boot !== null && r.text !== null, "boot at " + r.boot + " ms, the words at " + r.text + " ms");
  assert.ok(r.text - r.boot >= WAIT - 200, "the words came " + (r.text - r.boot) + " ms after boot: it did not wait for Inter");
  assert.ok(r.text < r.cssSent, "the words came at " + r.text + " ms, only once the stylesheet had (" + r.cssSent + " ms)");
});

test("(v385, C) a first open in Chrome, Google's stylesheet failing at once (404): nothing waits for Inter, the link reads media \"all\" (a build without the link's onerror waited LETTERS_WAIT)", () => {
  const r = probe("fail"); assert.strictEqual(r.error, undefined, String(r.error));
  assert.ok(r.boot !== null && r.text !== null, "boot at " + r.boot + " ms, the words at " + r.text + " ms");
  assert.ok(r.text - r.boot < WAIT - 300, "the words came " + (r.text - r.boot) + " ms after boot");
  assert.ok(r.end && r.end.media === "all", "the failed stylesheet reads media " + (r.end && r.end.media));
  assert.strictEqual(r.end.version, "Version " + N, "the release booted");
});

test("(v385, B) a first open in Chrome: a connection to the Supabase project's address opens as the page loads, before main.js has come", () => {
  const r = probe(); assert.strictEqual(r.error, undefined, String(r.error));
  assert.ok(r.supa.length >= 1, "no connection to the project's address (v384: none until the library's first request)");
  assert.ok(r.supa[0] < r.mainSent, "the first at " + r.supa[0] + " ms, main.js came at " + r.mainSent + " ms");
});
