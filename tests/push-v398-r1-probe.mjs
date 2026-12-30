// Run by push-v398-r1.test.js in its own process: v398's check round 1 (24 Dec 2026, two reviewers) on the real page in headless Chrome,
// made-up people only. The browser's push parts and the server stand in through the app's own hooks (fns.pushHooks), as in
// push-v398-probe.mjs, so nothing leaves the computer. Prints one JSON line.
import { runScene } from "./chrome-page.js";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = {
  iphone: { userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1", platform: "iPhone" },
  macSafari: { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15", platform: "MacIntel" },
  windows: { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36", platform: "Win32" },
  android: { userAgent: "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36", platform: "Linux armv8l" },
};
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300); };
  const mid = (sel) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const setUA = (u) => p.send("Emulation.setUserAgentOverride", { userAgent: u.userAgent, platform: u.platform });
  await setUA(UA.iphone);
  const out = {};
  // the stand-ins: a browser that offers push, the question's answer, the worker's push manager, the server's rules and function; __hang: a
  // stand-in that never answers (sub, unsub, drop = push_drop alone, invoke), the device's question left up (question)
  await ev(`window.__perm = "default"; window.__answer = "granted"; window.__log = []; window.__subs = 0; window.__held = null; window.__hang = {}; window.__invokeDelay = 0;
    window.Notification = class { static get permission() { return window.__perm; } static requestPermission() { window.__log.push("ask"); window.__perm = window.__answer; return Promise.resolve(window.__perm); } };
    window.__wrap = (h) => (h ? { endpoint: h.endpoint, toJSON: () => h.toJSON(), unsubscribe: () => h.unsubscribe() } : null);   /* a new object each time, as a browser hands over (check round 3, E1) */
    window.__mkSub = () => { const n = ++window.__subs; return { endpoint: "https://web.push.apple.com/made-up-" + n, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }; }, unsubscribe() { window.__log.push("unsubscribe " + this.endpoint); if (window.__hang.unsub) return new Promise(() => {}); if (window.__held === this) window.__held = null; return Promise.resolve(true); } }; };
    window.__reg = { pushManager: { getSubscription: () => Promise.resolve(window.__wrap(window.__held)), subscribe: (o) => { window.__log.push("subscribe"); const h = window.__hang; if (window.__perm === "default" && !h.question) { window.__log.push("ask"); window.__perm = window.__answer; } if (h.sub) return new Promise(() => {}); if (window.__perm !== "granted") return Promise.reject(Object.assign(new Error("denied"), { name: "NotAllowedError" })); window.__held = window.__held || window.__mkSub(); return Promise.resolve(window.__wrap(window.__held)); } } };
    window.__here = true; window.__invoke = { data: { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0 }, error: null }; window.__rpcErr = null;
    fns.pushHooks.here = () => window.__here; fns.pushHooks.reg = () => (window.__here ? window.__reg : null);
    fns.pushHooks.sb = { auth: { getUser: () => Promise.resolve(window.__userErr ? { data: null, error: window.__userErr } : { data: { user: { id: "u1" } }, error: null }) }, rpc: (name, args) => { window.__log.push("rpc " + name + " " + JSON.stringify(args)); if (window.__hang.rpc || (name === "push_drop" && window.__hang.drop)) return new Promise(() => {}); return Promise.resolve({ data: null, error: window.__rpcErr }); },
      functions: { invoke: (name, o) => { if (o && o.body && o.body.kind === "look") { window.__log.push("look"); return Promise.resolve(window.__look || { data: null, error: { message: "unknown", context: { status: 400 } } }); } window.__log.push("invoke " + name + " " + JSON.stringify(o)); if (window.__hang.invoke) return new Promise(() => {}); const a0 = window.__invoke, a = a0 && a0.data && a0.data.queued && a0.data.id === undefined && !window.__noEcho ? { ...a0, data: { ...a0.data, id: o && o.body && o.body.id } } : a0; return window.__invokeDelay ? new Promise((r) => setTimeout(() => r(a), window.__invokeDelay)) : Promise.resolve(a); } } };
    return true;`);
  const MARK = await ev(`return fns.PUSH_MARK || "fiala.push.saved";`);
  const seed = (email = "coach@example.com") => ev(`__seed({ client: false, view: "clients", c: { trainerPhone: "+1 555 0101" } }); i.set({ view: { name: "clients" }, renderedTraining: null, sessionEmail: ${JSON.stringify(email)} }); fns.render(); await __wait(500); return true;`);
  const toNotif = async () => { await ev(`$("settingsBtn").click(); await __wait(600); window.scrollTo(0, 0); return true;`); await tap("#setNotif"); await sleep(450); };
  const page = () => ev(`const sw = $("notifOn"), s = fns.notifState(); return { open: fns.settingsPage().open || null, checked: sw.getAttribute("aria-checked"), busy: sw.getAttribute("aria-busy"), foot: $("notifFoot").textContent, more: !$("notifMore").hidden, said: $("notifSaid").textContent,
    held: window.__held ? window.__held.endpoint : null, mark: localStorage.getItem(${JSON.stringify(MARK)}), signedIn: i.get().signedIn, login: !$("vLogin").hidden, sub: s.sub ? s.sub.endpoint : null, saved: s.saved, log: window.__log.splice(0) };`);
  const allow = async (email) => { await seed(email); await ev(`window.__perm = "default"; window.__answer = "granted"; window.__hang = {}; window.__held = null; window.__log.splice(0); return true;`); await toNotif(); await tap("#notifOn"); await sleep(500); return page(); };
  const signOut = () => ev(`const t0 = performance.now(); await fns.signOut(); await __wait(300); return { ms: Math.round(performance.now() - t0) };`);
  await ev(`fns.pushWait.ask = 900; fns.pushWait.net = 1500; return true;`);   // the waits shortened (90 s, 20 s in the app)

  // B1: a client's message banner over his Notifications page, Show Conversation, then Back, Back, Back: one step each
  {
    const W = `({ so: __i.fns.settingsPage().open || "", v: __i.get().view.name, title: ((document.querySelector("main > section:not([hidden]) h1") || {}).textContent || "").trim().slice(0, 30) })`;
    const where = async () => { const w = await p.evalJs(W); return (w.so || w.v) + (w.title ? " [" + w.title + "]" : ""); };
    await p.evalJs(`(async () => { __seed({ client: false, view: "clients", c: { trainerPhone: "+1 555 0101" } }); const i = __i;
      const t1 = i.maps.trainings.get("t1"); t1.rows[0].posts = [{ id: "p0", at: new Date(Date.now() - 3600000).toISOString(), by: "client", text: "Is this deep enough?" }];
      i.fns.forceSwipe(true); i.set({ syncedOnce: true, view: { name: "clients" }, sessionEmail: "coach@example.com" }); i.fns.render(); await __wait(250); i.fns.bnNews(); await __wait(100); return true; })()`);
    await p.evalJs(`(async () => { document.getElementById("settingsBtn").click(); await __wait(500); document.getElementById("setNotif").click(); await __wait(700); return true; })()`);
    const at = await where();
    await p.evalJs(`(async () => { const t1 = __i.maps.trainings.get("t1"); t1.rows[0].posts.push({ id: "p" + Date.now(), at: new Date(Date.now() - 2000).toISOString(), by: "client", text: "And this one?" });
      __i.fns.bnNews(); await __wait(400); __i.fns.bnExpand(); await __wait(500); document.getElementById("mbGo").click(); await __wait(900); return true; })()`);
    const conv = await where(), backs = [];
    for (let j = 0; j < 3; j++) { await p.evalJs(`(async () => { const b = document.getElementById("back"); if (b && !b.hidden) b.click(); await __wait(900); return true; })()`); backs.push(await where()); }
    out.banner = { at, conv, backs };
    await ev(`fns.forceSwipe(false); return true;`);
  }

  // A6, B2: a sign-out drops this device on the server, then gives the address up here, a slow server or not
  out.allowA = await allow(); await signOut(); out.signOutA = await page();
  await allow(); await ev(`window.__hang = { drop: true }; return true;`);   // push_drop never answers (a weak signal)
  out.slowMs = (await signOut()).ms; out.signOutB = await page(); await ev(`window.__hang = {}; return true;`);

  // A6 (a), B3: the library cannot sign out ("Couldn't sign out", still signed in): the device keeps its alerts, said again on the server
  await allow();
  await ev(`i.set({ sb: { auth: { signOut: async () => ({ error: Object.assign(new Error("Failed to fetch"), { name: "AuthRetryableFetchError" }) }) } } }); localStorage.setItem("sb-umurkxqswcjmubeucrzw-auth-token", JSON.stringify({ access_token: "made-up" })); return true;`);
  await signOut(); await sleep(400); out.signOutC = await page();
  await ev(`for (const b of document.querySelectorAll("button")) { if (b.getClientRects().length && b.textContent.trim() === "OK") { b.click(); break; } } await __wait(400); i.set({ sb: null }); localStorage.removeItem("sb-umurkxqswcjmubeucrzw-auth-token"); return true;`);
  await ev(`fns.showNotif(); await __wait(400); return true;`); out.afterC = await page();

  // B4: a test on its way (the server slow), Sign out, the next account allows alerts and sends its own: its answer, never the last one's
  await allow(); await ev(`window.__hang = { invoke: true }; fns.pushWait.net = 6000; return true;`);   // the first test's wait outlasts the next account's own test
  await tap("#notifTest"); await sleep(150); out.d0 = await page();
  await signOut(); await ev(`window.__hang = {}; return true;`);
  out.dNext = await allow("other-coach@example.com");
  await tap("#notifTest"); await sleep(400); out.dTest = await page();
  await sleep(3500); out.dLater = await page(); await ev(`fns.pushWait.net = 1500; return true;`);   // past the first test's wait (6 s here): its "Couldn't send" never comes to this page

  // B5: a device that holds another account's address (a session that ended elsewhere, the app closed): the next sign-in gives it up, never saves it as its own
  await seed("mia@example.com");
  await ev(`window.__held = window.__mkSub(); window.__perm = "granted"; localStorage.setItem(${JSON.stringify(MARK)}, JSON.stringify({ ep: window.__held.endpoint, who: "coach@example.com", saved: true })); window.__log.splice(0); await fns.notifLook(); await __wait(200); return true;`);
  out.otherLook = await page();
  // and the session ended elsewhere while the app runs (the library's SIGNED_OUT: boot's branch calls pushGone): given up at once, nothing kept
  await seed("coach@example.com"); await ev(`window.__held = window.__mkSub(); window.__perm = "granted"; localStorage.setItem(${JSON.stringify(MARK)}, JSON.stringify({ ep: window.__held.endpoint, who: "coach@example.com", saved: true })); await fns.notifLook(); await __wait(200); window.__log.splice(0); return true;`);
  out.goneBefore = await ev(`return { gen: fns.notifState().gen, sub: !!fns.notifState().sub };`);
  await ev(`if (fns.pushGone) await fns.pushGone(); await __wait(100); return true;`);
  out.gone = await page(); out.goneAfter = await ev(`return { gen: fns.notifState().gen };`);

  // B8: the switch goes on as it is tapped, and after Off a new On goes at once, the server's drop still on its way
  await seed(); await ev(`window.__perm = "default"; window.__held = null; window.__invokeDelay = 0; window.__log.splice(0); return true;`); await toNotif();
  await ev(`window.__hang = { question: true, sub: true }; return true;`);
  await tap("#notifOn"); await sleep(100); out.turning = await page();   // the question up: on, busy
  await ev(`window.__hang = {}; window.__perm = "default"; return true;`); await sleep(1300);
  await ev(`fns.pushWait.max = 600; return true;`); await sleep(900); out.questionGone = await page(); await ev(`fns.pushWait.max = 120000; return true;`);   // a question that never shows: free within PUSH_WAIT.max (here 0.6 s)
  await tap("#notifOn"); await sleep(500); out.onAgain = await page();
  await ev(`window.__hang = { drop: true }; return true;`);
  await tap("#notifOn"); await sleep(150); out.offNow = await page();
  await tap("#notifOn"); await sleep(250); out.onAfterOff = await page();   // the drop still out: the device subscribes at once
  await sleep(1800); out.onSaved = await page(); await ev(`window.__hang = {}; return true;`);   // the drop's wait over (1.5 s here): saved

  // B9: a test left mid-way (Back), the page opened again: still "Sending…", then its answer
  await ev(`window.__invokeDelay = 3500; fns.pushWait.net = 8000; return true;`);
  await tap("#notifTest"); await sleep(150); await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(400);
  out.midway = await page(); await tap("#notifTest"); await sleep(200); out.midwayTap = await page();   // a tap meanwhile sends no second test
  await sleep(2600); out.midwayLater = await page(); await ev(`window.__invokeDelay = 0; fns.pushWait.net = 1500; return true;`);

  // the test's answers (check round 1, A1, A4, the function's own 401 or the gateway's, a device the server no longer has)
  const answer = async (inv) => { await ev(`window.__invoke = ${inv}; return true;`); await sleep(1100); await tap("#notifTest"); await sleep(400); return (await page()).said; };
  out.answers = {
    soon: await answer(`{ data: null, error: { message: "too soon", context: { status: 429 } } }`),
    ours401: await answer(`{ data: null, error: { message: "x", context: { status: 401, json: () => Promise.resolve({ error: "not signed in" }) } } }`),
    gate401: await answer(`{ data: null, error: { message: "x", context: { status: 401, json: () => Promise.resolve({ code: 401, message: "Invalid JWT" }) } } }`),
    notSetUp: await answer(`{ data: null, error: { message: "x", context: { status: 503, json: () => Promise.resolve({ error: "not set up" }) } } }`),
    notHere: await answer(`{ data: { devices: 2, here: false, sent: 0, gone: 0, failed: 0, refused: 0 }, error: null }`),
    refused: await answer(`{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 1, refused: 1 }, error: null }`),
    failed: await answer(`{ data: { devices: 1, here: true, sent: 0, gone: 0, failed: 1, refused: 0 }, error: null }`),
    sent: await answer(`{ data: { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0 }, error: null }`),
  };

  // B10: saved on an earlier open, this open with no signal: no "Not saved" words
  await ev(`window.__rpcErr = { message: "Load failed" }; i.set({ sessionEmail: "coach@example.com" }); return true;`);
  await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(500); out.offline = await page(); await ev(`window.__rpcErr = null; return true;`);

  // B7: on a computer the test's words say nothing of tapping or locking
  await p.send("Emulation.setTouchEmulationEnabled", { enabled: false, maxTouchPoints: 1 });
  out.words = {};
  for (const [k, u] of [["mac", UA.macSafari], ["windows", UA.windows], ["android", UA.android], ["iphone", UA.iphone]]) {
    if (k === "android") await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await setUA(u); out.words[k] = await ev(`window.__perm = "granted"; fns.showNotif(); await __wait(300); return { dev: fns.devWord(), said: $("notifSaid").textContent };`);
  }
  return out;
}, { width: 402, height: 812, scale: 2, dark: false, mobile: true, touch: true });
