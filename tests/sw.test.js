// The service worker, driven in Node with a stand-in for the browser: a fake server, fake caches that read
// bodies like the real ones, fake clients. Every open must leave the phone with a page and scripts from ONE
// deploy, whatever the network does.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const src = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "sw.js"), "utf8");
const ORIGIN = "https://app.test", SW_URL = ORIGIN + "/sw.js", META = "fiala-meta", ASSETS = "fiala-assets", REL = "fiala-rel-";
const FILES = ["/index.html", "/app/main.js", "/app/catalog.js", "/app/util.js", "/app/model.js", "/app/notes.js", "/app/pdf.js", "/app/report.js", "/app/state.js", "/app/sync.js", "/app/photos.js", "/app/win.js", "/app/videos.js", "/vendor/supabase-js-2.117.2.min.js", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png", "/apple-touch-icon.png", "/favicon.ico", "/fonts/Inter-Regular.ttf", "/fonts/Inter-Bold.ttf", "/privacy.html", "/health-privacy.html"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function makeWorker() {
  const server = { version: 1, delay: 0, bodyDelay: 0, down: false, missing: new Set(), dieBody: null, etag: false, hits: [], slow: {} };   // what app.test answers; slow (v378): extra ms for one path
  const device = { failPut: null, writes: 0, failOpen: null };                                                                   // what the phone's storage does; failOpen: a cache that cannot even be opened
  class Req extends Request { constructor(input, init) { super(typeof input === "string" ? new URL(input, SW_URL).href : input, init); } }
  const keyOf = (k) => new URL(typeof k === "string" ? k : k.url, SW_URL).href;          // exact, like the real Cache API: a query is another key
  const stores = new Map();
  const refused = (key) => (Array.isArray(device.failPut) ? device.failPut : device.failPut ? [device.failPut] : []).some((s) => key.endsWith(s));
  const keep = async (m, key, r, name) => { const body = await r.arrayBuffer(); if (refused(key)) throw new Error("QuotaExceededError"); if (String(name).startsWith(REL)) device.writes++; m.set(key, new Response(body, { status: r.status, headers: r.headers })); };   // writes: release files only
  const cacheFor = (name) => { if (!stores.has(name)) stores.set(name, new Map()); const m = stores.get(name); return {
    put: (k, r) => keep(m, keyOf(k), r, name), match: async (k) => { const r = m.get(keyOf(k)); return r ? r.clone() : undefined; }, delete: async (k) => m.delete(keyOf(k)),
    add: async (req) => { const r = await fetchImpl(req); if (!r.ok) throw new Error("add failed " + keyOf(req)); await keep(m, keyOf(req), r, name); }, keys: async () => { if (name === META) device.metaLists = (device.metaLists || 0) + 1; return [...m.keys()]; } }; };   // metaLists (v386): how often the pointer cache's entries were all listed
  const caches = { open: async (n) => { if (device.failOpen === n) throw new Error("storage error"); return cacheFor(n); }, has: async (n) => stores.has(n), keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) };
  const body = (text, delay, die) => new ReadableStream({ start(c) { setTimeout(() => { const enc = new TextEncoder(); if (die) { c.enqueue(enc.encode(text.slice(0, 3))); c.error(new TypeError("network dropped")); } else { c.enqueue(enc.encode(text)); c.close(); } }, delay); } });
  async function fetchImpl(input) {
    const url = new URL(typeof input === "string" ? input : input.url); server.hits.push(url.pathname);
    const { version, delay, bodyDelay, down, dieBody, etag } = server;                   // what the server was when the request left
    if (url.origin !== ORIGIN) return new Response("lib " + url.hostname, { status: 200 });
    if (delay) await sleep(delay);
    if (server.slow[url.pathname]) await sleep(server.slow[url.pathname]);
    if (down) throw new TypeError("Failed to fetch");
    if (server.missing.has(url.pathname) || !FILES.includes(url.pathname)) return new Response("nope", { status: 404 });
    const text = url.pathname + " v" + version + (url.pathname === "/index.html" ? " main.js?v=" + version : "");   // the page names its release, like the real one
    return new Response(body(text, bodyDelay, dieBody === url.pathname), { status: 200, headers: etag ? { etag: 'W/"' + version + "-" + url.pathname + '"' } : {} });
  }
  const clientsById = { page: { url: ORIGIN + "/" }, pageA: { url: ORIGIN + "/" }, pageB: { url: ORIGIN + "/" }, copy: { url: ORIGIN + "/_test.html" } }; const listeners = {};
  const live = new Set();                                                                  // pages open right now, as the worker sees them
  const told = [];                                                                         // v386: what the worker said to each of them, unasked ({ to, m })
  const self = { addEventListener: (t, fn) => { listeners[t] = fn; }, skipWaiting: async () => {}, clients: { claim: async () => {}, get: async (id) => clientsById[id], matchAll: async () => [...live].map((id) => ({ id, url: clientsById[id].url, postMessage: (m) => told.push({ to: id, m }) })) }, location: { origin: ORIGIN, href: SW_URL } };
  const asked = [], held = [];                                                             // v386: the long waits the worker asked for (their ms), and those a test holds back (device.holdWaits) until it lets them go (letGo)
  const timer = (fn, ms) => { if (ms >= 1000) { asked.push(ms); if (device.holdWaits) { held.push(fn); return 0; } } return setTimeout(fn, ms >= 5000 ? 5 : ms >= 1000 ? 60 : ms); };   // the open's patience, shortened for the test (and v386's wait before an open's tidying, 5 s, to 5 ms)
  const letGo = () => { device.holdWaits = false; for (const fn of held.splice(0)) fn(); };
  new Function("self", "caches", "fetch", "Request", "Response", "URL", "setTimeout", src)(self, caches, fetchImpl, Req, Response, URL, timer);
  const run = async (type) => { const w = []; listeners[type]({ waitUntil: (p) => w.push(p) }); await Promise.all(w); };   // rejects as the browser would: an install whose work fails does not take over
  async function request(url, opts = {}) {
    const w = []; let out = null;
    const req = new Req(url, { method: opts.method || "GET" }); Object.defineProperty(req, "mode", { value: opts.mode || "cors" });
    listeners.fetch({ request: req, clientId: opts.clientId || "", resultingClientId: opts.mode === "navigate" ? (opts.resultingClientId || "page") : "", respondWith: (p) => { out = p; }, waitUntil: (p) => w.push(p) });
    const res = out ? await out : null;
    return { text: res && res.ok ? await res.text() : null, ok: !!(res && res.ok), handled: !!out, settle: () => Promise.allSettled(w) };
  }
  const rel = (n) => stores.get(REL + n);
  const relText = async (n, p) => { const r = rel(n) && rel(n).get(ORIGIN + p); return r ? r.clone().text() : null; };
  const current = async () => { const m = stores.get(META); const r = m && m.get(ORIGIN + "/current"); return r ? Number(await r.clone().text()) : 0; };
  const releases = () => [...stores.keys()].filter((k) => k.startsWith(REL)).map((k) => Number(k.slice(REL.length))).sort();
  return { server, device, stores, live, told, asked, letGo, rel, relText, current, releases, install: () => run("install"), activate: () => run("activate"), request,
    open: (resultingClientId = "page") => request("./", { mode: "navigate", resultingClientId }), script: (clientId = "page") => request("./app/main.js?v=99", { clientId }), util: () => request("./app/util.js", { clientId: "page" }),
    hits: (p) => server.hits.filter((x) => x === p).length,
    check: async (clientId = "page") => { const replies = [], w = []; listeners.message({ data: { type: "check" }, source: { id: clientId, postMessage: (m) => replies.push(m) }, waitUntil: (p) => w.push(p) }); await Promise.allSettled(w); return replies; } };   // a page, back on screen, asking for news
}

