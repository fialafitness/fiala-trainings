// r29/verify-signin (check round 29, the sign-in lens's verifier): the lens's vsig29-probe.mjs, with a confirmation link and an expired link added (linkType, expiredLink). From the lens: vsig28-probe.mjs's world, with round 29's modes (below). From it: round 28's verifier's: the v321 app probe's harness (tests/rw27-probe.mjs's, unchanged but for the New
// password and Create account forms made live), with a stand-in for supabase-js 2.117.2 that keeps the sign-in as the real one does (in
// localStorage under its own key, shared by the browser's windows; its signOut with a sign-in stored answers its /logout first, then removes
// whatever is stored then; checked in headless Chrome against the real library: the verifier's rl/lib-drop.mjs). Run by vsig28.test.js, one mode
// per process: node tests/vsig28-probe.mjs <mode>. Prints one JSON line. Made-up people only. Modes:
//  - recOwn, recOwnLands, recOwnNoSession(Slow) (R28-SIG-1 kept): Mia's own reset link, with her own sign-in landing from the other window;
//  - recLands, recSilent, recNoSession(Slow) (R28-SIG-1): Jane's sign-in lands under Mia's New password page (told, or with no word of it);
//  - linkLost(Slow): Mia's link whose one check is lost while the device holds the coach's sign-in;
//  - signupIdle (R28-SIG-3), signupBusy (R28-SIG-4's Create account case): Jane's sign-in lands on the Create account page;
//  - failLands, failSame, failLate (R28-SIG-4): a Sign in of the page's own fails while another sign-in landed or the launch's late session came;
//  - dropFirst, stopFirst, outLands (R28-SIG-2, R28-SIG-5): a sign-in this page did not make leaves the device at once, whatever its sign-out's answer;
//  - notesCleared, cardCleared (R28-SIG-6): a note box typed in and emptied by hand during a slow start.
const mode = process.argv[2] || "";
const idb = new Map();                                                    // the browser's database, as win-app-probe.mjs stands in for it
const request = () => ({ onsuccess: null, onerror: null, result: undefined, error: null });
const db = { createObjectStore() {}, close() {}, transaction() {
  const tx = { oncomplete: null, onerror: null, onabort: null }, end = (ok) => setTimeout(() => (ok ? tx.oncomplete && tx.oncomplete() : tx.onerror && tx.onerror()), 0);
  tx.objectStore = () => ({
    get(k) { const r = request(); setTimeout(() => { r.result = idb.has(k) ? structuredClone(idb.get(k)) : undefined; if (r.onsuccess) r.onsuccess(); }, 0); return r; },
    put(v, k) { const val = structuredClone(v), r = request(); setTimeout(() => { idb.set(k, val); if (r.onsuccess) r.onsuccess(); end(true); }, 0); return r; },
    delete(k) { const r = request(); setTimeout(() => { idb.delete(k); if (r.onsuccess) r.onsuccess(); end(true); }, 0); return r; },
  });
  return tx; } };
