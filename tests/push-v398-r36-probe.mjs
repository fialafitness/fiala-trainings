// Run by push-v398-r36.test.js in its own process, one scene each: v398's check round 36 (27 Dec 2026), LA1 to LA3, LB1 and LB2: Send a Test Alert on a
// phone's bad line, the ask lost and its look too, the sign-in's read answered: the look that then decides (round 35, KB1), with the phone put away
// about it. The real main.js in Node, signed in on the stand-in server, alerts allowed; the push function, the read and the page's comings and
// goings stand in here, on the real clock.
//   node push-v398-r36-probe.mjs <scene> <setup> <device>
//   read-flick, read-lock: put away for 0.7 s, for 2.3 s, as the read's answer comes
//   frozen, read-short, read-long: put away during the read for 0.9 s, locked for 2.5 s, for 5.5 s (the ask lost after 0.9 s: past the alert's time), its answer handed over in
//               the very moment of the return, as iOS does with a page it had stopped
//   frozen-down: as frozen, the line not up yet for the first two looks after the return
//   read-early: put away for 0.3 s as the read goes out, its answer 2 s after the return
//   look-flick, look-lock: put away for 0.7 s, for 2.3 s, over the look, which is lost
//   look-long:  locked for 5.5 s over the look, the page stopped meanwhile
//   down:       as read-flick, the line down again for the first look after the return
//   thrice:     put away over every look
//   obeyed, obeyed-soon: a brief look away over the ask, so the order to lock is on screen already; its look and the one more lost; he locks as told
//               over the look after the read, for 5.5 s (past the alert's time), for 1.7 s, and that look is lost with it
//   obeyed-first: as obeyed, but he locks over the tap's own first look, for 5.6 s, and the read after it takes 2 s
//   flick-long: a brief look away over a slow read, its answer past the alert's time; gone-read: the sign-in ends as the read is answered, in
//               front; first-lock: the first look lost in a lock of 2.3 s
//   gone, heard: as read-flick; the sign-in ends, or the alert is heard, while the look waits
//   right: the function there and set up; secret: its secret wrong; none: not there, or its JWT verification left on (no answer the page can read)
// Prints one JSON line. Made-up people only.
await import("./env.js");
const [scene = "read-flick", setup = "right", device = "iphone"] = process.argv.slice(2), COACH = "coach@example.com", EP = "https://web.push.apple.com/made-up-1";
const { load } = await import("./load.js"), { makeSupabase } = await import("./fake-supabase.js");
const { fns, maps, get } = await load(), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const settle = async () => { const until = Date.now() + 15000; do await wait(5); while ((get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const sb = makeSupabase(), session = { user: { email: COACH } };
sb.tables.trainers = new Map([["t1", { id: "t1", email: COACH }]]);
sb.auth.getSession = async () => ({ data: { session }, error: null });
sb.auth.onAuthStateChange = () => ({ data: { subscription: { unsubscribe() {} } } });
globalThis.supabase = { createClient: () => sb };
const held = { endpoint: EP, toJSON: () => ({ endpoint: EP, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }), unsubscribe: async () => true };
globalThis.Notification = class { static get permission() { return "granted"; } };
fns.pushHooks.here = () => true; fns.pushHooks.reg = () => ({ pushManager: { getSubscription: async () => held, subscribe: async () => held } });
fns.pushHooks.sb = { auth: sb.auth, functions: { invoke: async () => ({ data: null, error: null }) }, rpc: async (name) => ({ data: name === "push_save" ? "saved" : null, error: null }) };
localStorage.setItem(fns.PUSH_MARK, JSON.stringify({ ep: EP, who: COACH, saved: true }));
await fns.boot(); await settle(); await fns.notifLook(); await wait(30);
const on = fns.notifState().sub ? fns.notifState().saved : false;

Object.assign(navigator, device === "mac" ? { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15", platform: "MacIntel" } : { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148", platform: "iPhone" });
const vis = []; document.addEventListener = (t, f) => { if (t === "visibilitychange") vis.push(f); }; document.removeEventListener = (t, f) => { const k = vis.indexOf(f); if (k >= 0) vis.splice(k, 1); };   // the tap's own listeners alone
let backAt = 0; const show = (up) => { document.visibilityState = up ? "visible" : "hidden"; document.hidden = !up; if (up) backAt = Date.now(); for (const f of vis.slice()) f({ type: "visibilitychange" }); }, away = (ms) => { show(false); setTimeout(() => show(true), ms); };
const lost = { data: null, error: { message: "Failed to send a request to the Edge Function", context: new TypeError("Load failed") } }, says = (status, body) => ({ data: null, error: { message: "non-2xx", context: { status, clone: () => ({ json: async () => body }) } } });
const answer = () => (setup === "none" ? lost : setup === "secret" ? says(503, { error: "not set up", why: "secret" }) : says(400, { error: "unknown" }));
const n = { asks: 0, looks: 0, reads: 0 }, front = [];   // front: how long the page had been back in front as each look after the read went out (ms; -1: away; null: never put away before it)
Object.assign(fns.pushHooks.sb, {
  auth: { getUser: async () => {
    n.reads++; await wait(scene === "obeyed-first" ? 2000 : 20);
    const stop = { frozen: 900, "frozen-down": 900, "read-short": 2500, "read-long": 5500 }[scene];
    if (stop) { show(false); await wait(stop); show(true); }
    else if (scene === "read-early") { away(300); await wait(2300); }
    else if (scene === "flick-long") { setTimeout(() => away(700), 3000); await wait(5600); }
    else if (scene === "gone-read") fns.pushGone();
    else if (/^(read-|down|gone|heard)/.test(scene)) away(scene === "read-lock" ? 2300 : 700);
    if (scene === "gone") setTimeout(() => fns.pushGone(), 1200);
    if (scene === "heard") setTimeout(() => { fns.notifWaitNow().done = true; }, 1200);
    return { data: { user: { id: "u1" } }, error: null };
  } },
  functions: { invoke: async (_, o) => {
    const look = o && o.body && o.body.kind === "look"; if (look && n.looks) front.push(document.hidden ? -1 : backAt ? Date.now() - backAt : null);
    if (look) n.looks++; else n.asks++;
    if (!look && /^obeyed/.test(scene)) away(700);
    if (scene === "obeyed-first" && look && n.looks === 1) { show(false); await wait(5600); show(true); return lost; }
    await wait(!look && /-long$/.test(scene) ? 900 : 20);
    if (scene === "first-lock" && look && n.looks === 1) { show(false); await wait(2300); show(true); return lost; }
    if (!look || n.looks === 1 || (/^obeyed(-soon)?$/.test(scene) && n.looks === 2)) return lost;
    if (/^obeyed(-soon)?$/.test(scene) && n.looks === 3) { show(false); await wait(scene === "obeyed" ? 5500 : 1700); show(true); return lost; }
    if (scene === "look-long" && n.looks === 2) { show(false); await wait(5500); show(true); return lost; }
    if (/^look-/.test(scene) && n.looks === 2) { away(scene === "look-lock" ? 2300 : 700); await wait(30); return lost; }
    if ((scene === "down" && n.looks === 2) || (scene === "frozen-down" && n.looks < 4)) return lost;
    if (scene === "thrice") { away(300); await wait(30); return lost; }
    return answer();
  } },
});
const t0 = Date.now(), words = [], since = [], watch = setInterval(() => { const s = fns.notifState().said; if (s !== words[words.length - 1]) { words.push(s); since.push(backAt ? Date.now() - backAt : null); } }, 10);   // since: how long back in front as each came
await fns.notifTestTap(); const took = Date.now() - t0; await wait(scene === "thrice" ? 400 : 30); clearInterval(watch);
console.log(JSON.stringify({ scene, setup, device, on, said: fns.notifState().said, words, since, awaited: !!fns.notifWaitNow(), ...n, front, took })); process.exit(0);