const PAGE = (n) => "/index.html v" + n + " main.js?v=" + n;

test("install keeps the whole release on the device, and an offline open runs on it", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  for (const f of FILES.slice(0, 14)) assert.ok(w.rel(1).has(ORIGIN + f), f + " not stored"); assert.strictEqual(await w.current(), 1);
  for (const f of FILES.slice(14)) assert.ok(w.stores.get(ASSETS).has(ORIGIN + f), f + " not kept");
  w.server.down = true;
  const page = await w.open(); assert.strictEqual(page.text, PAGE(1)); await page.settle();
  assert.strictEqual((await w.script()).text, "/app/main.js v1");
});
test("v379: an open after a deploy runs at once on the device's release and brings the new one meanwhile; the next open runs on it, page and scripts from that one release, with no second trip for the scripts", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.server.hits.length = 0;
  const first = await w.open(); assert.strictEqual(first.text, PAGE(1), "at once, from the device"); assert.strictEqual((await w.script()).text, "/app/main.js v1", "with its own scripts");
  await first.settle();
  assert.strictEqual(await w.current(), 2, "the new release is on the device"); assert.deepStrictEqual(w.releases(), [1, 2], "the release before stays for pages still running on it");
  const hits = w.hits("/app/main.js");
  assert.strictEqual((await w.open("page2")).text, PAGE(2));
  assert.strictEqual((await w.script("page2")).text, "/app/main.js v2");
  assert.strictEqual((await w.request("./app/util.js", { clientId: "page2" })).text, "/app/util.js v2");
  assert.strictEqual(w.hits("/app/main.js"), hits, "the scripts come from the release the device took, not a second request");
});
test("a slow server: the open runs on the device release, and the late release serves the next open, even offline", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.server.delay = 150;
  const page = await w.open(); assert.strictEqual(page.text, PAGE(1), "the old page while the server is slow");
  assert.strictEqual((await w.script()).text, "/app/main.js v1", "and the old scripts with it, never the new ones");
  await page.settle();
  assert.strictEqual(await w.current(), 2, "the late release is on the device for the next open");
  assert.strictEqual((await w.script()).text, "/app/main.js v1", "the running page still gets its own release after the late one lands");
  w.server.delay = 0; w.server.down = true;
  assert.strictEqual((await w.open()).text, PAGE(2), "next open: the kept release, no network needed");
  assert.strictEqual((await w.script()).text, "/app/main.js v2");
});
test("a page keeps its own release for as long as it runs, even after another page brought a newer one", async () => {
  const w = makeWorker(); await w.install();
  assert.strictEqual((await w.open("pageA")).text, PAGE(1));
  w.server.version = 2; const b = await w.open("pageB"); await b.settle();   // v379: it brings release 2 for the next open
  assert.strictEqual((await w.open("pageC")).text, PAGE(2));
  assert.strictEqual((await w.script("pageA")).text, "/app/main.js v1", "page A: still release 1");
  assert.strictEqual((await w.script("pageC")).text, "/app/main.js v2", "page C: release 2");
  assert.strictEqual((await w.request("./app/util.js", { clientId: "pageA" })).text, "/app/util.js v1");
});
test("headers arrive in time but one download dies half-way: the open runs on the device release, which stays untouched", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.server.dieBody = "/app/main.js";
  const page = await w.open(); assert.strictEqual(page.text, PAGE(1));
  assert.strictEqual((await w.script()).text, "/app/main.js v1");
  await page.settle();
  assert.strictEqual(await w.relText(1, "/index.html"), PAGE(1), "nothing of the broken bundle reached the device"); assert.ok(!w.rel(2)); assert.strictEqual(await w.current(), 1);
});
test("headers arrive in time but the downloads are slow: the open still falls back within the wait", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.server.bodyDelay = 150;
  const t0 = Date.now(); const page = await w.open();
  assert.strictEqual(page.text, PAGE(1)); assert.ok(Date.now() - t0 < 140, "served before the bodies could have landed");
  assert.strictEqual((await w.script()).text, "/app/main.js v1");
  await page.settle(); assert.strictEqual(await w.current(), 2);
  w.server.bodyDelay = 0; w.server.down = true;
  assert.strictEqual((await w.open()).text, PAGE(2));
});
test("the same release again: the open writes nothing to the device; a deploy writes the whole release", async () => {
  const w = makeWorker(); await w.install(); w.device.writes = 0;
  const a = await w.open(); assert.strictEqual(a.text, PAGE(1)); await a.settle(); assert.strictEqual(w.device.writes, 0);
  w.server.version = 2;
  const b = await w.open(); assert.strictEqual(b.text, PAGE(1), "v379: at once, from the device"); await b.settle(); assert.strictEqual(w.device.writes, 14, "the deploy, written whole meanwhile");
  assert.strictEqual((await w.open("page2")).text, PAGE(2));
});
test("the device refuses a file of the new release: the next open waits for the server and runs on its release, its scripts from the server; the release before is still whole for an offline open; once the device can take it, opens are at once again", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.device.failPut = "/app/state.js";
  const first = await w.open(); assert.strictEqual(first.text, PAGE(1), "v379: at once, from the device"); await first.settle();
  assert.ok(!w.rel(2), "a release that could not be stored whole is not stored at all"); assert.strictEqual(await w.current(), 1, "the newest pointer does not move to a release the device does not hold");
  w.server.hits.length = 0;
  assert.strictEqual((await w.open("page2")).text, PAGE(2), "the device could not take it: this open waits for the server, as every open did before v379");
  assert.strictEqual((await w.script("page2")).text, "/app/main.js v2"); assert.strictEqual(w.hits("/app/main.js"), 2, "from the server, never a mix");
  w.device.failPut = null; w.server.down = true;
  assert.strictEqual((await w.open("page3")).text, PAGE(1), "offline: the release before, untouched"); assert.strictEqual((await w.script("page3")).text, "/app/main.js v1");
  w.server.down = false; const p4 = await w.open("page4"); assert.strictEqual(p4.text, PAGE(2)); await p4.settle(); assert.ok(w.rel(2), "the device took it this time");
  w.server.delay = 400; const t0 = Date.now(); const p5 = await w.open("page5"); assert.strictEqual(p5.text, PAGE(2)); assert.ok(Date.now() - t0 < 150, "and opens are at once again"); await p5.settle();
});
test("a deploy landing in the middle of a download never mixes: the device release is served and nothing is kept", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.server.missing.add("/app/state.js");
  const page = await w.open(); assert.strictEqual(page.text, PAGE(1));
  assert.strictEqual((await w.script()).text, "/app/main.js v1");
  await page.settle(); assert.ok(!w.rel(2)); assert.strictEqual(await w.relText(1, "/index.html"), PAGE(1));
  // the page changes release between the first file and the final check. v378: counted by request, not timed (the open now looks at the page alone first, so a deploy timed to land 5 ms in raced the open's wait)
  const w2 = makeWorker(); await w2.install();
  let calls = 0; Object.defineProperty(w2.server, "version", { get: () => (++calls <= 15 ? 2 : 3), configurable: true });   // call 1: the open's look at the page says 2; calls 2-15: the fourteen files of release 2 (v384: the library is one); call 16: the page again, and deploy 3 has landed
  const got = await w2.open(); assert.strictEqual(got.text, PAGE(1), "never release 2's page with release 3's scripts: the device release instead"); await got.settle();
  assert.strictEqual(calls, 16, "the open looked at the page, fetched release 2 whole, then saw deploy 3 in the final check");
  assert.ok(!w2.rel(2), "the half-and-half download is not kept");
});
test("a half-stored release on the device is not served; the newest whole one is", async () => {
  const w = makeWorker(); await w.install();
  w.stores.set(REL + "9", new Map([[ORIGIN + "/index.html", new Response(PAGE(9))]])); w.server.down = true;
  assert.strictEqual((await w.open()).text, PAGE(1));
});
test("a late release never undoes a fresher one a later open already brought", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.server.delay = 150;
  const first = await w.open(); assert.strictEqual(first.text, PAGE(1), "v379: at once, from the device, whatever the server's pace");   // its look at the server is out, slow, at release 2
  w.server.delay = 0; w.server.version = 3;
  const second = await w.open("page2"); assert.strictEqual(second.text, PAGE(1)); await second.settle();
  assert.strictEqual(await w.current(), 3, "the second, quick look brought deploy 3");
  await first.settle();
  assert.strictEqual(await w.current(), 3, "the late deploy-2 release does not move the pointer back");
  w.server.down = true; assert.strictEqual((await w.open("page3")).text, PAGE(3));
});
test("a newer worker with the same release writes nothing; activate keeps the two newest releases and drops the old single-cache shell", async () => {
  const w = makeWorker(); await w.install(); w.device.writes = 0; await w.install(); assert.strictEqual(w.device.writes, 0);
  w.server.version = 2; await w.install(); w.server.version = 3; await w.install();
  w.stores.set("fiala-shell-v14", new Map()); w.stores.set("other-site", new Map());
  await w.activate();
  assert.deepStrictEqual(w.releases(), [2, 3]); assert.ok(!w.stores.has("fiala-shell-v14")); assert.ok(w.stores.has("other-site")); assert.strictEqual(await w.current(), 3);
});
test("scripts asked for by another page on this origin (a test copy) come from the network, and other pages are left alone", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 3;
  assert.strictEqual((await w.script("copy")).text, "/app/main.js v3");
  assert.strictEqual((await w.request("./_test.html", { mode: "navigate" })).handled, false);
});
test("icons come from the device and are refreshed quietly; the library (v384) comes from the page's release; other sites, jsDelivr included, and the API are left alone", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2;
  const icon = await w.request("./icon-192.png"); assert.strictEqual(icon.text, "/icon-192.png v1"); await icon.settle();
  const a = w.stores.get(ASSETS); assert.strictEqual(await a.get(ORIGIN + "/icon-192.png").clone().text(), "/icon-192.png v2", "refreshed for the next time");
  const lib = await w.request("./vendor/supabase-js-2.117.2.min.js", { clientId: "page" }); assert.strictEqual(lib.text, "/vendor/supabase-js-2.117.2.min.js v1", "the library of the release the page runs on (v384)");
  w.server.down = true; const off = await w.request("./vendor/supabase-js-2.117.2.min.js", { clientId: "page" }); assert.strictEqual(off.ok, true, "and with no signal too: a launch offline always has it"); w.server.down = false;
  assert.strictEqual((await w.request("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.117.2/dist/umd/supabase.min.js")).handled, false, "jsDelivr is no longer asked");
  assert.strictEqual((await w.request("https://other.example/x.js")).handled, false);
  assert.strictEqual((await w.request("https://x.supabase.co/rest/v1/ft_trainings")).handled, false);
  assert.strictEqual((await w.request("./index.html", { method: "POST" })).handled, false);
});


