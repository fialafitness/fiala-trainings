// Fiala Trainings — offline shell.
// Every deploy is a release, numbered by the page's own main.js?v=N. A release lives whole in its own cache, written
// complete or not at all: a failed write removes only that release and never touches one already on the device.
// A page runs together with the scripts of ITS release for as long as it is open, even if a newer release landed
// meanwhile (another page, a later open). The newest complete release on the device is what an open gets when the
// server is slow or away, and "newest" only ever moves forward: a slow download of an older deploy never replaces
// a newer one. A deploy landing in the middle of a download is caught (the page is checked again at the end) and
// the open falls back to the device. Since v379 an open with a whole release on the device is served from it at once
// (the owner's report of 13 Dec 2026: the app froze as it opened, mostly on the iPhone: every open waited for the
// server, 3.5 s on a weak signal, showing his last screen frozen); the server is asked meanwhile, the page alone first
// (v378), and a newer release it brings serves the next open. Only an open with no whole release on the device, or
// one whose device could not store the newest release, still waits for the server. Fonts and icons are kept apart and
// refreshed quietly. API calls are never cached. Since v384 the Supabase library is the app's own file, part of each release
// (a first open that could not reach jsDelivr had no sign-in; an open with no signal now always has it).
const META = "fiala-meta", ASSETS = "fiala-assets", REL = "fiala-rel-";
const PAGE = "./index.html";
const BUNDLE = [PAGE, "./app/main.js", "./app/catalog.js", "./app/util.js", "./app/model.js", "./app/notes.js", "./app/pdf.js", "./app/report.js", "./app/state.js", "./app/sync.js", "./app/photos.js", "./app/win.js", "./app/videos.js", "./vendor/supabase-js-2.117.2.min.js"];   // v384: the library, the <script src> in index.html (its integrity hash there checks it)
const EXTRAS = ["./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png", "./favicon.ico", "./fonts/Inter-Regular.ttf", "./fonts/Inter-Bold.ttf", "./privacy.html", "./health-privacy.html"];
const POLICIES = new Set(["./privacy.html", "./health-privacy.html"].map((rel) => new URL(rel, self.location.href).href));   // v316: the two privacy policies open with no signal too (the policy says "at any time"; the home-screen app has no Back to leave an error page)
const FONTS = "https://fonts.googleapis.com/css2?family=Inter:ital,wght@0,400;0,500;0,600;0,700;1,400&display=swap";   // keep identical to the stylesheet link in index.html
const WAIT = 3500;                                                // how long an open waits for the whole release before the device copy stands in
const KEEP = 2;                                                   // releases kept on the device: the newest, the one before it, and any a page still open runs on