globalThis.indexedDB = { open() { const r = request(); setTimeout(() => { r.result = db; if (r.onupgradeneeded) r.onupgradeneeded(); if (r.onsuccess) r.onsuccess(); }, 0); return r; } };
const cacheStore = new Map(), cacheLog = [];                              // Cache Storage (the photo copies), shared by every window of the browser
globalThis.caches = { open: async () => ({ match: async (k) => cacheStore.get(String(k)), keys: async () => [...cacheStore.keys()].map((url) => ({ url })), delete: async (r) => { const u = typeof r === "string" ? r : r.url; cacheLog.push("delete " + u); return cacheStore.delete(u); }, put: async (k, v) => { cacheLog.push("put " + k); cacheStore.set(String(k), v); } }), delete: async (n) => { cacheLog.push("drop " + n); return true; } };
const ENV = await import("./env.js");
const winL = new Map(), docL = new Map();                                 // the window's and the document's own listeners (env.js drops them), fired by hand
globalThis.addEventListener = (t, f) => { if (!winL.has(t)) winL.set(t, []); winL.get(t).push(f); };
ENV.document.addEventListener = (t, f) => { if (!docL.has(t)) docL.set(t, []); docL.get(t).push(f); };
const fireWin = (t) => { for (const f of [...(winL.get(t) || [])]) f({ type: t }); };
const fireDoc = (t) => { for (const f of [...(docL.get(t) || [])]) f({ type: t, target: ENV.document.body }); };
const fire = (e, type, extra = {}) => { const ev = { type, target: e, currentTarget: e, isTrusted: false, detail: 0, key: "", preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...extra }; for (const f of [...((e.H || {})[type] || [])]) f(ev); return ev; };
// r29 (R29-SIG-3): the browser's history as Chrome keeps it, for the address a reset link leaves: entries with a state and an address; replaceState and
// pushState as the browser's; go(n) travels after a tick and tells popstate; a change of location.hash (the library's own clearing of the link) is a
// new entry, told with popstate and no state, as Chrome tells it (checked in headless Chrome: h/rl/t12b-debug.mjs)
const HIST = { list: [{ state: null, url: "/" }], i: 0 };
const urlNow = () => HIST.list[HIST.i].url, toUrl = (u) => (u == null || u === "" ? urlNow() : String(u).startsWith("#") ? urlNow().split("#")[0] + u : String(u));
const applyUrl = () => { const u = urlNow(), k = u.indexOf("#"); location.hash = k >= 0 && k < u.length - 1 ? u.slice(k) : ""; location.href = "http://localhost" + u; };
const firePop = (state) => { for (const f of [...(winL.get("popstate") || [])]) f({ type: "popstate", state }); };
globalThis.history = { get state() { return HIST.list[HIST.i].state; }, get length() { return HIST.list.length; },
  replaceState(st, _t, u) { HIST.list[HIST.i] = { state: st, url: toUrl(u) }; applyUrl(); },
  pushState(st, _t, u) { HIST.list.splice(HIST.i + 1); HIST.list.push({ state: st, url: toUrl(u) }); HIST.i++; applyUrl(); },
  go(n) { const j = Math.max(0, Math.min(HIST.list.length - 1, HIST.i + n)); if (j !== HIST.i) setTimeout(() => { HIST.i = j; applyUrl(); firePop(HIST.list[j].state); }, 0); },
  back() { this.go(-1); } };