test("a page back on screen after a deploy: its check puts the new release on the device and hears the newest, while it keeps running on its own", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  const page = await w.open(); assert.strictEqual(page.text, PAGE(1)); await page.settle();
  w.server.version = 2; w.server.hits.length = 0;
  assert.deepStrictEqual(await w.check(), [{ type: "release", current: 2 }]);
  assert.deepStrictEqual(w.releases(), [1, 2]); assert.strictEqual(await w.relText(2, "/app/main.js"), "/app/main.js v2");
  assert.strictEqual((await w.script()).text, "/app/main.js v1", "the open page still gets the scripts of its own release");
  assert.strictEqual((await w.open("page2")).text, PAGE(2), "the next open runs on the new one");
});
test("a check with nothing new fetches the page only, and a check with the server away still answers with the device's newest", async () => {
  const w = makeWorker(); await w.install(); await w.activate(); w.server.hits.length = 0;
  assert.deepStrictEqual(await w.check(), [{ type: "release", current: 1 }]);
  assert.strictEqual(w.hits("/index.html"), 1); assert.strictEqual(w.hits("/app/main.js"), 0, "no release download when the server's page is the one on the device");
  w.server.down = true;
  assert.deepStrictEqual(await w.check(), [{ type: "release", current: 1 }]);
  assert.deepStrictEqual(w.releases(), [1]);
});
test("a check during a deploy (the page says one release, a script another) keeps the device as it was and says so", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  let calls = 0; const real = w.server; const orig = Object.getOwnPropertyDescriptor(real, "version");
  Object.defineProperty(real, "version", { get: () => (++calls <= 14 ? 2 : 3), configurable: true });   // call 1: the page says 2; calls 2-14: the thirteen files of release 2 (v384: the library is one); call 15: the page again, and 3 has landed
  assert.deepStrictEqual(await w.check(), [{ type: "release", current: 1 }]);
  assert.deepStrictEqual(w.releases(), [1], "nothing half-way lands");
  Object.defineProperty(real, "version", orig || { value: 3, writable: true, configurable: true });
});