const relName = (n) => REL + n;
const releaseOf = async (pageRes) => { const m = /main\.js\?v=(\d+)/.exec(await pageRes.clone().text()); return m ? Number(m[1]) : 0; };
async function metaGet(k) { const c = await caches.open(META); const r = await c.match(k); return r ? Number(await r.text()) || 0 : 0; }
async function metaSet(k, n) { const c = await caches.open(META); await c.put(k, new Response(String(n))); }
const current = () => metaGet("/current").catch(() => 0);          // a pointer that cannot be read is no pointer: the newest whole release on the device stands in
async function liveIds() { try { return (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).map((c) => c.id); } catch { return []; } }
async function pinned() {                                           // the releases pages still open run on: never pruned from under them
  const out = new Set(); for (const id of await liveIds()) { const n = await metaGet("/client/" + id).catch(() => 0); if (n) out.add(n); } return out;
}
const relNumbers = async () => (await caches.keys()).filter((k) => k.startsWith(REL)).map((k) => Number(k.slice(REL.length)) || 0).sort((a, b) => b - a);
async function newestComplete() {                                   // the newest release that is whole on the device, pointer or no pointer
  for (const n of await relNumbers()) if (await hasRelease(n)) return n;
  return 0;
}
async function relMatch(n, url) { if (!n || !(await caches.has(relName(n)))) return null; return (await caches.open(relName(n))).match(url) || null; }   // a read never creates a release cache: an empty one would look like a release
const deviceNewest = async () => Math.max(await current(), await newestComplete());   // the newest the device holds: the pointer, or a whole release the pointer could not be moved to
async function hasRelease(n) {                                      // complete on the device: every file of the bundle
  if (!n || !(await caches.has(relName(n)))) return false;
  const c = await caches.open(relName(n));
  for (const url of BUNDLE) if (!(await c.match(url))) return false;
  return true;
}
async function storeRelease(n, bundle) {                            // whole or nothing: a write the device refuses removes this release only
  const name = relName(n), c = await caches.open(name);
  try { await Promise.all([...bundle].map(([url, res]) => c.put(url, res.clone()))); return true; }
  catch { await caches.delete(name); return false; }
}
async function prune() {                                            // the newest KEEP whole releases stay, and any a page still open is pinned to; half ones below the newest whole are leftovers; the old single-cache shell goes
  const ns = await relNumbers(), whole = [];
  for (const n of ns) if (await hasRelease(n)) whole.push(n);
  const keep = await pinned(); for (const n of whole.slice(0, KEEP)) keep.add(n);
  for (const n of ns) { if (keep.has(n)) continue; if (whole.includes(n) || n < (whole[0] || 0)) await caches.delete(relName(n)); }   // a half one above the newest whole may be a download in progress: left alone
  if (ns.length) for (const k of await caches.keys()) if (k.startsWith("fiala-shell-")) await caches.delete(k);   // the old single-cache shell goes only once a release of the new kind is on the device
}
async function takeIn(got) {                                        // a complete release onto the device (unless it is there already); the newest pointer moves forward only
  if (!got || !got.n) return false;
  if (!(await hasRelease(got.n)) && !(await storeRelease(got.n, got.bundle))) return false;
  let moved = true; try { if (got.n > (await current())) await metaSet("/current", got.n); } catch { moved = false; }   // a full phone: the pointer could not move, so this open does not count on it
  await prune();                                                      // pruned either way: a phone short of room is the one that must not pile releases up
  return moved;
}
async function fetchBundle() {                                      // every file, checked with the server and downloaded in full: all or nothing, and all from ONE deploy
  const res = await Promise.all(BUNDLE.map((url) => fetch(new Request(url, { cache: "no-cache" }))));   // the host lets browsers keep files for 10 minutes: always ask it
  if (!res.every((r) => r && r.ok)) throw new Error("bundle incomplete");
  await Promise.all(res.map((r) => r.clone().arrayBuffer()));      // the whole download: "in time" means ready to use, and a drop half-way fails the bundle, never the open
  const bundle = new Map(BUNDLE.map((url, i) => [url, res[i]]));
  const n = await releaseOf(bundle.get(PAGE)); if (!n) throw new Error("no release number");
  const again = await fetch(new Request(PAGE, { cache: "no-cache" }));   // a deploy may have landed between the first file and the last: the page must still be the same release
  if (!again.ok || (await releaseOf(again)) !== n) throw new Error("deploy in progress");
  return { n, bundle };
}
async function pin(event, n) { try { if (event.resultingClientId) await metaSet("/client/" + event.resultingClientId, n); return true; } catch { return false; } }   // this page runs on release n for as long as it is open; false: the pin could not be written
async function check() {                                           // a page asks on resume: the server's page first (cheap, usually unchanged), the whole release only when it is newer than the device's
  const page = await fetch(new Request(PAGE, { cache: "no-cache" }));
  if (page.ok && (await releaseOf(page)) > (await deviceNewest())) await takeIn(await fetchBundle());
}
async function newer() {                                           // an open asks the same way (v378, the owner's ask, 13 Dec 2026: "as efficient as possible ... without breaking any functionality"): before, every open checked all thirteen files and then the page again before the app could start (about a quarter of a second on the owner's Mac, measured; up to WAIT on a weak signal; the whole 767 KB once the browser's own cache had let the files go)
  const page = await fetch(new Request(PAGE, { cache: "no-cache" }));
  if (!page.ok) throw new Error("no page");
  if ((await releaseOf(page)) <= (await newestComplete())) return null;   // nothing newer (an edge still serving the release before included): the device's own release serves at once. Measured against the newest WHOLE release, not the pointer: a release the device no longer holds whole is still downloaded again, as every open did
  return fetchBundle();
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    try { await takeIn(await fetchBundle()); } catch {}               // the app itself, whole, or nothing changes on the device
    if (!(await newestComplete())) throw new Error("no whole release on the device");   // nothing to serve offline: this worker does not take over; the one before it (or the network) keeps serving until a download succeeds
    const a = await caches.open(ASSETS);
    await Promise.allSettled([...EXTRAS, FONTS].map(async (url) => { if (!(await a.match(url))) await a.add(new Request(url, { cache: "reload" })); }));   // nice to have offline; what is there already is refreshed quietly at use
    await self.skipWaiting();
  })());
});

self.addEventListener("message", (event) => {                   // a page kept alive for days (iOS keeps the app open) asks whether a newer release is in: the answer is the newest on the device
  if (!event.data || event.data.type !== "check" || !event.source) return;
  event.waitUntil((async () => { try { await check(); } catch {} event.source.postMessage({ type: "release", current: await deviceNewest() }); })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => { await prune(); await self.clients.claim(); })());
});

const BUNDLE_URLS = new Set(BUNDLE.map((rel) => new URL(rel, self.location.href).href));
const isApi = (url) => /\.supabase\.co$/.test(url.hostname);
const isShellPage = (url) => url.origin === self.location.origin && (url.pathname.endsWith("/") || url.pathname.endsWith("/index.html"));
const isBundleFile = (url) => BUNDLE_URLS.has(url.origin + url.pathname);   // whatever ?v= the page asked for: one copy per file per release
const isAsset = (url) => url.origin === self.location.origin || url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com";

