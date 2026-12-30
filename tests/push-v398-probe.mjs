// Run by push-v398.test.js in its own process: the real page (index.html, its CSS, the real app code) in headless Chrome at the owner's
// iPhone's home-screen size (402 x 812), made-up people only, real touches where a finger would go. The browser's push parts and the
// server stand in through the app's own hooks (fns.pushHooks: what the browser offers, the worker's registration, the server's rules and
// function), so nothing leaves the computer. Prints one JSON line. SHOTS=<folder> also saves pictures of the pages.
import { runScene } from "./chrome-page.js";
import { writeFileSync, mkdirSync } from "node:fs";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.SHOTS || "";
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1";
await runScene(async (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(300); };
  const mid = (sel) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const shot = async (name) => { if (!SHOTS) return; await sleep(300); const r = await p.send("Page.captureScreenshot", { format: "png" }); writeFileSync(SHOTS + "/" + name + ".png", Buffer.from(r.result.data, "base64")); };
  await p.send("Emulation.setUserAgentOverride", { userAgent: IPHONE, platform: "iPhone" });
  const out = {};
  // the stand-ins: a browser that offers push (or not), the question's answer, the worker's registration with its push manager, the server
  await ev(`window.__perm = "default"; window.__answer = "granted"; window.__log = []; window.__subs = 0;
    window.Notification = class { static get permission() { return window.__perm; } static requestPermission() { window.__log.push("ask"); window.__perm = window.__answer; return Promise.resolve(window.__perm); } };
    const mkSub = () => { const n = ++window.__subs; return { endpoint: "https://web.push.apple.com/made-up-" + n, toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }; }, unsubscribe() { window.__log.push("unsubscribe " + this.endpoint); if (window.__hang.unsub) return new Promise((r) => setTimeout(() => { window.__held = null; r(true); }, 1500)); window.__held = null; return Promise.resolve(true); }   /* slow, past the page's own wait, then done (round 9, S4: an address still being given up is never taken back) */ }; };
    window.__wrap = (h) => (h ? { endpoint: h.endpoint, toJSON: () => h.toJSON(), unsubscribe: () => h.unsubscribe() } : null);   /* a new object each time, as a browser hands over (check round 3, E1) */
    window.__held = null; window.__hang = {};   /* __hang: a stand-in that never answers (sub, unsub, rpc, invoke), or the device's question left up (question) */
    window.__reg = { pushManager: { getSubscription: () => Promise.resolve(window.__wrap(window.__held)), subscribe: (o) => { window.__log.push("subscribe " + (o && o.userVisibleOnly) + " " + (o && o.applicationServerKey && o.applicationServerKey.length)); const h = window.__hang; if (window.__perm === "default" && !h.question) { window.__log.push("ask"); window.__perm = window.__answer; } if (h.sub) return new Promise(() => {}); if (window.__perm !== "granted") return Promise.reject(Object.assign(new Error("denied"), { name: "NotAllowedError" })); window.__held = window.__held || mkSub(); return Promise.resolve(window.__wrap(window.__held)); } } };
    window.__here = true; window.__invoke = { data: { devices: 1, sent: 1, gone: 0, failed: 0 }, error: null }; window.__rpcErr = null;
    fns.pushHooks.here = () => window.__here; fns.pushHooks.reg = () => (window.__here ? window.__reg : null);
    fns.pushHooks.sb = { auth: { getUser: () => Promise.resolve(window.__userErr ? { data: null, error: window.__userErr } : { data: { user: { id: "u1" } }, error: null }) }, rpc: (name, args) => { window.__log.push("rpc " + name + " " + JSON.stringify(args)); if (window.__hang.rpc) return new Promise(() => {}); return Promise.resolve({ data: null, error: window.__rpcErr }); }, functions: { invoke: (name, o) => { if (o && o.body && o.body.kind === "look") { window.__log.push("look"); return Promise.resolve(window.__look || { data: null, error: { message: "unknown", context: { status: 400 } } }); } window.__log.push("invoke " + name + " " + JSON.stringify(o)); if (window.__hang.invoke) return new Promise(() => {}); return Promise.resolve(window.__invoke && window.__invoke.data && window.__invoke.data.queued && window.__invoke.data.id === undefined ? { ...window.__invoke, data: { ...window.__invoke.data, id: o && o.body && o.body.id } } : window.__invoke); } } };
    return true;`);
  const seed = (client) => ev(`__seed({ client: ${client}, view: "training", c: { trainerPhone: "+1 555 0101" } });
    i.set({ view: ${client} ? { name: "training", id: "t1" } : { name: "clients" }, renderedTraining: null }); fns.render(); await __wait(500); return true;`);
  const toSettings = () => ev(`$("settingsBtn").click(); await __wait(600); window.scrollTo(0, 0); return !$("vSettings").hidden;`);
  const rows = () => ev(`return [...$("vSettings").querySelectorAll("ul.settings-list")].filter((ul) => ul.getClientRects().length).map((ul) => [...ul.children].filter((li) => li.getClientRects().length).map((li) => (li.querySelector("span") || li).textContent.trim()));`);
  const page = () => ev(`const sw = $("notifOn"); return { open: fns.settingsPage().open || null, shown: !$("vNotif").hidden, title: $("vNotif").querySelector("h1").textContent, back: $("backLabel").textContent,
    checked: sw.getAttribute("aria-checked"), disabled: sw.getAttribute("aria-disabled"), busy: sw.getAttribute("aria-busy"), foot: $("notifFoot").textContent, more: !$("notifMore").hidden, said: $("notifSaid").textContent, log: window.__log.splice(0) };`);
  // his Settings: the row on a card of its own, right under My number and Email
  await seed(false); await toSettings(); out.hisCards = await rows(); await shot("01-his-settings");
  // the page, first time: nothing allowed yet
  await tap("#setNotif"); await sleep(400); out.first = await page(); await shot("02-his-page-off");
  // Allow Notifications: the question (Allow), the address saved
  await tap("#notifOn"); await sleep(500); out.allowed = await page(); await shot("03-his-page-on");
  // Send a Test Alert
  await tap("#notifTest"); await sleep(500); out.sent = await page(); await shot("04-his-test-sent");
  await ev(`window.__invoke = { data: null, error: { message: "not found", context: { status: 404 } } }; return true;`);
  await sleep(1100); await tap("#notifTest"); await sleep(500); out.notSetUp = await page();
  await ev(`window.__invoke = { data: { devices: 0, sent: 0, gone: 0, failed: 0 }, error: null }; return true;`);
  await tap("#notifTest"); await sleep(500); out.noDevice = await page();
  await ev(`window.__invoke = { data: { devices: 1, sent: 0, gone: 1, failed: 0 }, error: null }; return true;`);
  await tap("#notifTest"); await sleep(500); out.gone = await page();
  // Back to Settings, and in again: it knows the address this device holds
  await tap("#back"); await sleep(500); out.backTo = await ev(`return { settings: !$("vSettings").hidden, open: fns.settingsPage().open || null };`);
  await tap("#setNotif"); await sleep(500); out.again = await page();
  // turned off: given up here and dropped on the server
  await tap("#notifOn"); await sleep(500); out.off = await page();
  // the question answered Don't Allow
  await ev(`window.__perm = "default"; window.__answer = "denied"; return true;`);
  await tap("#notifOn"); await sleep(500); out.denied = await page(); await shot("05-his-page-denied");
  // allowed, but the server's rules not installed yet (PGRST202)
  await ev(`window.__perm = "granted"; window.__rpcErr = { code: "PGRST202", message: "Could not find the function" }; return true;`);
  await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(400);
  await tap("#notifOn"); await sleep(500); out.noRule = await page(); await ev(`window.__rpcErr = null; return true;`);
  // a push service the server does not take (push_ok's 'bad address'): never saved however often it tries, so given up here too
  await tap("#notifOn"); await sleep(500); await ev(`window.__log.splice(0); window.__rpcErr = { code: "P0001", message: "bad address" }; return true;`);
  await tap("#notifOn"); await sleep(500); out.badHost = await page(); await ev(`window.__rpcErr = null; return true;`);
  // no wait without an end (v386's rule): on the iOS 27.2 simulator WebKit's push service never starts and subscribe never answered (measured
  // 24 Dec 2026); the waits shortened to 0.9 s here (90 s once the question is answered, 20 s for the server, in the app)
  out.waits = await ev(`return fns.pushWait ? { ...fns.pushWait } : null;`);
  await ev(`if (fns.pushWait) { fns.pushWait.ask = 900; fns.pushWait.net = 900; } window.__held = null; window.__perm = "default"; window.__answer = "granted"; window.__hang = { sub: true, question: true }; return true;`);
  await tap("#notifOn"); await sleep(1500); out.questionUp = await page();                              // the question still up: no end to the wait (he may take his time)
  await ev(`window.__perm = "granted"; return true;`); await sleep(1800); out.questionAnswered = await page();   // answered Allow, the push service silent
  await ev(`window.__hang = { sub: true }; return true;`);
  await tap("#notifOn"); await sleep(100); out.hangAsking = await page(); await sleep(1800); out.hangAsk = await page();   // allowed before (off and on again), silent
  await ev(`window.__hang = {}; return true;`);
  await tap("#notifOn"); await sleep(500); out.hangAgain = await page();                               // the push service back: on
  await ev(`window.__hang = { unsub: true }; return true;`);
  await tap("#notifOn"); await sleep(100); out.offHanging = await page(); await sleep(1800); out.offHung = await page();   // off, the push service silent
  await ev(`window.__hang = { rpc: true }; return true;`);
  await tap("#notifOn"); await sleep(1800); out.saveHung = await page();                               // on, the server silent as the address is saved
  await ev(`window.__hang = { invoke: true }; return true;`);
  await tap("#notifTest"); await sleep(100); out.testHanging = await page(); await sleep(1800); out.testHung = await page();   // the test, the server silent
  await ev(`window.__hang = {}; window.__invoke = { data: { devices: 1, sent: 1, gone: 0, failed: 0 }, error: null }; return true;`);
  await tap("#notifTest"); await sleep(500); out.testAfter = await page();
  await ev(`if (fns.pushWait) { fns.pushWait.ask = 90000; fns.pushWait.net = 20000; } return true;`);
  // a Safari tab on an iPhone (no push there): the Home Screen words, the switch shut
  await ev(`window.__here = false; window.__held = null; return true;`);
  await tap("#back"); await sleep(400); await tap("#setNotif"); await sleep(500); out.tab = await page(); await shot("06-his-page-safari-tab");
  await ev(`window.__here = true; window.__perm = "default"; window.__answer = "granted"; return true;`);
  // a double tap on the Settings row: its second lands on nothing on the page (phone alerts, step 2: one of his switches comes under the finger there, where the test row had)
  await tap("#back"); await sleep(400);
  await ev(`window.__held = { endpoint: "https://web.push.apple.com/made-up-held", toJSON() { return { endpoint: this.endpoint, keys: { p256dh: "B" + "x".repeat(86), auth: "a".repeat(22) } }; }, unsubscribe() { return Promise.resolve(true); } }; window.__perm = "granted";
    localStorage.setItem(fns.PUSH_MARK || "fiala.push.saved", JSON.stringify({ ep: "https://web.push.apple.com/made-up-held", who: String(i.get().sessionEmail || "").toLowerCase(), saved: true })); return true;`);   /* this sign-in's own address (check round 1: another's is given up) */
  await tap("#setNotif"); await sleep(700);
  const sws = await ev(`return [...document.querySelectorAll("#notifKinds button[data-alert]")].map((b) => { const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y0: r.top, y1: r.bottom }; });`);
  await tap("#back"); await sleep(400);
  const at = await mid("#setNotif"), row = await ev(`const r = $("setNotif").getBoundingClientRect(); return { y0: r.top, y1: r.bottom };`);
  for (const w of sws) { const a = Math.max(w.y0, row.y0), b = Math.min(w.y1, row.y1); if (b - a > 8) { at.x = w.x; at.y = (a + b) / 2; break; } }
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: at.x, y: at.y, id: 1 }] }); await sleep(30); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(120);
  await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: at.x, y: at.y, id: 2 }] }); await sleep(30); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(700);
  out.doubleTap = await page();
  out.underFinger = await ev(`const el = document.elementFromPoint(${at.x}, ${at.y}), b = el && el.closest("button[data-alert]"); return b ? b.dataset.alert : el ? el.id || el.tagName : null;`);
  // his switches (phone alerts, step 2): all on, as none was ever touched; a finger's tap turns the one under it off, the next on again
  const kinds = () => ev(`return { shown: Object.fromEntries([...document.querySelectorAll("#notifKinds button[data-alert]")].map((b) => [b.dataset.alert, b.getAttribute("aria-checked")])), kept: ((fns.alertsOf && fns.alertsOf()) || null) };`);
  const press = async () => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: at.x, y: at.y, id: 3 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); };
  out.kinds = await kinds(); await sleep(700); await press(); out.kindOff = await kinds(); await shot("07-his-page-switches"); await press(); out.kindOn = await kinds();
  // a reload on the page lands back on it
  await p.send("Page.reload", {}); for (let k = 0; k < 100 && !(await p.evalJs("document.readyState === 'complete'").catch(() => false)); k++) await sleep(100);
  await p.evalJs("(async () => { const m = await import('/app/main.js?v=" + p.release + "'); window.__i = m.internals(); return true; })()");
  for (let k = 0; k < 100 && !(await p.evalJs("!!(window.__i && window.__i.get().backend)")); k++) await sleep(50); await sleep(400);
  const { PAGE_HELPERS } = await import("./chrome-page.js"); await p.evalJs(PAGE_HELPERS);
  await ev(`i.set({ signedIn: true, clientMode: false, myClientId: null }); document.body.classList.remove("client"); fns.render(); await __wait(600); return true;`);   /* signed in as the coach again: the page kept for the reload comes back at the first paint */
  out.reload = await ev(`return { open: fns.settingsPage().open || null, shown: !$("vNotif").hidden };`);
  // her app: no Notifications row yet (step 1 is his)
  await seed(true); await toSettings(); out.herCards = await rows();
  out.herOpen = await ev(`return fns.showNotif();`);
  return out;
}, { width: 402, height: 812, scale: 3, dark: false, mobile: true, touch: true });