test("a release a page still runs on is never pruned from under it, however many newer ones land; it goes once that page is closed", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  assert.strictEqual((await w.open("pageA")).text, PAGE(1)); w.live.add("pageA");       // page A is open on release 1
  const bring = async (v, id) => { w.server.version = v; const p = await w.open(id); await p.settle(); return p.text; };   // v379: a deploy's open runs on what the device has, and brings the deploy for the next
  assert.strictEqual(await bring(2, "pageB"), PAGE(1));
  assert.strictEqual(await bring(3, "pageC"), PAGE(2));
  assert.deepStrictEqual(w.releases(), [1, 2, 3], "release 1 stays for page A");
  const before = w.hits("/app/main.js"); assert.strictEqual((await w.script("pageA")).text, "/app/main.js v1", "page A still gets its own scripts"); assert.strictEqual(w.hits("/app/main.js"), before, "from the device, not the server");
  w.server.down = true; assert.strictEqual((await w.request("./app/util.js", { clientId: "pageA" })).text, "/app/util.js v1", "and offline too");
  w.live.delete("pageA"); w.server.down = false; assert.strictEqual(await bring(4, "pageD"), PAGE(3));
  assert.deepStrictEqual(w.releases(), [3, 4], "page A closed: its release goes with the next prune");
});
test("the newest pointer cannot be written: the release goes onto the device anyway, and the next open, online or offline, runs on the newest whole release", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.device.failPut = "/current";
  const first = await w.open(); assert.strictEqual(first.text, PAGE(1), "v379: at once, from the device"); await first.settle();
  assert.ok(w.rel(2), "the release is whole on the device"); assert.strictEqual(await w.current(), 1, "only the pointer is stale");
  assert.strictEqual((await w.open("page2")).text, PAGE(2), "the newest whole release, not the stale pointer's"); assert.strictEqual((await w.script("page2")).text, "/app/main.js v2");
  w.server.down = true; assert.strictEqual((await w.open("page3")).text, PAGE(2), "offline too");
  assert.strictEqual((await w.script("page3")).text, "/app/main.js v2");
});
test("a page pin cannot be written: the open is still served, from the newest whole release on the device, with its scripts", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.device.failPut = "/client/page";
  assert.strictEqual((await w.open()).text, PAGE(2), "the release went onto the device whole, so the page comes from there even unpinned"); assert.strictEqual((await w.script()).text, "/app/main.js v2", "and its scripts follow the device's newest");
  w.server.down = true; assert.strictEqual((await w.open()).text, PAGE(2)); assert.strictEqual((await w.script()).text, "/app/main.js v2");
});
test("the pointer cache cannot even be opened: an offline open and its scripts still come from the newest whole release", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; const a = await w.open(); assert.strictEqual(a.text, PAGE(1)); await a.settle(); assert.ok(w.rel(2));
  w.device.failOpen = META; w.server.down = true;
  assert.strictEqual((await w.open("page2")).text, PAGE(2)); assert.strictEqual((await w.script("page2")).text, "/app/main.js v2");
});
test("an install that leaves no whole release on the device does not take over; one that finds a release already there does", async () => {
  const w = makeWorker(); w.server.down = true;
  let failed = false; try { await w.install(); } catch { failed = true; }
  assert.ok(failed, "nothing to serve offline: the worker before it keeps serving"); assert.deepStrictEqual(w.releases(), []);
  w.server.down = false; await w.install(); assert.deepStrictEqual(w.releases(), [1]);
  w.server.down = true; await w.install();                              // a newer worker arriving offline: release 1 is there, so it may take over
});
test("the pointer and the pin both refused (one full phone): the page and its scripts still come from one release, online and offline", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; w.device.failPut = ["/current", "/client/page", "/client/page2"];
  assert.strictEqual((await w.open()).text, PAGE(2)); assert.strictEqual((await w.script()).text, "/app/main.js v2", "release 2's scripts with release 2's page, not the stale pointer's");
  assert.strictEqual((await w.util()).text, "/app/util.js v2");
  w.server.down = true; assert.strictEqual((await w.open("page2")).text, PAGE(2)); assert.strictEqual((await w.script("page2")).text, "/app/main.js v2");
  assert.strictEqual(await w.current(), 1, "the pointer never moved"); assert.deepStrictEqual(w.releases(), [1, 2], "and the releases were pruned all the same");
});
test("a release the device refused leaves no empty cache behind, and a new worker arriving offline keeps the one whole release through its own pruning", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  w.server.version = 2; w.device.failPut = "/app/state.js";
  const a = await w.open("pageA"); assert.strictEqual(a.text, PAGE(1), "v379: at once, from the device"); await a.settle(); w.live.add("pageA"); assert.strictEqual((await w.script("pageA")).text, "/app/main.js v1");
  w.server.version = 3; assert.strictEqual((await w.open("pageB")).text, PAGE(3), "the device could not take release 2: this open waits for the server"); w.live.add("pageB"); assert.strictEqual((await w.script("pageB")).text, "/app/main.js v3");
  assert.deepStrictEqual(w.releases(), [1], "no empty release caches from the pages' script requests");
  w.device.failPut = null; w.server.down = true; await w.install(); await w.activate();   // a newer worker, offline
  assert.deepStrictEqual(w.releases(), [1], "the only whole release survives the new worker's pruning"); assert.strictEqual((await w.open("pageC")).text, PAGE(1), "and serves the next offline open");
});
test("a page kept alive hears the newest whole release even when the pointer is stuck", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  const page = await w.open(); assert.strictEqual(page.text, PAGE(1)); await page.settle();
  w.server.version = 2; w.device.failPut = "/current";
  assert.deepStrictEqual(await w.check(), [{ type: "release", current: 2 }], "release 2 is whole on the device: the page is told, pointer or no pointer");
  assert.deepStrictEqual(await w.check(), [{ type: "release", current: 2 }]);
});