async function later() {                                           // v379: the server, asked once the open has been served: a newer release goes onto the device for the next open; one the device refuses to store is noted, so the next open waits for the server again and runs on its release with the server's scripts, as before v379
  const g = await newer();
  if (!g) return prune();
  await takeIn(g);
  if (!(await hasRelease(g.n))) await metaSet("/refused", g.n);
}
async function openShell(event) {
  let n0 = 0; try { n0 = await newestComplete(); } catch (_) { n0 = 0; }
  const refused = await metaGet("/refused").catch(() => 0);
  if (n0 && !(refused > n0)) {                                       // v379 (the owner's report, 13 Dec 2026: "the app seems to be randomly freezing ... opening the app"): a whole release on the device opens at once, never waiting for the server (3.5 s on a weak signal, his last screen frozen meanwhile; measured in headless Chrome at a phone's speed, a weak signal's open went from 3.67 s to 0.16 s)
    let page = null; try { page = await relMatch(n0, PAGE); } catch (_) { page = null; }
    if (page && (await pin(event, n0))) { event.waitUntil(later().catch(() => {})); return page; }   // pinned to its release; a pin the device refuses goes the way below (the device's scripts must follow the page's release)
  }
  const got = newer();                                               // null: nothing newer on the server, so the device's release below serves without waiting on WAIT
  const fresh = await Promise.race([got.catch(() => null), new Promise((r) => setTimeout(() => r(null), WAIT))]);
  if (fresh && fresh.n >= (await deviceNewest())) {                  // the server's release, at least as new as the device's: the page and everything it loads, one deploy
    await takeIn(fresh);                                             // onto the device if it can be (a refused write still leaves this open consistent: its scripts come from the server too)
    if (await pin(event, fresh.n)) return fresh.bundle.get(PAGE);    // pinned to its release; a pin the device refuses would hand this page the older scripts, so the device's release serves instead, whole
  }
  event.waitUntil(got.then((g) => (g ? takeIn(g) : prune())).catch(() => {}));   // too late for this open (or older than what the device holds): kept for the next, never moving the newest pointer back; nothing newer: the pruning every open did (v378: takeIn did it), so a release only a closed page still ran on goes as before
  const n = await newestComplete();                                   // the newest whole release on the device, whatever the pointer says: a pointer the device could not write or read never costs an open
  if (n) { try { const page = await relMatch(n, PAGE); if (page) { await pin(event, n); return page; } } catch {} }
  return Response.error();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (isApi(url)) return;                                   // live data only, never from cache

  if (req.mode === "navigate" && POLICIES.has(url.origin + url.pathname)) {   // a policy page: the server's, kept for the next time with no signal; with none, the copy kept
    event.respondWith((async () => {
      const cache = await caches.open(ASSETS), at = url.origin + url.pathname;
      try { const res = await fetch(req); if (res && res.ok) { event.waitUntil(cache.put(at, res.clone()).catch(() => {})); return res; } const kept = await cache.match(at); return kept || res; }
      catch { return (await cache.match(at)) || Response.error(); }
    })());
    return;
  }
  if (req.mode === "navigate" && !isShellPage(url)) return;  // other pages on this origin: plain network
  if (isShellPage(url)) { event.respondWith(openShell(event)); return; }
  if (isBundleFile(url)) {                                  // the scripts and the templates: from the release the asking page runs on
    event.respondWith((async () => {
      const client = event.clientId ? await self.clients.get(event.clientId).catch(() => null) : null;
      if (client && !isShellPage(new URL(client.url))) return fetch(new Request(req, { cache: "no-cache" }));   // asked for by another page on this origin (a test copy): the network, checked with the server
      let hit = null;
      try { const n = (event.clientId ? await metaGet("/client/" + event.clientId).catch(() => 0) : 0) || (await newestComplete()); hit = await relMatch(n, url.origin + url.pathname); } catch { hit = null; }   // its own release, or (unpinned) the same newest whole release an open would get: never the page of one release with the scripts of another
      return hit || fetch(new Request(req, { cache: "no-cache" }));   // not on the device (a release pruned, a write refused): the server, which serves the newest deploy
    })());
    return;
  }

  if (isAsset(url)) {                                       // fonts, icons, the manifest: cached copy now, refreshed in the background
    event.respondWith((async () => {
      const cache = await caches.open(ASSETS);
      const cached = await cache.match(req);
      const refresh = fetch(req).then((res) => { if (res && (res.ok || res.type === "opaque")) return cache.put(req, res.clone()).then(() => res); return res; }).catch(() => null);
      event.waitUntil(refresh);
      return cached || (await refresh) || Response.error();
    })());
  }
});
