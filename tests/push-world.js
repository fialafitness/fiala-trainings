// What the tests of the phone alerts share (alerts.test.js, the coach's own; alerts-hers.test.js, the clients'): a made-up project (its key pair, a database
// and push services that only write down what they are asked), a device's own side of an alert, and the worker (sw.js) on its own.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as fn from "../supabase/functions/push/index.ts";
const read = (f) => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", f), "utf8"), clone = (o) => JSON.parse(JSON.stringify(o));

// ---------- a made-up project: its key pair, the devices (RFC 8291's example keys stand in for a phone's), a stand-in network ----------
export const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), SECRET = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, PUB = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
export const env = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: SECRET, VAPID_PUBLIC_KEY: PUB, PUSH_WAIT_MS: "300" })[k];
export const UA = { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" }, UA_PRIVATE = "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94";
const uaKeys = await (async () => { const pub = fn.unb64u(UA.p256dh), alg = { name: "ECDH", namedCurve: "P-256" }; return crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: UA_PRIVATE, x: fn.b64u(pub.slice(1, 33)), y: fn.b64u(pub.slice(33, 65)), ext: true }, alg, true, ["deriveBits"]); })();
export async function unlock(body) {                                        // a device's own side of RFC 8291: what its browser does to read an alert
  const salt = body.slice(0, 16), n = body[20], asPub = body.slice(21, 21 + n), sealed = body.slice(21 + n), e = new TextEncoder();
  const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), d));
  const cat = (...p) => { const o = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
  const asKey = await crypto.subtle.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []), ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, uaKeys, 256));
  const ikm = await hmac(await hmac(fn.unb64u(UA.auth), ecdh), cat(e.encode("WebPush: info\0"), fn.unb64u(UA.p256dh), asPub, Uint8Array.of(1))), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(e.encode("Content-Encoding: aes128gcm\0"), Uint8Array.of(1)))).slice(0, 16), nonce = (await hmac(prk, cat(e.encode("Content-Encoding: nonce\0"), Uint8Array.of(1)))).slice(0, 12);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), sealed));
  return JSON.parse(new TextDecoder().decode(plain.slice(0, -1)));
}
export const PHONE = "https://web.push.apple.com/phone-1", MAC = "https://web.push.apple.com/mac-2", CHROME = "https://fcm.googleapis.com/fcm/send/chrome-3";
export const dev = (endpoint) => ({ endpoint, ...UA }), KEY = "0123456789abcdef".repeat(4);
export const ask = (body = { kind: "deliver", key: KEY }, headers = { apikey: "pk" }) => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
export const silent = (o) => new Promise((_, no) => { const t = setTimeout(() => {}, 60000); o.signal.addEventListener("abort", () => { clearTimeout(t); no(o.signal.reason); }); });   // never answers, until its asker gives up (the timer: Node ends a run that waits on nothing but such a signal)
// the database and the push services: what was asked of each, in order; `answer(url)` a push service's status (201 when it says none). rules 2: a database
// with the clients' alerts, whose push_take2 gives each alert its own addresses (here every device's, unless the alert says others) and how long it is
// worth showing; 1: one from before them, which has push_take alone
export function net({ alerts = [], devices = [dev(PHONE)], take = 200, done = 204, answer = () => 201, rules = 2 } = {}) {
  const log = { rpc: [], sent: [] };
  log.net = async (url, o) => {
    if (url.startsWith("https://proj.example.co/rest/v1/rpc/")) {
      const name = url.split("/").pop(); log.rpc.push({ name, headers: o.headers, args: JSON.parse(o.body), redirect: o.redirect });
      if (name === "push_take2" && rules < 2) return new Response(JSON.stringify({ code: "PGRST202" }), { status: 404 });
      if (name === "push_take2" && take === 200) return new Response(JSON.stringify({ alerts: alerts.map((a) => ({ to: devices.map((d) => d.endpoint), ttl: 86400, ...a })), devices }), { status: 200 });
      if (name === "push_take" || name === "push_take2") return take === 200 ? new Response(JSON.stringify({ alerts, devices }), { status: 200 }) : new Response(JSON.stringify({ code: "P0001", message: "not allowed" }), { status: take });
      return new Response(null, { status: done });
    }
    const st = answer(url, log.sent.filter((s) => s.url === url).length); log.sent.push({ url, o, message: await unlock(o.body) });
    if (st === "silent") return silent(o); if (st === "cut") throw new TypeError("fetch failed");
    return typeof st === "object" ? new Response(JSON.stringify(st.body), { status: st.status }) : new Response("", { status: st });
  };
  log.said = () => log.rpc.find((c) => c.name === "push_done"); return log;
}
export async function quietly(f) {                                          // the function's own lines, kept rather than printed
  const lines = [], e = console.error, l = console.log; console.error = (...a) => lines.push(a.join(" ")); console.log = (...a) => lines.push(a.join(" "));
  try { return { out: await f(), lines }; } finally { console.error = e; console.log = l; }
}
// ---------- the worker (sw.js), on its own ----------
// open: how long the browser's store takes to open (ms, or "never"), or a function that says so each time
// now: the moment (ms) the phone's own clock shows (w.now moves it); none, this Mac's; ua: what the browser says it is; badge: a browser that shows a number on
// the app's icon (true, or a function called with each); icon: what the page last said of it ("/icon" in the pointer cache; null, nothing)
export function worker({ clock = "", open: slow = null, now = null, ua = null, badge = false, icon = null } = {}) {
  const src = read("sw.js"), listeners = {}, w = { shown: [], puts: [], order: [], wins: [], opened: [], refuse: false, now, icon: icon && clone(icon), badges: [] };
  const nav = { ...(ua === null ? {} : { userAgent: ua }), ...(badge ? { setAppBadge: async (n) => { w.badges.push(n); w.order.push("number " + n); if (typeof badge === "function") await badge(n); } } : {}) };
  const win = (url) => ({ url, postMessage: (m) => { w.order.push("told " + url); (w.told = w.told || []).push(m); }, focus: async () => { if (w.refuse) throw new TypeError("WindowClient focus failed"); w.order.push("focus " + url); } });
  const self = { location: { href: "https://app.fialafitness.com/sw.js" }, ...(ua === null && !badge ? {} : { navigator: nav }), addEventListener: (t, f) => { listeners[t] = f; }, registration: { scope: "https://app.fialafitness.com/", showNotification: async (title, o) => { w.shown.push({ title, ...o, ms: Date.now() - w.t0 }); w.order.push("shown"); } }, clients: { matchAll: async () => w.wins.map(win), openWindow: async (u) => { w.order.push("open " + u); } } };
  const cache = { match: async (k) => k === "/icon" ? (w.icon ? new Response(JSON.stringify(w.icon)) : undefined) : (k === "/clock" && clock !== null ? (clock === "never" ? new Promise(() => {}) : clock ? new Response(clock) : undefined) : undefined), put: async (k, res) => { const v = JSON.parse(await res.text()); if (k === "/icon") { w.icon = v; return; } w.puts.push({ k, v }); w.order.push("noted"); }, delete: async () => true, keys: async () => [] };
  const Clock = now == null ? Date : class extends Date { constructor(...a) { super(...(a.length ? a : [w.now])); } static now() { return w.now; } };
  new Function("self", "caches", "fetch", "Request", "Response", "URL", "setTimeout", "Date", src)(self, { open: async () => { const s = typeof slow === "function" ? slow() : slow; return s ? new Promise((r) => { if (s !== "never") setTimeout(() => r(cache), s); }) : cache; }, keys: async () => [], match: async () => null, delete: async () => true }, async () => new Response(""), Request, Response, URL, setTimeout, Clock);
  const fire = async (type, ev) => { const wait = []; w.t0 = Date.now(); listeners[type]({ ...ev, waitUntil: (p) => wait.push(p) }); await Promise.all(wait); };
  w.push = (d) => fire("push", { data: { json: () => clone(d) } }); w.tap = (d) => fire("notificationclick", { notification: { data: clone(d), close: () => { w.order.push("closed"); } } }); return w;
}