// v378 (the owner's ask, 13 Dec 2026: "as efficient as possible ... without breaking any functionality"): every open checked all thirteen files and then
// the page again before the app could start. An open now asks for the page alone, as a page back on screen does, and downloads the release only when it is newer.
test("v378: an open with nothing new asks the server for the page alone, and serves the device's own release with its scripts", async () => {
  const w = makeWorker(); await w.install(); await w.activate(); w.server.hits.length = 0; w.device.writes = 0;
  const page = await w.open(); assert.strictEqual(page.text, PAGE(1)); await page.settle();
  assert.deepStrictEqual(w.server.hits, ["/index.html"], "one question, where there were fourteen");
  assert.strictEqual(w.device.writes, 0, "nothing written");
  assert.strictEqual((await w.script()).text, "/app/main.js v1"); assert.strictEqual((await w.util()).text, "/app/util.js v1");
  assert.deepStrictEqual(w.server.hits, ["/index.html"], "the scripts from the device");
});
test("v378: an open with nothing new does not wait on a file it does not need: it serves as soon as the page has answered", async () => {
  const w = makeWorker(); await w.install(); w.server.hits.length = 0; w.server.slow = { "/app/main.js": 400 };   // before v378 the open waited on it, here until the open's wait (60 ms in this test) ran out
  const t0 = Date.now(); const page = await w.open(); const took = Date.now() - t0;
  assert.strictEqual(page.text, PAGE(1)); assert.ok(took < 40, "served after the page's own answer (" + took + " ms)"); await page.settle();
  assert.strictEqual(w.hits("/app/main.js"), 0, "never asked for");
});
test("v378: the server still on the release before (an edge after a deploy): the device's newer release serves, and nothing is downloaded", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; const a = await w.open(); await a.settle(); assert.strictEqual(await w.current(), 2);
  w.server.version = 1; w.server.hits.length = 0;
  const page = await w.open("page2"); assert.strictEqual(page.text, PAGE(2)); await page.settle();
  assert.deepStrictEqual(w.server.hits, ["/index.html"]); assert.strictEqual(await w.current(), 2, "the pointer never moves back");
  assert.strictEqual((await w.script("page2")).text, "/app/main.js v2");
});
test("v378: a release on the device that lost a file is downloaded again by the next open, as every open did before; meanwhile the newest whole release serves", async () => {
  const w = makeWorker(); await w.install(); w.server.version = 2; const a = await w.open(); await a.settle(); assert.ok(w.rel(2));
  w.rel(2).delete(ORIGIN + "/app/state.js"); w.server.hits.length = 0;
  const page = await w.open("page2"); assert.strictEqual(page.text, PAGE(1), "v379: the newest WHOLE release, at once: never one with a file missing"); await page.settle();
  assert.strictEqual((await w.script("page2")).text, "/app/main.js v1", "its scripts with it");
  assert.strictEqual(w.hits("/app/state.js"), 1, "the whole release fetched again"); assert.ok(w.rel(2).has(ORIGIN + "/app/state.js"), "and whole on the device again");
  assert.strictEqual((await w.open("page3")).text, PAGE(2)); assert.strictEqual((await w.script("page3")).text, "/app/main.js v2");
});
test("v378: an open with nothing new still tidies the device: a release that only a closed page ran on goes", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  assert.strictEqual((await w.open("pageA")).text, PAGE(1)); w.live.add("pageA");
  for (const [v, id] of [[2, "pageB"], [3, "pageC"]]) { w.server.version = v; const p = await w.open(id); await p.settle(); }   // v379: each brings its deploy for the next open
  assert.deepStrictEqual(w.releases(), [1, 2, 3], "release 1 stays while page A runs on it");
  w.live.delete("pageA");
  const page = await w.open("pageD"); assert.strictEqual(page.text, PAGE(3)); await page.settle();
  assert.deepStrictEqual(w.releases(), [2, 3], "page A closed: its release goes at the next open, new release or not");
});
test("v378: an open with nothing new and the server away, or answering with an error page, still serves the device's release", async () => {
  const w = makeWorker(); await w.install();
  w.server.missing.add("/index.html"); assert.strictEqual((await w.open()).text, PAGE(1), "a 404 for the page");
  w.server.missing.clear(); w.server.down = true; assert.strictEqual((await w.open("page2")).text, PAGE(1), "no network");
});

