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
const pinnedAt = new Map();                                        // v386: the pages this worker pinned in the last minute (id -> when): never unpinned by an open's tidying (a page still loading is not yet among the pages the browser lists)
async function pin(event, n) { try { if (event.resultingClientId) { await metaSet("/client/" + event.resultingClientId, n); pinnedAt.set(event.resultingClientId, Date.now()); } return true; } catch { return false; } }   // this page runs on release n for as long as it is open; false: the pin could not be written
// v386 (the owner's report of 18 Dec 2026: "everyonce in a while the app randomly freezes"; his of 13 Dec: "opening the app", his last screen frozen): every
// open and every reload wrote one "/client/<page id>" entry into the pointer cache, and nothing ever took one out: one more for each time the
// app had been opened on that device, since 22 Oct 2026. WebKit reads every entry of the site's caches at the first cache call a launch makes,
// which is this worker's first step of an open, before it can hand the page over: measured in Safari on the iOS 27.2 simulator and in the
// Mac's WebKit, about 0.07 to 0.3 ms an entry (4,000 entries: 0.27 s on a quiet Mac, 1.3 to 2.1 s on a busy one; a phone's storage is
// slower), so each cold open showed the last screen, dead, a little longer than the one before. Once an open has been served, the entries
// of pages no longer open go: the page just pinned stays (keep, and pinnedAt for a minute), and so does every page the browser lists.
// It begins TIDY_AFTER after the open was answered, never beside it (the last read before the release, 19 Dec 2026): listing the entries holds
// up every other cache read meanwhile, the page's own scripts first of all. Measured in Safari on the iOS 27.2 simulator with 4,000 old
// entries: beside the tidying the page's 14 script reads took 1,200 ms instead of 9 to 16 (the listing 1,178 ms, the 4,002 removals 572 ms
// in 81 lots, 13 ms the longest), once, on the first open after the update; the open after it made its first cache call in 80 ms (1,064 to
// 1,421 with the entries there).
const TIDY_AFTER = 5000;
async function unpin(keep) {
  try {
    const live = new Set(await liveIds()), now = Date.now(); if (keep) live.add(keep);
    for (const [id, at] of [...pinnedAt]) { if (now - at < 60000 && now >= at) live.add(id); else pinnedAt.delete(id); }
    const c = await caches.open(META), gone = [];
    for (const req of await c.keys()) { let path = ""; try { path = new URL(typeof req === "string" ? req : req.url).pathname; } catch (_) { continue; } const m = /\/client\/([^/?#]+)$/.exec(path); if (m && !live.has(m[1])) gone.push(req); }
    for (let i = 0; i < gone.length; i += 50) await Promise.all(gone.slice(i, i + 50).map((req) => c.delete(req).catch(() => false)));   // fifty at a time: a device with thousands is tidied over a few opens' spare moments at worst, never holding an open up
  } catch (_) {}
}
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

async function tell() {                                            // v386: the pages open now are told the newest release the device holds (the answer a page's own "check" gets): a page running an older one reloads into it as it next leaves the screen (main.js watchReleases), never under a finger
  try { const n = await deviceNewest(); for (const c of await self.clients.matchAll({ type: "window" })) { try { c.postMessage({ type: "release", current: n }); } catch (_) {} } } catch (_) {}
}
async function later(keep) {                                       // v379: the server, asked once the open has been served: a newer release goes onto the device for the next open; one the device refuses to store is noted, so the next open waits for the server again and runs on its release with the server's scripts, as before v379
  const tidy = new Promise((r) => setTimeout(r, TIDY_AFTER)).then(() => unpin(keep));   // v386: the entries of pages long closed go once the page has long read its scripts (this open's own page, keep, stays)
  try {
    const g = await newer();
    if (!g) return await prune();
    await takeIn(g);
    if (!(await hasRelease(g.n))) await metaSet("/refused", g.n);
    await tell();                                                   // v386: the page this open served runs the release before; told now, it is new the next time he opens the app without a reload on his return (before, the page learned of it only by asking as it came back, and reloaded there: the screen stood still meanwhile)
  } finally { await tidy; }
}
async function openShell(event) {
  let n0 = 0; try { n0 = await newestComplete(); } catch (_) { n0 = 0; }
  const refused = await metaGet("/refused").catch(() => 0);
  if (n0 && !(refused > n0)) {                                       // v379 (the owner's report, 13 Dec 2026: "the app seems to be randomly freezing ... opening the app"): a whole release on the device opens at once, never waiting for the server (3.5 s on a weak signal, his last screen frozen meanwhile; measured in headless Chrome at a phone's speed, a weak signal's open went from 3.67 s to 0.16 s)
    let page = null; try { page = await relMatch(n0, PAGE); } catch (_) { page = null; }
    if (page && (await pin(event, n0))) { event.waitUntil(later(event.resultingClientId).catch(() => {})); return page; }   // pinned to its release; a pin the device refuses goes the way below (the device's scripts must follow the page's release)
  }
  const got = newer();                                               // null: nothing newer on the server, so the device's release below serves without waiting on WAIT
  const fresh = await Promise.race([got.catch(() => null), new Promise((r) => setTimeout(() => r(null), WAIT))]);
  if (fresh && fresh.n >= (await deviceNewest())) {                  // the server's release, at least as new as the device's: the page and everything it loads, one deploy
    await takeIn(fresh);                                             // onto the device if it can be (a refused write still leaves this open consistent: its scripts come from the server too)
    if (await pin(event, fresh.n)) return fresh.bundle.get(PAGE);    // pinned to its release; a pin the device refuses would hand this page the older scripts, so the device's release serves instead, whole
  }
  event.waitUntil(got.then((g) => (g ? takeIn(g).then(() => tell()) : prune())).catch(() => {}));   // too late for this open (or older than what the device holds): kept for the next, never moving the newest pointer back (v386: and the pages open are told, as later() tells them); nothing newer: the pruning every open did (v378: takeIn did it), so a release only a closed page still ran on goes as before
  const n = await newestComplete();                                   // the newest whole release on the device, whatever the pointer says: a pointer the device could not write or read never costs an open
  if (n) { try { const page = await relMatch(n, PAGE); if (page) { await pin(event, n); return page; } } catch {} }
  return Response.error();
}

// v398: phone alerts (Web Push). The push function (supabase/functions/push) sends { title, body, url } (and a test's own number, `test`), locked for this device alone;
// the browser hands it here unlocked. Every push shows its alert (an iPhone takes the permission back from a web app whose pushes show
// none), and a tap on the alert brings the app up: the open window if there is one, else a new one on the app's own address.
// Phone alerts, step 2: the coach's own alerts also carry what a tap opens (`open`: { k, c, t, r, p }, the kind and the ids), which the app reads
// (alertIn in app/main.js), and one for a moved workout its new day and time apart (`when`), written here as this device writes them.
async function alertBody(w) {                                        // "Moved Upper Body · to Mon, Dec 28 at 5:30 PM": the day as whenDay and the time as fmtTime in app/main.js; "" when it cannot (the function's own words stand)
  const d = /^\d{4}-\d{2}-\d{2}$/.test(String(w.d || "")) ? new Date(w.d + "T12:00:00") : null, t = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(w.t || ""));
  if (!d || Number.isNaN(d.getTime())) return "";
  const pick = t ? await caches.open(META).then((c) => c.match("/clock")).then((r) => (r ? r.text() : "")).catch(() => "") : "";   // his 12 or 24-hour pick, noted by the app (noteClock): a worker cannot read localStorage; none, the region's own, as clock12 in app/util.js
  const o = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions(), on12 = pick === "12" || (pick !== "24" && (o.hourCycle ? /h1[12]/.test(o.hourCycle) : o.hour12 !== false));
  const day = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) });
  return String(w.a || "") + day + (t ? " at " + new Date(2000, 0, 1, +t[1], +t[2]).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hourCycle: on12 ? "h12" : "h23" }) : String(w.z || ""));
}
const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);   // an answer, or null: never a wait without an end
self.addEventListener("push", (event) => {
  let d = {}; try { d = event.data ? event.data.json() : {}; } catch (_) { d = {}; }
  if (!d || typeof d !== "object") d = {};
  const opts = { body: String(d.body || ""), data: { url: String(d.url || "./") }, icon: "./icon-192.png" };
  if (d.tag) opts.tag = String(d.tag);
  if (d.open && typeof d.open === "object") opts.data.open = d.open;   // what a tap opens (below)
  const test = typeof d.test === "string" && /^[A-Za-z0-9-]{1,40}$/.test(d.test) ? d.test : "";   // a test alert's own number (v398, check round 5, J1, K1): the page learns it came, here or once it is back on screen
  const words = d.when && typeof d.when === "object" ? within(alertBody(d.when), 1000).then((b) => { if (b) opts.body = b; }) : null, show = () => self.registration.showNotification(String(d.title || "Fiala"), opts);
  event.waitUntil((words ? words.then(show) : show()).then(() => (test ? Promise.all([   // noted only once the alert is shown (check round 6, L5)
    caches.open(META).then((c) => c.put("/push-test", new Response(JSON.stringify({ id: test, at: Date.now() })))).catch(() => null),
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => { const at = Date.now(); for (const c of list) c.postMessage({ type: "push-test", id: test, at }); }).catch(() => null),   // at: when it was shown, so the page can tell a locked phone's alert from one that came while it was in front (check round 7, P2)
  ]) : null)));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const scope = self.registration.scope, data = event.notification.data || {}, want = new URL(String(data.url || "./"), scope).href, url = want.startsWith(scope) ? want : scope;   // only the app's own pages
  const open = data.open && typeof data.open === "object" ? data.open : null, at = Date.now();
  const noted = open ? within(caches.open(META).then((c) => c.put("/push-open", new Response(JSON.stringify({ open, at })))), 800) : null;   // what was tapped, for the page (alertLook in app/main.js) before the app comes up: a page that starts with this tap hears no message. 0.8 s at most: WebKit lets a worker bring a window up for 2 s after the tap (userGestureLifetime)
  event.waitUntil(Promise.all([self.clients.matchAll({ type: "window", includeUncontrolled: true }), noted]).then(([list]) => {
    const own = list.filter((c) => c.url.startsWith(scope) && "focus" in c), anew = () => (self.clients.openWindow ? self.clients.openWindow(url) : null);
    if (open) for (const c of own) { try { c.postMessage({ type: "open", open, at }); } catch (_) {} }   // the pages open now: the one that holds Fiala goes there
    return own.length ? Promise.resolve(own[0].focus()).catch(anew) : anew();
  }));
});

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
