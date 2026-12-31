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
// Phone alerts, step 2: the alerts the server sends by itself, the coach's own and since then the clients', also carry what a tap opens (`open`: { k, c, t,
// r, p, d }, the kind, the ids and a new or moved workout's day), which the app reads (alertIn in app/main.js), and one with a day or a time in it these apart
// (`when`: whenBody in the push function says what each letter is), written here as this device writes them. A reminder that comes late (the phone was off, or
// had no signal) says what is left now: its title is written here too, by the push function's own leadWords.
const leadWords = (left, lead, tomorrow) => {
  const l = Number(lead) || 0, real = Math.max(0, Math.round(Number(left) || 0)), near = Math.abs(real - l) <= 2 ? l : real, m = near < 180 ? near : Math.round(near / 60) * 60, h = Math.floor(m / 60), r = m % 60, of = (n, w) => n + " " + w + (n === 1 ? "" : "s");
  return l === 1440 && tomorrow ? "Tomorrow" : m < 1 ? "Now" : "in " + [h ? of(h, "Hour") : "", r ? of(r, "Minute") : ""].filter(Boolean).join(" ");
};
function alertHead(w) {                                              // "Workout in 40 Minutes"; "" for an alert that is no reminder (the function's own title stands)
  const said = new Date(Number(w.m)), own = said > 0 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(String(w.o || "")) ? new Date(w.o + ":00") : said, at = Math.abs(own - said) > 3e5 ? own : said;   // on another clock than the server went by (home from a trip, Fiala not opened since): what is left on this one (check round 2, RA-4)
  const now = new Date(), noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  return typeof w.h === "string" && w.h && at.getTime() > 0 ? w.h + leadWords((at - now) / 6e4, w.l, Math.round((noon(at) - noon(now)) / 864e5) === 1) : "";
}
async function alertBody(w) {                                        // "Moved Upper Body · to Mon, Dec 28 at 5:30 PM": the day as whenDay and the time as fmtTime in app/main.js; "" when it cannot (the function's own words stand)
  const dayOf = (v) => { const x = /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? new Date(v + "T12:00:00") : null; return x && !Number.isNaN(x.getTime()) ? x : null; };
  const d = dayOf(w.d), from = dayOf(w.s), to = dayOf(w.e), t = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(w.t || ""));
  if (w.e ? !from || !to : w.d ? !d : !t) return "";
  const pick = t ? await caches.open(META).then((c) => c.match("/clock")).then((r) => (r ? r.text() : "")).catch(() => "") : "";   // his 12 or 24-hour pick, noted by the app (noteClock): a worker cannot read localStorage; none, the region's own, as clock12 in app/util.js
  const o = new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions(), on12 = pick === "12" || (pick !== "24" && (o.hourCycle ? /h1[12]/.test(o.hourCycle) : o.hour12 !== false));
  const now = new Date(), noon = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12), off = (x) => Math.round((x - noon) / 864e5), hers = !!(w.n || w.e);   // days from today on this device's own clock
  const words = (x, o) => x.toLocaleDateString(undefined, { ...o, month: "short", day: "numeric", ...(x.getFullYear() === now.getFullYear() || (hers && Math.abs(off(x)) < 300) ? {} : { year: "numeric" }) });
  if (w.e) return String(w.a || "") + words(from) + " to " + words(to);
  const near = d && w.n ? { 0: "Today", 1: "Tomorrow" }[off(d)] || "" : "", day = !d ? "" : near ? (w.n === 2 ? near.toLowerCase() : near) : words(d, { weekday: "short" });
  return String(w.a || "") + day + (t ? (d ? " at " : "") + new Date(2000, 0, 1, +t[1], +t[2]).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", hourCycle: on12 ? "h12" : "h23" }) : String(w.z || ""));
}
// An alert's picture. Chrome (Android, a computer) shows an alert only once its picture has loaded, so with the picture asked for from the server an alert on a weak line came
// as late as the picture did (measured in Chrome 159, 29 Dec 2026: held 5 s, 5 s late; never answered, no alert after 15 s): there the app's icon, icon-192.png to the byte (a
// test compares them), comes with the worker, and the alert at once. An iPhone shows the app's own icon and loads none: its alerts stay as they were tested on one (v398).
const ICON = "data:image/png;base64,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";
const alertIcon = () => (/Chrome\//.test(String((self.navigator && self.navigator.userAgent) || "")) ? ICON : "./icon-192.png");
const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);   // an answer, or null: never a wait without an end
// The number on the app's icon (the owner's "Yes, both", 30 Dec 2026). While Fiala is open the page sets it, and says here what it counted ("/icon": iconSay in
// app/main.js says what each part is). While it is closed each alert that has a line in there counts one up: the coach's finishes, skips, moves and notes, a
// client's notes from the coach; a test, a reminder, Health & Safety, a new workout or a package have none. Never twice for one line: not for a workout or a
// note that is counted already, nor, in the ten minutes after the page said so, for what its copy had by then (read there before its alert came). Several skips
// or moves in one alert name the client alone: as many as its words say, less those that copy had. What is counted here stands beside the page's own count
// (up: [line, how many, when]), so the page knows what may not be in its copy yet. No record (alerts off, signed out, this version not opened yet): none
// begun. One alert at a time (iconUp; a step that never answers lets the next one go after 3 s), and only once the alert itself is shown: nothing here ever
// holds one up.
let iconTurn = Promise.resolve();
const iconUp = (o, opts) => iconTurn = iconTurn.then(() => within(iconCount(o, opts), 3000));
async function iconCount(o, { body, tag }) {
  const nav = self.navigator, k = o ? o.k : "", note = k === "note" || k === "say", many = k === "client"; if (!(note || many || ["done", "skip", "move"].includes(k)) || !nav || typeof nav.setAppBadge !== "function") return;
  const c = await caches.open(META), r = await c.match("/icon"), was = r ? await r.json() : null; if (!was) return;
  const line = many ? "c/" + tag : note ? ["n", o.t, o.r, o.p || ""].join("/") : "w/" + o.t, key = many ? "client/" + o.c : note ? line : k + "/" + o.t, now = Date.now(), up = was.up || [];
  const had = Math.abs(now - was.at) < 6e5 ? was.has.filter((x) => x === key).length : 0, n = (many ? Number((/ (\d+) workouts$/.exec(body) || [])[1]) || 1 : 1) - had; if (!(n > 0) || was.on.includes(line) || up.some((u) => u[0] === line)) return;
  up.push([line, n, now]); await c.put("/icon", new Response(JSON.stringify({ ...was, up }))); await nav.setAppBadge(up.reduce((sum, u) => sum + u[1], was.n));
}
self.addEventListener("push", (event) => {
  let d = {}; try { d = event.data ? event.data.json() : {}; } catch (_) { d = {}; }
  if (!d || typeof d !== "object") d = {};
  const opts = { body: String(d.body || ""), data: { url: String(d.url || "./") }, icon: alertIcon(), silent: false };   // silent: false, "with a sound" (the owner's "Add the sound", 30 Dec 2026): a Mac plays none for an alert that leaves it unsaid; an iPhone, an iPad and Chrome play theirs either way
  if (d.tag) opts.tag = String(d.tag);
  if (d.open && typeof d.open === "object") opts.data.open = d.open;   // what a tap opens (below)
  const test = typeof d.test === "string" && /^[A-Za-z0-9-]{1,40}$/.test(d.test) ? d.test : "";   // a test alert's own number (v398, check round 5, J1, K1): the page learns it came, here or once it is back on screen
  const words = d.when && typeof d.when === "object" ? within(alertBody(d.when), 1000).then((b) => { if (b) opts.body = b; }) : null, head = words ? alertHead(d.when) : "", show = () => self.registration.showNotification(head || String(d.title || "Fiala"), opts);
  event.waitUntil((words ? words.then(show) : show()).then(() => (test ? Promise.all([   // noted only once the alert is shown (check round 6, L5)
    caches.open(META).then((c) => c.put("/push-test", new Response(JSON.stringify({ id: test, at: Date.now() })))).catch(() => null),
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => { const at = Date.now(); for (const c of list) c.postMessage({ type: "push-test", id: test, at }); }).catch(() => null),   // at: when it was shown, so the page can tell a locked phone's alert from one that came while it was in front (check round 7, P2)
  ]) : within(iconUp(opts.data.open, opts), 3000))));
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