// v379 (the owner's report, 13 Dec 2026: "the app seems to be randomly freezing ... opening the app"; his iPhone showed his last screen, frozen, while
// every open waited for the server: 3.5 s on a weak signal). An open with a whole release on the device is served from it at once.
test("v379: an open with a whole release on the device never waits for the server: a slow one, or none", async () => {
  const w = makeWorker(); await w.install(); w.server.delay = 400;
  const t0 = Date.now(); const page = await w.open(); const took = Date.now() - t0;
  assert.strictEqual(page.text, PAGE(1)); assert.ok(took < 40, "served in " + took + " ms, while the server takes 400");
  w.server.delay = 0; w.server.down = true; const t1 = Date.now(); assert.strictEqual((await w.open("page2")).text, PAGE(1)); assert.ok(Date.now() - t1 < 40, "and with no network");
  w.server.down = false; await page.settle();
});
test("v379: an open on a device with no whole release still waits for the server, and runs on the release it brings", async () => {
  const w = makeWorker(); w.server.down = true; try { await w.install(); } catch (_) {}
  assert.deepStrictEqual(w.releases(), [], "nothing on the device");
  w.server.down = false; assert.strictEqual((await w.open()).text, PAGE(1)); assert.ok(w.rel(1), "taken onto the device as it opened");
  assert.strictEqual((await w.script()).text, "/app/main.js v1");
});

