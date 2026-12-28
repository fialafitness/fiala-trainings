// Run by push-v398-r35.test.js in its own process, one mode each: v398's check round 35 (27 Dec 2026). The real main.js, sync.js and win.js in Node
// (the window runs Fiala behind a stand-in lock, as in win-app-probe.mjs), signed in on the stand-in server, alerts allowed; the browser's one
// address, the server and the push function stand in through the app's own hooks (fns.pushHooks).
// KA2, a sign-out in one window of Fiala as another takes it over:
//   waiting: "Use here" tapped in the other window while the server's drop of this device is still on its way (before the library's sign-out)
//   went:    tapped once the library's own sign-out is on its way
//   alone:   no other window at all
//   ... client: the same from a client's app (her own Sign Out; no alerts of hers before step 2, so the record is put there by hand)
// KB1, "line <setup> <device>": Send a Test Alert on a phone's bad line: the ask lost, its look failed too, the sign-in's read answered:
//   right: back by then, everything set up; secret: back, the function's secret wrong; none: the function not there (deployed, or JWT verification on)
//   answered: the look itself answered; away: the page put away as the read is answered; cut: put away during the look after it, which is lost (each for 0.7 s)
// Prints one JSON line. Made-up people only.
await import("./env.js");
const W = await import("../app/win.js");
const [mode = "waiting", who = "coach", device = "iphone"] = process.argv.slice(2), COACH = "coach@example.com", JANE = "jane@example.com", ME = who === "client" ? JANE : COACH, EP = "https://web.push.apple.com/made-up-1";
W.oneWindow(() => {}, {
  locks: { request: (name, o, cb) => { if (typeof o === "function") cb = o; const r = cb({ name }); return Promise.resolve(r); }, query: async () => ({ held: [{ name: "fiala.window", clientId: "me" }] }) },
  Channel: class { constructor() { this.onmessage = null; } postMessage() {} close() {} },
  loc: { href: "https://app.example/", hash: "" }, hist: { state: null, replaceState() {} }, setI: () => 0, clearI: () => {},
});
const { load } = await import("./load.js"), { makeSupabase } = await import("./fake-supabase.js");
const app = await load(), { fns, maps } = app, wait = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { const until = Date.now() + 15000; do await wait(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const log = [], out = { mode, who }, takeOver = () => { log.push("another window takes Fiala"); localStorage.setItem("fiala.window", JSON.stringify({ tab: "another-window", at: Date.now(), vis: "visible" })); };
const sb = makeSupabase(); let session = { user: { email: ME } }, told = null;
sb.tables.trainers = new Map(who === "client" ? [] : [["t1", { id: "t1", email: COACH }]]);
sb.auth.getSession = async () => ({ data: { session }, error: null });
sb.auth.onAuthStateChange = (cb) => { told = cb; return { data: { subscription: { unsubscribe() {} } } }; };
sb.auth.signOut = async () => { log.push("the library's sign-out"); if (mode === "went") { takeOver(); await wait(60); } session = null; if (told) told("SIGNED_OUT", null); return { error: null }; };
sb.rpcs.client_my_data = async () => ({ clients: [{ id: "c1", data: { id: "c1", name: "Jane Testperson", unit: "lb", email: JANE } }], trainings: [] });
globalThis.supabase = { createClient: () => sb };
// the browser's push: one address, whichever window asks
let held = { endpoint: EP, toJSON: () => ({ endpoint: EP, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }), unsubscribe: async () => { log.push("the address given up"); held = null; return true; } };
globalThis.Notification = class { static get permission() { return "granted"; } };
fns.pushHooks.here = () => true; fns.pushHooks.reg = () => ({ pushManager: { getSubscription: async () => held, subscribe: async () => held } });
fns.pushHooks.sb = { auth: sb.auth, functions: { invoke: async () => ({ data: null, error: null }) }, rpc: async (name) => { if (name === "push_drop") { log.push("push_drop"); await wait(20); if (mode === "waiting") takeOver(); await wait(20); } return { data: name === "push_save" ? "saved" : null, error: null }; } };
localStorage.setItem(fns.PUSH_MARK, JSON.stringify({ ep: EP, who: ME, saved: true }));
await fns.boot(); await settle(); await fns.notifLook(); await wait(30);
const st = () => { const s = fns.notifState(); return { address: s.sub ? s.sub.endpoint : null, saved: s.saved }; };
out.before = { signedIn: app.get().signedIn, client: !!app.get().clientMode, lost: W.winLost(), ...st(), browser: held ? held.endpoint : null }; log.length = 0;
if (mode === "line") {
  Object.assign(navigator, device === "mac" ? { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15", platform: "MacIntel" } : { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148", platform: "iPhone" });
  const vis = []; document.addEventListener = (t, f) => { if (t === "visibilitychange") vis.push(f); }; document.removeEventListener = (t, f) => { const k = vis.indexOf(f); if (k >= 0) vis.splice(k, 1); };   // the tap's own listeners alone
  const show = (on) => { document.visibilityState = on ? "visible" : "hidden"; document.hidden = !on; for (const f of vis.slice()) f({ type: "visibilitychange" }); };
  const lost = { data: null, error: { message: "Failed to send a request to the Edge Function", context: new TypeError("Load failed") } }, says = (status, body) => ({ data: null, error: { message: "non-2xx", context: { status, clone: () => ({ json: async () => body }) } } });
  const n = { asks: 0, looks: 0, reads: 0 }, there = () => (who === "none" ? lost : who === "secret" ? says(503, { error: "not set up", why: "secret" }) : says(400, { error: "unknown" }));
  Object.assign(fns.pushHooks.sb, { auth: { getUser: async () => { n.reads++; await wait(20); if (who === "away") show(false); return { data: { user: { id: "u1" } }, error: null }; } },
    functions: { invoke: async (_, o) => { const look = o && o.body && o.body.kind === "look"; await wait(20); if (!look) { n.asks++; return lost; } n.looks++; if (n.looks === 1) return who === "answered" ? says(400, { error: "unknown" }) : lost; if (who === "cut" && n.looks === 2) { show(false); await wait(30); return lost; } return there(); } } });
  const back = who === "away" || who === "cut" ? setTimeout(() => show(true), 700) : 0; await fns.notifTestTap(); clearTimeout(back);
  console.log(JSON.stringify({ mode, who, device, before: out.before, said: fns.notifState().said, awaited: !!fns.notifWaitNow(), ...n })); process.exit(0);
}
await fns.signOut(); await settle(); await wait(60);                      // her own Sign Out in a client's app (signOutClient), his in the coach's (signOutTrainer)
out.after = { signedIn: app.get().signedIn, lost: W.winLost(), browser: held ? held.endpoint : null, signInStands: !!session, record: !!localStorage.getItem(fns.PUSH_MARK) };
out.log = log; console.log(JSON.stringify(out)); process.exit(0);