const fragmentNav = (h) => { HIST.list.splice(HIST.i + 1); HIST.list.push({ state: null, url: urlNow().split("#")[0] + "#" + String(h).replace(/^#/, "") }); HIST.i++; applyUrl(); setTimeout(() => firePop(null), 0); };
const startAt = (url) => { HIST.list = [{ state: { fiala: 0 }, url }]; HIST.i = 0; applyUrl(); };
const live = (e) => { const H = {}, parts = {}; e.H = H; e.addEventListener = (t, f) => { (H[t] ||= []).push(f); }; e.removeEventListener = (t, f) => { const a = H[t] || []; const i = a.indexOf(f); if (i >= 0) a.splice(i, 1); }; e.click = () => fire(e, "click");
  e.closest = (sel) => (sel === ".chip" ? live(ENV.el("div")) : null); e.querySelector = (sel) => (parts[sel] ||= live(ENV.el("div"))); let chips = null; e.querySelectorAll = (sel) => (sel === ".specs .chip" ? (chips ||= [live(ENV.el("div")), live(ENV.el("div"))]) : []); return e; };   // an element whose listeners run (a part it holds, by its selector, the same each time; a set's box inside its chip, as the cards draw it)
const made = []; { const ce = ENV.document.createElement; ENV.document.createElement = (t) => { const e = live(ce(t)); made.push(e); return e; }; }   // every element the app makes
const part = (id, props = {}) => { const e = live(ENV.el("div")); Object.assign(e, props); ENV.byId.set(id, e); return e; };   // a part of the markup the app wires (some at import)
for (const id of ["restoreFile", "loginForm", "signout", "signout3", "createBtn", "askYes", "askNo", "noteOk", "noteNo", "textOk", "textNo", "cNotes", "recoveryForm", "signupForm", "suDoneBtn", "suBack"]) part(id);   // verify-signin: the New password and Create account forms live too
for (const id of ["askSheet", "noteSheet", "textSheet", "whenBg"]) part(id, { hidden: true });
ENV.document.querySelector = () => null;                                  // no menu, date picker, photo framing or sheet up (held() reads them)
const W = await import("../app/win.js");
W.oneWindow(() => {}, {
  locks: { request: (name, o, cb) => { if (typeof o === "function") cb = o; const r = cb({ name }); return Promise.resolve(r); }, query: async () => ({ held: [{ name: "fiala.window", clientId: "me" }] }) },
  Channel: class { constructor() { this.onmessage = null; } postMessage() {} close() {} },
  loc: { href: "https://app.example/", hash: "" }, hist: { state: null, replaceState() {} }, setI: () => 0, clearI: () => {},
});
const { load } = await import("./load.js");
const { makeSupabase } = await import("./fake-supabase.js");
const { TEMPLATES_ID } = await import("../app/model.js");
const app = await load(); const { fns, maps } = app;
const $ = (id) => ENV.document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { const until = Date.now() + 15000; do await wait(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, ms = 8000) => { const t0 = Date.now(); while (!ok() && Date.now() - t0 < ms) await wait(10); return !!ok(); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); };   // the app's local day (never UTC)
const COACH = "coach@x.com", JANE = "jane@x.com", C = "c1", WK = "w1", KEPT = "fiala.kept";
const AGREED = { state: "agreed", at: "2026-11-18T17:00:00.000Z", by: "client" };
const HEALTH = { choices: { health: AGREED, zone: { state: "deny", at: "2026-11-18T17:00:00.000Z" } }, health: { limits: "Left knee" }, birthday: "1990-04-02" };
const NOTE = "Knee sore on set 3, check next week";                      // a card's half-written note, kept in window A
const k = fns.keptMaps();
const newPage = () => { for (const m of [k.keptText, k.noteDraft, k.cardNoteDraft, k.cardNoteBase]) m.clear(); };   // a new start of the page (the window Fiala moved to): its memory empty
const keptBy = (tab, o = {}, owner = COACH) => { const s = JSON.stringify({ owner, tab, at: Date.now(), text: {}, cards: [], bases: [], notes: [], ...o }); localStorage.setItem(KEPT, s); return s; };
const onDevice = () => { const x = JSON.parse(localStorage.getItem(KEPT) || "null"); return x && { tab: x.tab === W.winTab() ? "this page" : x.tab, owner: x.owner, text: x.text, cards: x.cards, bases: x.bases, notes: x.notes }; };
const loseTo = (tab = "window-B") => { localStorage.setItem("fiala.window", JSON.stringify({ tab, at: Date.now(), vis: "visible" })); return W.winLost(); };   // Use here in window B: the record names it; this window's first check loses Fiala
const calls = (sb, from) => sb.log.slice(from).map((c) => c.rpc || (c.storage ? "storage " + c.storage : c.table + " " + c.op));
const queued = () => { const q = JSON.parse(localStorage.getItem("fiala.pending.v1") || "null"); return q && { owner: q.owner || null, dirty: q.dirty || [], recs: Object.fromEntries((q.recs || []).map(([kk, d]) => [kk, d])) }; };   // the queue on the device: what the window Fiala moves to sends
const boxes = () => made.filter((e) => String(e.tagName).toUpperCase() === "TEXTAREA" && e.value === NOTE).length;   // card note boxes drawn with the kept note in them
const VIEWS = ["vLogin", "vSignup", "vRecovery", "vWaiting", "vClients", "vClient", "vTraining", "vExercise"];
const shown = () => VIEWS.filter((id) => !$(id).hidden);
const OLD = "Knee sore since Monday", NEW = "Knee sore since Monday, ice after every session";   // the notes box: kept in window A, then typed in B

// ---------- verify-signin (round 28): the library as supabase-js 2.117.2 keeps a sign-in (checked in headless Chrome with the real library) ----------
// The sign-in lives in localStorage under the library's own key, shared by every window of the browser. signOut: with a sign-in stored, its
// /logout first (logoutMs), then whatever is stored THEN goes and the page is told SIGNED_OUT; with none stored, at once. updateUser acts on
// whatever is stored when it is called. Another window's sign-in: stored, then this page told SIGNED_IN (BroadcastChannel); `replaced`: stored with
// no word to this page (a browser without BroadcastChannel, a tab asleep). A reset link: the launch's first read takes the link's session (unless
// its one check is lost on a weak signal), then the library tells PASSWORD_RECOVERY with it. admin.signOut(token, scope): the request the
// library's own signOut sends, logged. Made-up people only.
const KEY = "sb-umurkxqswcjmubeucrzw-auth-token", MIA = "mia@x.com", C2 = "c2", WK2 = "w2";
const IDS = { [COACH]: "11111111-1111-4111-8111-111111111111", [JANE]: "22222222-2222-4222-8222-222222222222", [MIA]: "33333333-3333-4333-8333-333333333333" };
const PASS = { [COACH]: "coach-pass-1", [JANE]: "jane-pass-1", [MIA]: "mia-pass-2" };
const jwt = (email, sid) => "h." + Buffer.from(JSON.stringify({ sub: IDS[email], email, session_id: sid })).toString("base64url") + ".s";
const OUTW = "Signed out. Sign in again to keep syncing.", LINK = "That link did not work. Ask for a new one.";
function world({ held = null, link = null, firstMs = 0, eventSession = true, clearsHash = false } = {}) {
  const sb = makeSupabase(); let told = null, n = 0; const L = (sb.authLog = []), toks = new Map();
  const stored = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch (_) { return null; } };
  sb.stored = () => { const x = stored(); return x && x.user ? x.user.email : null; };
  const trainers = () => { sb.tables.trainers = new Map(sb.stored() === COACH ? [["t1", { id: "t1", email: COACH }]] : []); };   // row-level security: the coach's row shows to him alone
  const from0 = sb.from; sb.reads = []; sb.from = (t) => { sb.reads.push(t + " as " + (sb.stored() || "nobody")); if (t === "trainers") trainers(); return from0(t); };
  const rpc0 = sb.rpc; sb.rpc = (name, args) => { sb.reads.push(name + " as " + (sb.stored() || "nobody")); return rpc0(name, args); };
  const mint = (email) => { const sid = "s" + (++n), access_token = jwt(email, sid); toks.set(access_token, email); return { access_token, refresh_token: "rt-" + sid, token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: IDS[email], email } }; };
  const store = (x) => { localStorage.setItem(KEY, JSON.stringify(x)); trainers(); return x; };
  const tell = (ev, x) => { if (told) told(ev, x ? JSON.parse(JSON.stringify(x)) : null); };
  sb.signInMs = 0; sb.logoutMs = 0; sb.signUpMs = 0;
  let first = true, linkSession = null;
  if (link) { linkSession = mint(link.email); location.hash = "#access_token=" + linkSession.access_token + "&expires_at=" + linkSession.expires_at + "&expires_in=3600&refresh_token=" + linkSession.refresh_token + "&token_type=bearer&type=" + (link.type || "recovery"); }
  if (held) store(mint(held));
  sb.auth = {
    getSession: async () => {
      if (first) { first = false; if (firstMs) await wait(firstMs); if (link && !link.lost) { if (clearsHash && location.hash) fragmentNav(""); store(linkSession); setTimeout(() => tell((link.type || "recovery") === "recovery" ? "PASSWORD_RECOVERY" : "SIGNED_IN", eventSession ? linkSession : null), 0); } }
      return { data: { session: stored() }, error: null };
    },
    getUser: async () => { const x = stored(); return x ? { data: { user: x.user }, error: null } : { data: { user: null }, error: { name: "AuthSessionMissingError", message: "Auth session missing!" } }; },
    onAuthStateChange: (cb) => { told = cb; return { data: { subscription: { unsubscribe() {} } } }; },
    stopAutoRefresh: () => {}, startAutoRefresh: () => {},
    signInWithPassword: async ({ email, password }) => { const e = String(email || "").trim().toLowerCase(); L.push("sign-in " + e); if (sb.signInMs) await wait(sb.signInMs); if (PASS[e] !== password) return { data: { session: null, user: null }, error: { name: "AuthApiError", status: 400, message: "Invalid login credentials" } }; const x = store(mint(e)); tell("SIGNED_IN", x); return { data: { session: x, user: x.user }, error: null }; },
    signUp: async ({ email }) => { L.push("sign-up " + email); if (sb.signUpMs) await wait(sb.signUpMs); return { data: { user: { id: "44444444-4444-4444-8444-444444444444", email, identities: [{ id: "i1" }] }, session: null }, error: null }; },   // a confirmation link sent: no sign-in made
    signOut: async () => { const x = stored(); if (x) { L.push("library /logout as " + (toks.get(x.access_token) || "?")); if (sb.logoutMs) await wait(sb.logoutMs); } localStorage.removeItem(KEY); trainers(); tell("SIGNED_OUT", null); return { error: null }; },
    updateUser: async ({ password }) => { const x = stored(); if (!x) return { data: { user: null }, error: { name: "AuthSessionMissingError", message: "Auth session missing!" } }; L.push("password set for " + x.user.email); return { data: { user: x.user }, error: null }; },
    admin: { signOut: async (tok, scope) => { L.push("side /logout as " + (toks.get(tok) || "?") + " " + scope); if (sb.logoutMs) await wait(sb.logoutMs); return { data: null, error: null }; } },
  };
  sb.landed = (email) => tell("SIGNED_IN", store(mint(email)));   // another window's sign-in: stored on the device, this page told
  sb.replaced = (email) => store(mint(email));                    // the same with no word to this page
  sb.linkLands = (email) => tell("PASSWORD_RECOVERY", store(mint(email)));   // r29: another window's reset link (its tab lost Fiala before its check answered): its session stored, every tab told PASSWORD_RECOVERY
  sb.ended = () => { localStorage.removeItem(KEY); trainers(); tell("SIGNED_OUT", null); };   // the session ended elsewhere
  trainers();
  sb.seed("ft_clients", C, { id: C, name: "Jane Testperson", unit: "lb", email: JANE, ...HEALTH });
  sb.seed("ft_clients", C2, { id: C2, name: "Mia Testperson", unit: "kg", email: MIA, ...HEALTH });
  const ROW = (id, name) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb" });
  sb.seed("ft_trainings", WK, { id: WK, clientId: C, title: "Legs", date: day(2), createdAt: "2026-11-10T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW("sq", "Back squat")] }, { client_id: C });
  sb.seed("ft_trainings", WK2, { id: WK2, clientId: C2, title: "Upper", date: day(2), createdAt: "2026-11-10T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [ROW("bp", "Bench press")] }, { client_id: C2 });
  sb.rpcs.client_my_data = async () => { const me = [...sb.tables.ft_clients.values()].find((c) => c.data.email === sb.stored()); if (!me) return { clients: [], trainings: [] }; return { clients: [{ id: me.id, data: (({ notes, ...rest }) => rest)(clone(me.data)), updated_at: me.updated_at }], trainings: [...sb.tables.ft_trainings.values()].filter((t) => t.client_id === me.id).map((t) => ({ id: t.id, data: clone(t.data), updated_at: t.updated_at })) }; };
  sb.rpcs.client_set_zone = async () => null; sb.rpcs.client_set_profile = async () => null;
  globalThis.supabase = { createClient: () => sb };
  return sb;
}
const look = (sb) => ({ shown: shown(), signedIn: app.get().signedIn, as: app.get().sessionEmail || null, msg: $("loginMsg").textContent, stored: sb.stored() });
const said = (sb, re) => sb.authLog.filter((x) => re.test(x));
const savePassword = async () => { $("recoveryPassword").value = "made-up-new-pass-9"; $("recoveryPassword2").value = "made-up-new-pass-9"; fire($("recoveryForm"), "submit"); await wait(300); await settle(); await wait(100); await settle(); };
const bootUp = async (ms = 9000) => { let over = false; fns.boot().then(() => { over = true; }, () => { over = true; }); await until(() => over, ms); await settle(); await wait(50); };
const fill = (email, password) => { $("loginEmail").value = email; $("loginPassword").value = password; };

const modes = {
  // R29-SIG-1: a reset link whose tab lost Fiala before its one check answered: the library stores the link's session there and tells every tab PASSWORD_RECOVERY
  async recElsewhere() {   // Jane's pages are up (no link opened here); Mia's link lands from the other window; then Save is tapped if New password shows (base: Mia's password set by Jane, Mia's pages)
    const sb = world({ held: JANE }); await bootUp(); const before = look(sb);
    sb.linkLands(MIA); await wait(50); await settle(); const after = look(sb);
    if (!$("vRecovery").hidden) await savePassword();
    return { before, after, set: said(sb, /password set/), side: said(sb, /side/), readsAsMia: sb.reads.filter((x) => x.endsWith(" as " + MIA)), ...look(sb) };
  },
  async recElsewhereIdle() {   // the sign-in page is up, nothing typed; Mia's link lands from the other window
    const sb = world(); await bootUp(); const before = shown();
    sb.linkLands(MIA); await wait(50); await settle(); const after = look(sb);
    if (!$("vRecovery").hidden) await savePassword();
    return { before, after, set: said(sb, /password set/), side: said(sb, /side/), readsAsMia: sb.reads.filter((x) => x.endsWith(" as " + MIA)), ...look(sb) };
  },
  // R29-SIG-3: the address a reset link leaves (the library clears it as it reads it; Chrome makes that a step with no state)
  async linkAddress() {   // Mia's own link, read at once: New password; once the page is settled, the address holds no token (it held the link for good: every reload opened New password again)
    const sb = world({ link: { email: MIA }, clearsHash: true }); startAt("/index.html" + location.hash); await bootUp(); await wait(1500); await settle();
    return { page: shown(), address: location.hash.includes("access_token") ? "the reset link" : location.hash || "(none)", entries: HIST.list.map((e) => (e.url.includes("access_token") ? "the reset link" : e.url)), set: [] };
  },
  async linkAddressSlow() {   // the same with the link's check slower than 4 s (the sign-in page first)
    const sb = world({ link: { email: MIA }, clearsHash: true, firstMs: 4500 }); startAt("/index.html" + location.hash); await bootUp(12000); await until(() => !$("vRecovery").hidden, 3000); await wait(1500); await settle();
    return { page: shown(), address: location.hash.includes("access_token") ? "the reset link" : location.hash || "(none)" };
  },
  async recLinkPageSignIn() {   // Mia's link, its check slow (6 s): the sign-in page at 4 s; Jane signs in there; then the link's session lands (base: New password for Mia over Jane's pages, her Save set Mia's password)
    const sb = world({ link: { email: MIA }, firstMs: 6000 }); const t0 = Date.now(); await bootUp(12000); const page = shown();
    fill(JANE, PASS[JANE]); fire($("loginForm"), "submit"); await until(() => app.get().signedIn && !app.get().entering, 3000); const janeIn = look(sb);
    await wait(Math.max(0, 6600 - (Date.now() - t0))); await settle(); await wait(50); await settle(); const after = look(sb);
    if (!$("vRecovery").hidden) await savePassword();
    return { page, janeIn, after, set: said(sb, /password set/), side: said(sb, /side/), ...look(sb) };
  },
  async recLinkPageOwn() {   // kept: the same with Mia herself signing in there (her old password): she stays in her pages
    const sb = world({ link: { email: MIA }, firstMs: 6000 }); const t0 = Date.now(); await bootUp(12000);
    fill(MIA, PASS[MIA]); fire($("loginForm"), "submit"); await until(() => app.get().signedIn && !app.get().entering, 3000);
    await wait(Math.max(0, 6600 - (Date.now() - t0))); await settle(); await wait(50); await settle();
    return { set: said(sb, /password set/), side: said(sb, /side/), ...look(sb) };
  },
  // R27-PRV-2 kept (R29-SIG-4's fix not taken: a known limit)
  async liveLanding() {   // kept: Jane's sign-in really replaced Mia's on the device: the stop as before
    const sb = world(); await bootUp(); fill(MIA, PASS[MIA]); fire($("loginForm"), "submit"); await until(() => app.get().signedIn && !app.get().entering, 3000); await settle();
    sb.landed(JANE); await wait(50); await settle();
    return { side: said(sb, /side/), ...look(sb) };
  },
  // r29/verify-signin: a sign-up confirmation link (the library tells SIGNED_IN with its session): her pages open and the address keeps none of its tokens
  async confirmLinkAddress() {
    const sb = world({ link: { email: MIA, type: "signup" }, clearsHash: true }); startAt("/index.html" + location.hash); await bootUp(); await wait(1500); await settle();
    return { page: shown(), as: app.get().sessionEmail || null, address: location.hash.includes("access_token") ? "the link" : location.hash || "(none)", entries: HIST.list.map((e) => (e.url.includes("access_token") ? "the link" : e.url)) };
  },
  // r29/verify-signin: an expired link (the Auth server sends the person back with an error in the address): the sign-in page says so, and the address is cleared
  async expiredLink() {
    const sb = world(); location.hash = "#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired"; startAt("/index.html" + location.hash); await bootUp(); await settle();
    return { page: shown(), msg: $("loginMsg").textContent, address: location.hash || "(none)", stored: sb.stored() };
  },
  async recOwnLink() {   // kept: Mia's own link opened here; its PASSWORD_RECOVERY (the library's own, as recOwn) shows New password and Save sets her password
    const sb = world({ link: { email: MIA } }); await bootUp(); const page = shown();
    await savePassword(); return { page, set: said(sb, /password set/), ...look(sb) };
  },
};
if (!modes[mode]) { console.log(JSON.stringify({ error: "no mode " + mode })); process.exit(0); }
const out = await modes[mode]().catch((e) => ({ error: String((e && e.stack) || e).slice(0, 800) }));
console.log(JSON.stringify(out));
process.exit(0);