test("v316: the privacy policies open with no signal: the server's page when it answers (kept for later), the copy kept when it doesn't", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  for (const f of ["/privacy.html", "/health-privacy.html"]) assert.ok(w.stores.get(ASSETS).has(ORIGIN + f), f + " kept at install");
  w.server.version = 2;
  const fresh = await w.request("./privacy.html?nc=1", { mode: "navigate" }); await fresh.settle();
  assert.deepStrictEqual([fresh.handled, fresh.text], [true, "/privacy.html v2"], "online: the server's page");
  assert.strictEqual(await w.stores.get(ASSETS).get(ORIGIN + "/privacy.html").clone().text(), "/privacy.html v2", "kept under its own address, whatever the query");
  w.server.down = true;
  const off = await w.request("./privacy.html", { mode: "navigate" });
  assert.deepStrictEqual([off.ok, off.text], [true, "/privacy.html v2"], "offline: the copy kept");
  const other = await w.request("./elsewhere.html", { mode: "navigate" });
  assert.strictEqual(other.handled, false, "any other page on this origin is still the network's");
});

// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"): the page no longer reloads into a newer release as it
// comes back on screen (the screen stood still meanwhile), only as it leaves it. So that an update still takes two opens, the worker tells
// the pages open as soon as an open's own download has put a newer release on the device.
test("v386: an open that brought a newer release tells the pages open which release the device now holds; an open with nothing newer says nothing", async () => {
  const w = makeWorker(); await w.install(); await w.activate(); w.live.add("page");
  const quiet = await w.open(); await quiet.settle();
  assert.deepStrictEqual(w.told, [], "nothing newer on the server: no word");
  w.server.version = 2;
  const first = await w.open(); assert.strictEqual(first.text, PAGE(1), "this open still runs on the device's release, at once");
  assert.deepStrictEqual(w.told, [], "nothing said before the download is on the device");
  await first.settle();
  assert.deepStrictEqual(w.told, [{ to: "page", m: { type: "release", current: 2 } }], "told once release 2 is whole on the device");
  assert.strictEqual((await w.open()).text, PAGE(2), "and the next open (the page's own reload as it left the screen) runs on it");
});
test("v386: a release the device could not store is not announced as on the device", async () => {
  const w = makeWorker(); await w.install(); await w.activate(); w.live.add("page");
  w.server.version = 2; w.device.failPut = "/app/sync.js";
  const first = await w.open(); await first.settle();
  assert.deepStrictEqual(w.told.map((x) => x.m.current), [1], "the newest the device holds is still release 1: a page on it reloads nothing");
});
test("v386: a release that came too late for a waiting open is announced too", async () => {
  const w = makeWorker(); await w.install(); await w.activate(); w.live.add("page");
  w.device.failPut = "/client/page";                                 // the pin cannot be written: this open waits for the server (the way before v379)
  w.server.version = 2; w.server.delay = 150;                        // which answers after the open's patience (60 ms here)
  const first = await w.open(); assert.strictEqual(first.text, PAGE(1), "the device's release stands in");
  w.device.failPut = null; await first.settle();
  assert.deepStrictEqual(w.told.map((x) => x.m.current), [2], "release 2 landed after the open: the page is told");
});

// v386 (his reports of 13 and 18 Dec 2026: the app freezing as it opens, mostly on the iPhone): every open left one more "/client/<page id>" entry in
// the pointer cache, and none was ever removed; WebKit reads every entry of the site's caches at a launch's first cache call, which is the
// worker's first step of an open (measured: 0.07 to 0.3 ms an entry; 4,000 entries 0.27 s on a quiet Mac, over a second on a busy one).
const pins = (w) => [...(w.stores.get(META) || new Map()).keys()].filter((k) => k.includes("/client/")).map((k) => k.slice(k.lastIndexOf("/") + 1)).sort();
test("v386: the pointer cache no longer grows with every open: after 200 opens, each a new page with the one before it gone, it holds the last pages' entries only (v385: all 200)", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  const now0 = Date.now; let clock = now0();
  try {
    Date.now = () => clock;
    for (let i = 0; i < 200; i++) { const id = "p" + i; w.live.clear(); w.live.add(id); const o = await w.open(id); assert.strictEqual(o.text, PAGE(1)); await o.settle(); clock += 5 * 60000; }   // five minutes between opens
  } finally { Date.now = now0; }
  assert.deepStrictEqual(pins(w), ["p199"], "only the page open now");
  assert.strictEqual(await w.current(), 1); assert.strictEqual((await w.open("p199")).text, PAGE(1), "and the app opens as before");
});
test("v386: a page still open keeps its entry, and so its own release's scripts, through later opens and a newer release", async () => {
  const w = makeWorker(); await w.install(); await w.activate(); w.live.add("pageA");
  const a = await w.open("pageA"); await a.settle();
  w.server.version = 2; w.live.add("pageB"); const b = await w.open("pageB"); await b.settle();
  const now0 = Date.now; try { const t = now0() + 3600000; Date.now = () => t; w.live.add("page"); const c = await w.open("page"); assert.strictEqual(c.text, PAGE(2)); await c.settle(); } finally { Date.now = now0; }   // an hour on: another page opens, on release 2
  assert.deepStrictEqual(pins(w), ["page", "pageA", "pageB"], "all three are open: all three stay");
  assert.strictEqual((await w.script("pageA")).text, "/app/main.js v1", "page A still runs on its own release");
  assert.strictEqual((await w.script("page")).text, "/app/main.js v2");
});
test("v386: the page being opened is not yet among the pages the browser lists: its entry stays through its own open's tidying, and for a minute through another's", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  const a = await w.open("pageA"); await a.settle();                                  // never listed as live during its open
  assert.deepStrictEqual(pins(w), ["pageA"], "its own open keeps it");
  const b = await w.open("pageB"); await b.settle();                                  // a second page opens seconds later, the first still loading
  assert.deepStrictEqual(pins(w), ["pageA", "pageB"], "pinned under a minute ago: kept");
  const now0 = Date.now; try { const t = now0() + 120000; Date.now = () => t; const c = await w.open("page"); await c.settle(); } finally { Date.now = now0; }
  assert.deepStrictEqual(pins(w), ["page"], "two minutes on, neither listed as open: gone");
});
test("v386: thousands of entries left by the releases before are cleared by one open, which is served before the tidying (never waiting for it)", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  const meta = w.stores.get(META); for (let i = 0; i < 3000; i++) meta.set(ORIGIN + "/client/old-" + i, new Response("1"));
  w.device.holdWaits = true;                                         // the worker's long waits stay put until this test lets them go: the same on a busy Mac
  w.live.add("page"); const o = await w.open("page"); assert.strictEqual(o.text, PAGE(1), "the page is handed over first");
  assert.strictEqual(pins(w).length, 3001, "every old entry is still there as the page is handed over (the tidying has not begun)");
  w.letGo(); await o.settle(); assert.deepStrictEqual(pins(w), ["page"]);
});
// v386 (the last read before the release, 19 Dec 2026): the tidying as first built began the moment the open was answered, and listing the pointer
// cache's entries holds up every other cache read meanwhile. Measured in Safari on the iOS 27.2 simulator with 4,000 old entries: the page's 14
// script reads took 1,200 ms beside it instead of 9 to 16, once, on the first open after the update. It now begins TIDY_AFTER (5 s) after the
// open was answered, when the page has long read its scripts.
test("v386: an open's tidying begins only 5 seconds after the open was answered: the pointer cache is not listed, and nothing is removed, while the page reads its scripts", async () => {
  const w = makeWorker(); await w.install(); await w.activate();
  const meta = w.stores.get(META); for (let i = 0; i < 3000; i++) meta.set(ORIGIN + "/client/old-" + i, new Response("1"));
  w.device.holdWaits = true; w.device.metaLists = 0;
  w.live.add("page"); const o = await w.open("page"); assert.strictEqual(o.text, PAGE(1));
  for (const p of FILES.slice(1, 14)) assert.ok((await w.request("." + p, { clientId: "page" })).ok, "the page's own " + p);   // its thirteen scripts, from its release
  await sleep(30);
  assert.strictEqual(w.device.metaLists, 0, "the pointer cache's entries were not listed meanwhile");
  assert.strictEqual(pins(w).length, 3001, "and none was removed");
  assert.deepStrictEqual(w.asked, [5000], "the tidying waits five seconds");
  w.letGo(); await o.settle();
  assert.deepStrictEqual(pins(w), ["page"], "then the old entries go");
  assert.strictEqual(w.device.metaLists, 1, "listed once");
});
