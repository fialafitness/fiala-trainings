// v398, phone alerts' step 1 (the owner's asks of 21-23 Dec 2026, "Can my app actually have alerts? Even if the app is not open client
// would get a notification?", the Notifications pages agreed in pictures (.claude/mockups/alerts-settings/), then "Yes" to step 1: his
// Notifications page with Allow Notifications and one test alert to his iPhone). Web Push: each device that allows alerts keeps a push
// address on the server (supabase/push.sql, checked on PGlite: checks-v316/tools/pg/push.mjs, 39 checks); the push function
// (supabase/functions/push) locks each alert for its device (RFC 8291) and signs it with the app's key (RFC 8292); the worker shows it.
// What only a browser shows (the row, the page, the switch's states, the test's words, Back, a reload, a double tap) is in
// push-v398-probe.mjs. Checked end to end on 23 Dec 2026 through Google's real push service (a scratch tool, not here): subscribed,
// sent, 201, shown and unlocked in a fresh headless Chrome in 0.8 s.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import * as fn from "../supabase/functions/push/index.ts";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

// RFC 8291, section 5: the worked example's keys, salt and message, and the very bytes it must make
const RFC = { plaintext: "When I grow up, I want to be a watermelon", asPublic: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8", asPrivate: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw",
  uaPublic: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", uaPrivate: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94", salt: "DGv6ra1nlYgDCS1FRnbzlw", auth: "BTBZMqHH6r4Tts7J_aSIgg",
  body: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN" };
const ecdhPair = async (pubB64, privB64) => { const pub = fn.unb64u(pubB64); return { publicKey: await crypto.subtle.importKey("raw", pub, { name: "ECDH", namedCurve: "P-256" }, true, []), privateKey: await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: privB64, x: fn.b64u(pub.slice(1, 33)), y: fn.b64u(pub.slice(33, 65)), ext: true }, { name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) }; };

// a device's own side of RFC 8291: what its browser does to read an alert (to read back what encrypt() makes with a fresh key and salt)
async function unlock(body, ua, authSecret) {
  const salt = body.slice(0, 16), idlen = body[20], asPub = body.slice(21, 21 + idlen), sealed = body.slice(21 + idlen);
  const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), d));
  const e = new TextEncoder(), cat = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
  const asKey = await crypto.subtle.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, ua.privateKey, 256));
  const uaPub = new Uint8Array(await crypto.subtle.exportKey("raw", ua.publicKey));
  const ikm = await hmac(await hmac(authSecret, ecdh), cat(e.encode("WebPush: info\0"), uaPub, asPub, Uint8Array.of(1)));
  const prk = await hmac(salt, ikm), cek = (await hmac(prk, cat(e.encode("Content-Encoding: aes128gcm\0"), Uint8Array.of(1)))).slice(0, 16), nonce = (await hmac(prk, cat(e.encode("Content-Encoding: nonce\0"), Uint8Array.of(1)))).slice(0, 12);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), sealed));
  assert.strictEqual(plain[plain.length - 1], 2, "the last record's delimiter");
  return new TextDecoder().decode(plain.slice(0, -1));
}

test("the alert's lock is RFC 8291's: the RFC's own worked example comes out byte for byte", async () => {
  const out = await fn.encrypt(RFC.plaintext, RFC.uaPublic, RFC.auth, { keys: await ecdhPair(RFC.asPublic, RFC.asPrivate), salt: fn.unb64u(RFC.salt) });
  assert.strictEqual(fn.b64u(out), RFC.body);
});

test("each alert gets a fresh key and salt, and the device reads it back with its own key and secret", async () => {
  const ua = await ecdhPair(RFC.uaPublic, RFC.uaPrivate), msg = JSON.stringify(fn.TEST);
  const a = await fn.encrypt(msg, RFC.uaPublic, RFC.auth), b = await fn.encrypt(msg, RFC.uaPublic, RFC.auth);
  assert.notStrictEqual(fn.b64u(a), fn.b64u(b), "never the same bytes twice");
  assert.strictEqual(a.length, 86 + msg.length + 1 + 16, "the header (salt, record size 4096, the key), the message, its delimiter, the tag");
  assert.strictEqual(new DataView(a.buffer).getUint32(16), 4096);
  assert.strictEqual(await unlock(a, ua, fn.unb64u(RFC.auth)), msg);
  for (const [p, s] of [["short", RFC.auth], [RFC.uaPublic, "c2hvcnQ"], ["", ""]]) await assert.rejects(() => fn.encrypt("x", p, s), /bad keys/);
});

test("the app's signature is RFC 8292's: an ES256 token for the push service's origin, 12 hours, the app as its sender, checked with the public key", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey)), d = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, now = Date.parse("2026-12-23T20:00:00Z");
  const h = await fn.vapid("https://web.push.apple.com/QGxP0pZ2abc", d, now, pub);
  const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(h); assert.ok(m, h);
  assert.deepStrictEqual(JSON.parse(new TextDecoder().decode(fn.unb64u(m[1]))), { typ: "JWT", alg: "ES256" });
  assert.deepStrictEqual(JSON.parse(new TextDecoder().decode(fn.unb64u(m[2]))), { aud: "https://web.push.apple.com", exp: now / 1000 + 43200, sub: "https://app.fialafitness.com" });
  assert.strictEqual(m[4], pub);
  assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, pair.publicKey, fn.unb64u(m[3]), new TextEncoder().encode(m[1] + "." + m[2])), "the signature holds");
});

test("one key: the app's public key is the push function's, and the private half is in neither file nor anywhere in the repo", () => {
  const main = read("app/main.js"), key = /const PUSH_KEY = "([\w-]+)"/.exec(main);
  assert.ok(key && key[1] === fn.PUBLIC_KEY, "main.js's PUSH_KEY is the function's PUBLIC_KEY");
  assert.strictEqual(fn.unb64u(fn.PUBLIC_KEY).length, 65);
  const fnSrc = read("supabase/functions/push/index.ts");
  assert.ok(/env\("VAPID_PRIVATE_KEY"\)/.test(fnSrc), "the function reads its secret from Supabase's own secrets");
  const files = execFileSync("git", ["-C", root, "ls-files"], { encoding: "utf8" }).split("\n").filter(Boolean);
  assert.ok(!files.some((f) => /key|secret|vapid/i.test(path.basename(f)) && !/^tests\//.test(f) && !/\.(js|ts|md|html)$/.test(f)), "no key file in the repo");
});

test("the push services: only Apple's, Google's, Mozilla's and Microsoft's, the same rule in the function and in push.sql", () => {
  for (const ok of ["https://web.push.apple.com/QGxP0pZ2abc-def_123", "https://api.push.apple.com/round7-p3", "https://fcm.googleapis.com/fcm/send/eAbC:APA91bH-x_y", "https://updates.push.services.mozilla.com/wpush/v2/gAAAA", "https://wns2-par02p.notify.windows.com/w/?token=BQYAAA%3d%3d"]) assert.ok(fn.HOSTS.test(ok), ok);
  for (const bad of ["https://evil.example.com/push", "http://web.push.apple.com/abc", "https://web.push.apple.com.evil.com/abc", "https://evilpush.apple.com/abc", "https://a.b.push.apple.com/x", "https://web.push.apple.com/a b", "https://web.push.apple.com/", "https://127.0.0.1/x", "javascript:alert(1)"]) assert.ok(!fn.HOSTS.test(bad), bad);
  const sql = read("supabase/push.sql"), sqlRe = /p_endpoint ~ '(\^https:[^']+)'/.exec(sql)[1];
  assert.strictEqual(sqlRe.replace(/\\\./g, ".").replace(/\\/g, ""), fn.HOSTS.source.replace(/\\\./g, ".").replace(/\\/g, ""), "the two rules say the same");
});

test("the push function: refuses what it should, reads the sign-in's own devices with its own token, sends the test to the device that asked, drops a gone address", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), d = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
  const env = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub })[k];   // a made-up pair: the refusals below come after the secret's whole check (check round 16, AG1)
  const req = (method, body, headers = { authorization: "Bearer tok", apikey: "pk" }) => new Request("https://proj.example.co/functions/v1/push", { method, headers: { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const T = (endpoint) => ({ kind: "test", endpoint });
  const pre = await fn.handle(new Request("https://x/", { method: "OPTIONS" }), env, () => { throw new Error("no call"); });
  assert.strictEqual(pre.status, 200); assert.strictEqual(pre.headers.get("access-control-allow-origin"), "*"); assert.ok(/authorization/.test(pre.headers.get("access-control-allow-headers")));
  const errs = [], was = console.error; console.error = (...a) => errs.push(a.join(" "));
  try {
    assert.strictEqual((await fn.handle(new Request("https://x/", { method: "GET" }), env)).status, 405);
    assert.strictEqual((await fn.handle(req("POST", T("https://web.push.apple.com/ok-1")), () => undefined)).status, 503, "no secret set: not set up");
    assert.strictEqual((await fn.handle(req("POST", T("https://web.push.apple.com/ok-1"), { apikey: "pk" }), env)).status, 401, "no sign-in");
    assert.strictEqual((await fn.handle(req("POST", { kind: "other", endpoint: "https://web.push.apple.com/ok-1" }), env)).status, 400);
    for (const bad of [{ kind: "test" }, T(""), T(null), T(["https://web.push.apple.com/ok-1"])]) assert.strictEqual((await fn.handle(req("POST", bad), env, () => { throw new Error("no call"); })).status, 400, "check round 2, C1: the device that asks names itself: " + JSON.stringify(bad));
  } finally { console.error = was; }
  const env2 = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub })[k];
  assert.strictEqual((await fn.handle(req("POST", T("https://web.push.apple.com/ok-1")), env2, async () => new Response("", { status: 401 }))).status, 401, "a token the server refuses");
  // three devices of his: one the push service takes, one it says is gone, one at an address no push service has (never sent to)
  const subs = [{ endpoint: "https://web.push.apple.com/ok-1", p256dh: RFC.uaPublic, auth: RFC.auth }, { endpoint: "https://fcm.googleapis.com/fcm/send/gone-2", p256dh: RFC.uaPublic, auth: RFC.auth }, { endpoint: "https://evil.example.com/3", p256dh: RFC.uaPublic, auth: RFC.auth }];
  const calls = [];
  const net = async (url, o) => { calls.push({ url, o }); if (url.endsWith("/rpc/push_mine")) return new Response(JSON.stringify(subs), { status: 200 }); if (url.endsWith("/rpc/push_drop")) return new Response(null, { status: 204 }); if (url.includes("gone-2")) return new Response("", { status: 410 }); return new Response("", { status: 201 }); };
  // a made-up key pair stands in for the app's (the function's optional VAPID_PUBLIC_KEY): the real private half is in no test
  const errs2 = [], was2 = console.error; console.error = (...a) => errs2.push(a.join(" "));
  let one, two, three;
  try {
    one = await fn.handle(req("POST", T("https://web.push.apple.com/ok-1")), env2, net);
    two = await fn.handle(req("POST", T("https://fcm.googleapis.com/fcm/send/gone-2")), env2, net);
    three = await fn.handle(req("POST", T("https://evil.example.com/3")), env2, net);
  } finally { console.error = was2; }
  assert.strictEqual(one.status, 200); assert.deepStrictEqual(await one.json(), { devices: 3, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 });
  assert.deepStrictEqual(await two.json(), { devices: 3, here: true, sent: 0, gone: 1, failed: 0, refused: 0, busy: 0 });
  assert.deepStrictEqual(await three.json(), { devices: 3, here: true, sent: 0, gone: 0, failed: 1, refused: 0, busy: 0 }, "an address no push service has: never sent to, and not called busy");
  const mine = calls[0]; assert.strictEqual(mine.url, "https://proj.example.co/rest/v1/rpc/push_mine"); assert.strictEqual(mine.o.headers.Authorization, "Bearer tok", "the sign-in's own token"); assert.strictEqual(mine.o.headers.apikey, "pk");
  const pushes = calls.filter((c) => !c.url.includes("/rest/v1/"));
  assert.deepStrictEqual(pushes.map((c) => c.url), ["https://web.push.apple.com/ok-1", "https://fcm.googleapis.com/fcm/send/gone-2"], "each call to its own device; nothing to an address no push service has");
  for (const c of pushes) { assert.strictEqual(c.o.headers["Content-Encoding"], "aes128gcm"); assert.strictEqual(c.o.headers.TTL, "300"); assert.ok(/^vapid t=/.test(c.o.headers.Authorization)); assert.ok(c.o.body instanceof Uint8Array); }
  const drop = calls.find((c) => c.url.endsWith("/rpc/push_drop")); assert.ok(drop, "the gone address dropped"); assert.deepStrictEqual(JSON.parse(drop.o.body), { p_endpoint: "https://fcm.googleapis.com/fcm/send/gone-2" }); assert.strictEqual(drop.o.headers.Authorization, "Bearer tok");
  assert.strictEqual(calls.filter((c) => c.url.endsWith("/rpc/push_drop")).length, 1);
  const none = await fn.handle(req("POST", T("https://web.push.apple.com/ok-1")), env2, async (url) => new Response(url.endsWith("/rpc/push_mine") ? "[]" : "", { status: 200 }));
  assert.deepStrictEqual(await none.json(), { devices: 0, here: false, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0 });
});

test("the push function waits for nothing for ever (Apple's push service held a request it would not take with no answer at all, measured 24 Dec 2026): the push service and the database read each within its own wait, the whole call within its own", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), d = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
  const env = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub, PUSH_WAIT_MS: "300" })[k];
  const req = (endpoint) => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", apikey: "pk" }, body: JSON.stringify({ kind: "test", endpoint }) });
  const silent = (o) => new Promise((_, no) => { if (o && o.signal) o.signal.addEventListener("abort", () => no(o.signal.reason)); });   // answers never; gives up only when told to
  const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r("no answer"), ms))]);
  const subs = [{ endpoint: "https://web.push.apple.com/silent-1", p256dh: RFC.uaPublic, auth: RFC.auth }, { endpoint: "https://fcm.googleapis.com/fcm/send/ok-2", p256dh: RFC.uaPublic, auth: RFC.auth }];
  const net = async (url, o) => (url.endsWith("/rpc/push_mine") ? new Response(JSON.stringify(subs), { status: 200 }) : url.includes("silent-") ? silent(o) : new Response("", { status: 201 }));
  const errs = [], was = console.error; console.error = (...a) => errs.push(a.join(" "));
  try {
    const t0 = Date.now(), res = await within(fn.handle(req("https://web.push.apple.com/silent-1"), env, net), 4000), took = Date.now() - t0;
    assert.notStrictEqual(res, "no answer", "it answers");
    assert.deepStrictEqual(await res.json(), { devices: 2, here: true, sent: 0, gone: 0, failed: 1, refused: 0, busy: 1 }, "the push service silent: busy, the address fine");
    assert.ok(took < 900, "within the push service's wait (" + took + " ms)");
    assert.deepStrictEqual(await (await fn.handle(req("https://fcm.googleapis.com/fcm/send/ok-2"), env, net)).json(), { devices: 2, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 });
    const read = await within(fn.handle(req("https://web.push.apple.com/silent-1"), env, async (url, o) => silent(o)), 4000);
    assert.notStrictEqual(read, "no answer", "the database silent too: it answers"); assert.strictEqual(read.status, 504);
    // check round 1, A2: the waits one after another (a slow read, then a silent push service) stay within the whole call's own: here 500 ms
    const envC = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub, PUSH_WAIT_MS: "300", PUSH_CALL_MS: "500" })[k];
    const slowRead = async (url, o) => (url.endsWith("/rpc/push_mine") ? new Promise((ok) => setTimeout(() => ok(new Response(JSON.stringify(subs.slice(0, 1)), { status: 200 })), 280)) : silent(o));
    const t1 = Date.now(), all = await within(fn.handle(req("https://web.push.apple.com/silent-1"), envC, slowRead), 4000), took1 = Date.now() - t1;
    assert.notStrictEqual(all, "no answer"); assert.deepStrictEqual(await all.json(), { devices: 1, here: true, sent: 0, gone: 0, failed: 1, refused: 0, busy: 1 });
    assert.ok(took1 < 560, "the read's 280 ms and the send's wait in all within the call's 500 (" + took1 + " ms; each wait alone would make 580)");
  } finally { console.error = was; }
  assert.strictEqual(fn.SEND_WAIT, 10000, "10 s for each in the real function"); assert.strictEqual(fn.CALL_WAIT, 14000, "14 s for the whole call, under the app's 20");
});

test("check rounds 1 and 2 (A1, A3, A4, A5; C2, C3, D6): a wrong or missing secret says not set up and logs why, a redirect is never followed, one test in 10 seconds, an address Apple never gave is dropped, every test alert its own, the signature kept an hour, a busy push service told apart", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), jwk = await crypto.subtle.exportKey("jwk", pair.privateKey), d = jwk.d, pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
  const other = await crypto.subtle.exportKey("jwk", (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"])).privateKey);
  const subs = [{ endpoint: "https://web.push.apple.com/one", p256dh: RFC.uaPublic, auth: RFC.auth }, { endpoint: "https://fcm.googleapis.com/fcm/send/two", p256dh: RFC.uaPublic, auth: RFC.auth }];
  const req = (endpoint = subs[0].endpoint) => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", apikey: "pk" }, body: JSON.stringify({ kind: "test", endpoint }) });
  const envOf = (secret, url = "https://proj.example.co") => (k) => ({ SUPABASE_URL: url, VAPID_PRIVATE_KEY: secret, VAPID_PUBLIC_KEY: pub })[k];
  const errs = [], was = console.error; console.error = (...a) => errs.push(a.join(" "));
  try {
    // A1: the secret pasted wrong (the public key, another pair's, half of it): "not set up" before any read or send, one line in the logs without the key
    for (const bad of [pub, other.d, d.slice(0, 20), "not a key"]) {
      const calls = []; const res = await fn.handle(req(), envOf(bad), async (url) => { calls.push(url); return new Response("[]", { status: 200 }); });
      assert.strictEqual(res.status, 503, "wrong secret: not set up"); assert.deepStrictEqual(await res.json(), { error: "not set up", why: "secret" }, "which step (check round 4, H5)"); assert.deepStrictEqual(calls, [], "nothing read or sent");
    }
    assert.ok(errs.length >= 4 && errs.every((l) => /VAPID_PRIVATE_KEY is not the private half/.test(l) && !l.includes(d) && !l.includes(other.d)), JSON.stringify(errs));
    // C3: the secret missing, a key file that cannot be read, the project's address missing: 503 and a line saying which, never the value
    errs.length = 0;
    for (const [env, line] of [[envOf(undefined), "push: the secret VAPID_PRIVATE_KEY is not set"], [envOf('{"publicKey": "x", "privateKey": "' + d + '"'), "push: the secret VAPID_PRIVATE_KEY could not be read as a key"], [envOf(d, ""), "push: SUPABASE_URL is not set"]]) {
      const res = await fn.handle(req(), env, async () => { throw new Error("no call"); }); assert.strictEqual(res.status, 503); assert.strictEqual(errs.pop(), line);
    }
    // pasted with spaces, quotes, wrapped over two lines or as the whole key file: taken
    for (const ok of [" " + d + "\n", '"' + d + '"', d.slice(0, 20) + "\n" + d.slice(20), JSON.stringify({ publicKey: pub, privateKey: d })]) assert.strictEqual(fn.cleanKey(ok), d);
    assert.strictEqual(await fn.keyOk(d, pub), true); assert.strictEqual(await fn.keyOk(other.d, pub), false); assert.strictEqual(await fn.keyOk(pub, pub), false);
    const okRes = await fn.handle(req(), envOf(JSON.stringify({ publicKey: pub, privateKey: d })), async (url) => new Response(url.endsWith("/rpc/push_mine") ? JSON.stringify(subs.slice(0, 1)) : "", { status: url.endsWith("/rpc/push_mine") ? 200 : 201 }));
    assert.deepStrictEqual(await okRes.json(), { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }, "the whole key file pasted still sends");
    // A3: a push service's redirect is not followed: every request says so, and a 3xx is no "sent" (nor busy)
    const seen = [];
    const redir = await fn.handle(req(subs[1].endpoint), envOf(d), async (url, o) => { seen.push(o.redirect); return url.endsWith("/rpc/push_mine") ? new Response(JSON.stringify(subs.slice(1)), { status: 200 }) : new Response(null, { status: 307, headers: { location: "https://elsewhere.example.com/x" } }); });
    assert.deepStrictEqual(await redir.json(), { devices: 1, here: true, sent: 0, gone: 0, failed: 1, refused: 0, busy: 0 }); assert.deepStrictEqual(seen, ["manual", "manual"], "the read and the push both");
    // A4: push_mine refuses a second read within 10 seconds ('too soon', push.sql): the function says 429 and sends nothing
    const pushed = []; const soon = await fn.handle(req(), envOf(d), async (url) => { if (!url.includes("/rest/v1/")) pushed.push(url); return new Response(JSON.stringify({ code: "P0001", details: null, hint: null, message: "too soon" }), { status: 400 }); });
    assert.strictEqual(soon.status, 429); assert.deepStrictEqual(await soon.json(), { error: "too soon" }); assert.deepStrictEqual(pushed, []);
    // an address Apple says it never gave (400 BadWebPushToken, measured 24 Dec 2026) is dropped as a gone one; another 400 is a failure, kept
    const dropped = [];
    const net400 = async (url, o) => { if (url.endsWith("/rpc/push_mine")) return new Response(JSON.stringify(subs), { status: 200 }); if (url.endsWith("/rpc/push_drop")) { dropped.push(JSON.parse(o.body).p_endpoint); return new Response(null, { status: 204 }); } return new Response(JSON.stringify({ reason: url.includes("apple") ? "BadWebPushToken" : "InvalidRegistration" }), { status: 400 }); };
    assert.deepStrictEqual(await (await fn.handle(req(subs[0].endpoint), envOf(d), net400)).json(), { devices: 2, here: true, sent: 0, gone: 1, failed: 0, refused: 0, busy: 0 });
    assert.deepStrictEqual(await (await fn.handle(req(subs[1].endpoint), envOf(d), net400)).json(), { devices: 2, here: true, sent: 0, gone: 0, failed: 1, refused: 0, busy: 0 });
    assert.deepStrictEqual(dropped, ["https://web.push.apple.com/one"]);
    // a push service that refuses the app's signature (403, as Apple's BadJwtToken): counted apart, for the app's words
    const ref = await fn.handle(req(), envOf(d), async (url) => (url.endsWith("/rpc/push_mine") ? new Response(JSON.stringify(subs.slice(0, 1)), { status: 200 }) : new Response(JSON.stringify({ reason: "BadJwtToken" }), { status: 403 })));
    assert.deepStrictEqual(await ref.json(), { devices: 1, here: true, sent: 0, gone: 0, failed: 1, refused: 1, busy: 0 });
    assert.ok(errs.some((l) => l === "push: web.push.apple.com answered 403"), "the logs name the service and its answer, never the address: " + JSON.stringify(errs.slice(-3)));
    // D6: a push service too busy or down (429, 500, 503): busy, the address fine
    for (const st of [429, 500, 503]) assert.deepStrictEqual(await (await fn.handle(req(), envOf(d), async (url) => (url.endsWith("/rpc/push_mine") ? new Response(JSON.stringify(subs.slice(0, 1)), { status: 200 }) : new Response("", { status: st })))).json(), { devices: 1, here: true, sent: 0, gone: 0, failed: 1, refused: 0, busy: 1 }, String(st));
    // the test goes to the device that asked (its own address in the body), none other; an address not among the sign-in's own: none
    const to = []; const one = await fn.handle(req("https://fcm.googleapis.com/fcm/send/two"), envOf(d), async (url) => { if (url.endsWith("/rpc/push_mine")) return new Response(JSON.stringify(subs), { status: 200 }); to.push(url); return new Response("", { status: 201 }); });
    assert.deepStrictEqual(await one.json(), { devices: 2, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }); assert.deepStrictEqual(to, ["https://fcm.googleapis.com/fcm/send/two"]);
    const to2 = []; const notMine = await fn.handle(req("https://web.push.apple.com/someone-elses"), envOf(d), async (url) => { if (url.endsWith("/rpc/push_mine")) return new Response(JSON.stringify(subs), { status: 200 }); to2.push(url); return new Response("", { status: 201 }); });
    assert.deepStrictEqual(await notMine.json(), { devices: 2, here: false, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0 }); assert.deepStrictEqual(to2, [], "nothing sent");
  } finally { console.error = was; }
  // A5: no tag on the test alert, so a second one while the first still shows comes as its own, with its sound (a shared tag replaces silently)
  assert.ok(!("tag" in fn.TEST), JSON.stringify(fn.TEST));
  // C2: one signature an hour for each push service (Apple: "Don't refresh your JWT more frequently than once per hour"), a new one after
  const t0 = Date.UTC(2026, 11, 24, 10), ep = "https://web.push.apple.com/one", a = await fn.vapidFor(ep, d, pub, t0), b = await fn.vapidFor(ep, d, pub, t0 + 59 * 60000), c = await fn.vapidFor(ep, d, pub, t0 + 61 * 60000);
  assert.strictEqual(a, b, "the same signature within the hour"); assert.notStrictEqual(c, a, "a new one after it");
  const exp = (h) => JSON.parse(Buffer.from(h.split("t=")[1].split(",")[0].split(".")[1], "base64url")).exp;
  assert.strictEqual(exp(a), Math.floor(t0 / 1000) + 12 * 3600, "good for 12 hours from when it was made, so still good at its last use");
  assert.notStrictEqual(await fn.vapidFor("https://fcm.googleapis.com/fcm/send/two", d, pub, t0), a, "each push service its own");
});

test("check round 3, E2: a device whose keys can lock no alert is dropped as a gone one, with a line in the logs, and nothing is sent; the editor's type checks are off", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), d = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
  const env = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub })[k];
  const req = (endpoint) => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", apikey: "pk" }, body: JSON.stringify({ kind: "test", endpoint }) });
  const errs = [], was = console.error; console.error = (...a) => errs.push(a.join(" "));
  try {
    for (const keys of [{ p256dh: "B" + "x".repeat(86), auth: RFC.auth }, { p256dh: RFC.uaPublic.slice(0, 86), auth: RFC.auth }, { p256dh: RFC.uaPublic, auth: RFC.auth + "AA" }]) {
      const ep = "https://web.push.apple.com/bad-keys", pushes = [], drops = [];
      const res = await fn.handle(req(ep), env, async (url, o) => { if (url.endsWith("/rpc/push_mine")) return new Response(JSON.stringify([{ endpoint: ep, ...keys }]), { status: 200 }); if (url.endsWith("/rpc/push_drop")) { drops.push(JSON.parse(o.body).p_endpoint); return new Response(null, { status: 204 }); } pushes.push(url); return new Response("", { status: 201 }); });
      assert.deepStrictEqual(await res.json(), { devices: 1, here: true, sent: 0, gone: 1, failed: 0, refused: 0, busy: 0 }, JSON.stringify(keys).slice(0, 60));
      assert.deepStrictEqual({ pushes, drops }, { pushes: [], drops: [ep] });
    }
    assert.ok(errs.length === 3 && errs.every((l) => l === "push: web.push.apple.com keys unusable"), JSON.stringify(errs));
  } finally { console.error = was; }
  assert.ok(read("supabase/functions/push/index.ts").startsWith("// @ts-nocheck"), "plain JavaScript: the dashboard's editor marks nothing in red (check round 3)");
});

test("check round 4: the test sent 5 s after the answer while the function keeps running (H4), each setup step named (H5), and a look that sends nothing answers 400 with its CORS headers (G2)", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), d = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
  const env = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub })[k];
  const req = (body) => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", apikey: "pk" }, body: JSON.stringify(body) });
  const ep = "https://web.push.apple.com/one", subs = [{ endpoint: ep, p256dh: RFC.uaPublic, auth: RFC.auth }];
  const errs = [], was = console.error; console.error = (...a) => errs.push(a.join(" "));
  try {
    // a look: 400 with the function's own CORS headers, before any read, pace or send
    const looked = await fn.handle(req({ kind: "look" }), env, async () => { throw new Error("no call"); });
    assert.strictEqual(looked.status, 400); assert.strictEqual(looked.headers.get("access-control-allow-origin"), "*");
    // push.sql not run: push_mine is not there (PGRST202): 503 "rules", one line in the logs
    const rules = await fn.handle(req({ kind: "test", endpoint: ep }), env, async () => new Response(JSON.stringify({ code: "PGRST202", details: null, hint: null, message: "Could not find the function public.push_mine" }), { status: 404 }));
    assert.strictEqual(rules.status, 503); assert.deepStrictEqual(await rules.json(), { error: "not set up", why: "rules" }); assert.strictEqual(errs.pop(), "push: push_mine is not there: push.sql has not been run");
    const url = await fn.handle(req({ kind: "test", endpoint: ep }), (k) => ({ VAPID_PRIVATE_KEY: d })[k], async () => { throw new Error("no call"); });
    assert.deepStrictEqual(await url.json(), { error: "not set up", why: "url" });
    // the delay with Supabase's EdgeRuntime.waitUntil: answered at once (queued), sent after the delay, a gone address dropped then
    const pushes = [], drops = [], tasks = [];
    const net = async (url, o) => { if (url.endsWith("/rpc/push_mine")) return new Response(JSON.stringify(subs), { status: 200 }); if (url.endsWith("/rpc/push_drop")) { drops.push(JSON.parse(o.body).p_endpoint); return new Response(null, { status: 204 }); } pushes.push(Date.now()); return new Response("", { status: 410 }); };
    globalThis.EdgeRuntime = { waitUntil: (p) => tasks.push(p) };
    const t0 = Date.now(), res = await fn.handle(req({ kind: "test", endpoint: ep, delay: 400 }), env, net), took = Date.now() - t0;
    assert.deepStrictEqual(await res.json(), { devices: 1, here: true, sent: 0, gone: 0, failed: 0, refused: 0, busy: 0, queued: 1, id: "" });
    assert.ok(took < 350 && pushes.length === 0, "answered before the send (" + took + " ms)");
    assert.strictEqual(tasks.length, 1); await tasks[0];
    assert.strictEqual(pushes.length, 1); assert.ok(pushes[0] - t0 >= 390, "sent after the delay (" + (pushes[0] - t0) + " ms)"); assert.deepStrictEqual(drops, [ep], "the gone address dropped in the background");
    const echoed = await fn.handle(req({ kind: "test", endpoint: ep, delay: 1, id: "k7abc" }), env, net); tasks.length = 0;
    assert.strictEqual((await echoed.json()).id, "k7abc", "the number it will carry, echoed (check round 6, M3: an app that gets none back has an older function)");
    delete globalThis.EdgeRuntime;
    // with no background (Node, the tests): the wait, then the send, the answer after it
    const okNet = async (url) => (url.endsWith("/rpc/push_mine") ? new Response(JSON.stringify(subs), { status: 200 }) : new Response("", { status: 201 }));
    const t1 = Date.now(), res2 = await fn.handle(req({ kind: "test", endpoint: ep, delay: 300 }), env, okNet), took2 = Date.now() - t1;
    assert.deepStrictEqual(await res2.json(), { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }); assert.ok(took2 >= 290, took2 + " ms");
    const capped = await fn.handle(req({ kind: "test", endpoint: ep, delay: 99999 }), (k) => ({ ...{ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub, PUSH_CALL_MS: "1500" } })[k], okNet);
    assert.deepStrictEqual(await capped.json(), { devices: 1, here: true, sent: 1, gone: 0, failed: 0, refused: 0, busy: 0 }, "a long delay kept inside the call's own wait");
  } finally { console.error = was; delete globalThis.EdgeRuntime; }
});

test("check round 5, J1, K1: a test alert carries the app's own number for it (the function), and the worker notes it as it shows it and tells an open page; a number of any other shape is no note", async () => {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), d = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
  const env = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: d, VAPID_PUBLIC_KEY: pub })[k];
  const ep = "https://web.push.apple.com/one", subs = [{ endpoint: ep, p256dh: RFC.uaPublic, auth: RFC.auth }];
  const ua = await ecdhPair(RFC.uaPublic, RFC.uaPrivate), bodies = [];
  const net = async (url, o) => { if (url.endsWith("/rpc/push_mine")) return new Response(JSON.stringify(subs), { status: 200 }); bodies.push(o.body); return new Response("", { status: 201 }); };
  const req = (id) => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer tok", apikey: "pk" }, body: JSON.stringify({ kind: "test", endpoint: ep, id }) });
  await fn.handle(req("my1oh0nh4qqvyoam"), env, net); await fn.handle(req("a b <script>"), env, net);
  const sent = [];
  for (const b of bodies) sent.push(JSON.parse(await unlock(b, ua, fn.unb64u(RFC.auth))));
  assert.deepStrictEqual(sent, [{ ...fn.TEST, test: "my1oh0nh4qqvyoam" }, fn.TEST], "its own number in the alert; any other shape left out");
  // the worker: the alert shown, its number noted in the pointer cache (the page reads it back) and handed to the open pages
  const src = read("sw.js"), listeners = {}, shown = [], posted = [], puts = [];
  const self = { location: { href: "https://app.fialafitness.com/sw.js" }, addEventListener: (t, f) => { listeners[t] = f; }, registration: { scope: "https://app.fialafitness.com/", showNotification: async (title, o) => { shown.push(title); } }, clients: { matchAll: async () => [{ postMessage: (m) => posted.push(m) }] } };
  const cachesFake = { open: async (name) => ({ put: async (k, res) => { puts.push({ name, k, v: JSON.parse(await res.text()) }); } }), keys: async () => [], match: async () => null, delete: async () => true };
  new Function("self", "caches", "fetch", "Request", "Response", "URL", "setTimeout", src)(self, cachesFake, async () => new Response(""), Request, Response, URL, setTimeout);
  const fire = async (data) => { const w = []; listeners.push({ data: { json: () => data }, waitUntil: (p) => w.push(p) }); await Promise.all(w); };
  await fire({ title: "Test Alert", body: "x", url: "./", test: "my1oh0nh4qqvyoam" });
  assert.deepStrictEqual(shown, ["Test Alert"]);
  assert.strictEqual(puts.length, 1); assert.deepStrictEqual({ name: puts[0].name, k: puts[0].k, id: puts[0].v.id }, { name: "fiala-meta", k: "/push-test", id: "my1oh0nh4qqvyoam" }); assert.ok(Math.abs(puts[0].v.at - Date.now()) < 5000);
  assert.deepStrictEqual(posted.map((m) => ({ type: m.type, id: m.id })), [{ type: "push-test", id: "my1oh0nh4qqvyoam" }]); assert.ok(Math.abs(posted[0].at - Date.now()) < 5000, "with when it was shown (round 7, P2)");
  await fire({ title: "Fiala", test: "a b" }); await fire({ title: "Fiala" });
  assert.strictEqual(puts.length, 1, "no note for another shape or none"); assert.strictEqual(posted.length, 1); assert.strictEqual(shown.length, 3, "every push still shows its alert");
  // check round 6, L5: noted only once the alert is shown: an alert the worker could not show (no permission) is no "The alert came."
  self.registration.showNotification = async () => { throw new TypeError("No notification permission has been granted for this origin."); };
  let refused = null; try { await fire({ title: "Test Alert", test: "zz9" }); } catch (e) { refused = e; }
  assert.ok(refused, "the push itself still fails as the browser says"); assert.strictEqual(puts.length, 1, "no note"); assert.strictEqual(posted.length, 1, "no message");
});

test("the worker shows every alert, with its words, and a tap brings the app up: its open window, or a new one on its own address", async () => {
  const src = read("sw.js"), listeners = {}, shown = [], opened = [], focused = [];
  let wins = [];
  const self = { location: { href: "https://app.fialafitness.com/sw.js" }, addEventListener: (t, f) => { listeners[t] = f; }, registration: { scope: "https://app.fialafitness.com/", showNotification: async (title, o) => { shown.push({ title, o }); } }, clients: { matchAll: async () => wins, openWindow: async (u) => { opened.push(u); }, claim: async () => {} }, skipWaiting: async () => {} };
  new Function("self", "caches", "fetch", "Request", "Response", "URL", "setTimeout", src)(self, { open: async () => ({}), keys: async () => [], match: async () => null, delete: async () => true }, async () => new Response(""), Request, Response, URL, setTimeout);
  assert.ok(listeners.push && listeners.notificationclick, "both listen");
  const fire = async (type, ev) => { const w = []; listeners[type]({ ...ev, waitUntil: (p) => w.push(p) }); await Promise.all(w); };
  await fire("push", { data: { json: () => ({ title: "Test Alert", body: "Alerts from Fiala work on this device.", tag: "test", url: "./" }) } });
  assert.deepStrictEqual(shown.pop(), { title: "Test Alert", o: { body: "Alerts from Fiala work on this device.", data: { url: "./" }, icon: "./icon-192.png", silent: false, tag: "test" } });
  await fire("push", { data: null }); assert.deepStrictEqual(shown.pop(), { title: "Fiala", o: { body: "", data: { url: "./" }, icon: "./icon-192.png", silent: false } }, "a push with nothing in it still shows an alert");
  await fire("push", { data: { json: () => { throw new Error("not JSON"); } } }); assert.strictEqual(shown.pop().title, "Fiala");
  const note = (url) => ({ notification: { data: { url }, close: () => {} } });
  wins = [{ url: "https://app.fialafitness.com/", focus: async function () { focused.push(this.url); } }];
  await fire("notificationclick", note("./")); assert.deepStrictEqual(focused, ["https://app.fialafitness.com/"]); assert.deepStrictEqual(opened, []);
  wins = [{ url: "https://example.com/", focus: async () => { focused.push("other"); } }];
  await fire("notificationclick", note("./")); assert.deepStrictEqual(opened, ["https://app.fialafitness.com/"], "another site's window is never the app's");
  wins = [];
  await fire("notificationclick", note("https://evil.example.com/")); assert.strictEqual(opened.pop(), "https://app.fialafitness.com/", "an address off the app opens the app");
});

test("the row is on a card of its own right after My number and Email (one card for both views since the clients' alerts: alerts-hers.test.js); both sign-outs stop this device's alerts before signing out; each sign-in says its address again", () => {
  const html = read("index.html"), main = read("app/main.js");
  const card = html.indexOf('<li><div class="srow"><span>Email</span><span class="sub"><span class="val" id="setEmail">'), row = html.indexOf('id="notifCard"');
  assert.ok(card > 0 && row > card && html.slice(card, row).split("</ul>").length === 2, "the next card after My number and Email");
  assert.ok(/<ul class="list settings-list" id="notifCard"><li><button type="button" id="setNotif"><span>Notifications<\/span>/.test(html));
  assert.ok(/<section id="vNotif" hidden>[\s\S]*id="notifOn" role="switch"[\s\S]*id="notifTest"[\s\S]*<\/section>/.test(html));
  const outs = [...main.matchAll(/if \(!S\.signingOut && !winLost\(\)\) await pushLeaving\(\);[^\n]*\n\s*stands = !S\.signingOut && winLost\(\);[^\n]*\n\s*if \(!S\.signingOut\) S\.signingOut = \(S\.sb && !winLost\(\) \? S\.sb\.auth\.signOut/g)];
  assert.strictEqual(outs.length, 2, "the client's and the coach's sign-out: dropped on the server first, while the sign-in holds");
  assert.strictEqual([...main.matchAll(/const finish = \(\) => \{\n\s*if \(!stands\) pushGone\(\);/g)].length, 2, "check round 1, A6: given up here once the sign-out has gone through (each finish), but where the sign-in stands in the window that took Fiala over (round 35, KA2)");
  assert.strictEqual([...main.matchAll(/yes: "OK", one: true \}\); say\(\); \} pushStay\(\); \(S\.signingOut/g)].length, 2, "check round 1, B3: said again when Couldn't sign out");
  assert.ok(/if \(event === "SIGNED_OUT" && S\.signedIn\) \{ commitDob\(\); if \(idleDevice\(\)\) wipeDevice\(\); else dropPhotoCopies\(\); pushGone\(\);/.test(main) && /norm\(session\.user\.email\) !== norm\(S\.sessionEmail \|\| ""\)\) \{ commitDob\(\); if \(idleDevice\(\)\) wipeDevice\(\); else dropPhotoCopies\(\); pushGone\(\);/.test(main), "check round 1, B5: a session ended elsewhere, or another account's sign-in under this page, gives it up too (after the wipe: v373-r5's S-4 checks the order before it)");
  assert.ok(!/pushForget/.test(main), "the old one-step sign-out is gone");
  assert.ok(/S\.offlineEntry = null;\n\s*const looked = pushHere\(\) \? notifLook\(\) : Promise\.resolve\(null\);/.test(main), "each sign-in looks, whatever the permission says (check round 2, D4)");
  assert.ok(/if \(S\.clientMode && !herKept\(\)\) return false;/.test(main), "her app opens no such page until the server has said how her switches stand (a reload's kept page too)");
});

const probe = path.join(here, "push-v398-probe.mjs");
const r = JSON.parse(execFileSync(process.execPath, [probe], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("in the browser: his Settings has Notifications on a card of its own under My number and Email; hers has none before the server has said how her switches stand, and her app then opens no such page", () => {
  assert.ok(!r.error, r.error);
  assert.deepStrictEqual(r.hisCards.slice(0, 3), [["My Number", "Email"], ["Notifications"], ["Appearance", "Units & Time", "Open Workouts In"]], JSON.stringify(r.hisCards));
  assert.ok(!r.herCards.flat().includes("Notifications"), JSON.stringify(r.herCards));
  assert.strictEqual(r.herOpen, false);
});

test("in the browser: the page (his iPhone): off at first, the test row hidden; Allow asks the question in the tap, saves the address with its keys, shows the test", () => {
  assert.deepStrictEqual({ open: r.first.open, title: r.first.title, back: r.first.back, checked: r.first.checked, disabled: r.first.disabled, more: r.first.more }, { open: "notif", title: "Notifications", back: "Settings", checked: "false", disabled: "false", more: false });
  assert.strictEqual(r.first.foot, "Get alerts on this iPhone, even when Fiala is closed.");
  assert.strictEqual(r.allowed.checked, "true"); assert.strictEqual(r.allowed.more, true);
  assert.deepStrictEqual(r.allowed.log.slice(0, 2), ["subscribe true 65", "ask"], "subscribing in the tap itself asks the question (the app's 65-byte public key)");
  const save = r.allowed.log.find((l) => l.startsWith("rpc push_save ")); assert.ok(save, JSON.stringify(r.allowed.log));
  assert.deepStrictEqual(JSON.parse(save.slice(14)), { p_endpoint: "https://web.push.apple.com/made-up-1", p_p256dh: "B" + "x".repeat(86), p_auth: "a".repeat(22), p_device: "iPhone" });
  assert.strictEqual(r.allowed.said, "Tap, then lock your iPhone when it says so: the alert comes about 5 seconds later.");
});

test("in the browser: Send a Test Alert calls the push function and says what came of it", () => {
  assert.strictEqual(r.sent.log.length, 1); assert.ok(/^invoke push \{"body":\{"kind":"test2","endpoint":"https:\/\/web\.push\.apple\.com\/made-up-1","delay":5000,"id":"[a-z0-9]{8,30}"\}\}$/.test(r.sent.log[0]), "to this device: its own address in the body (check round 1), sent 5 s after the answer (round 4, H4), with its own number for the worker (round 5, J1): " + r.sent.log[0]); assert.strictEqual(r.sent.said, "Sent. It comes within a few seconds.");
  assert.strictEqual(r.notSetUp.said, "Couldn\u2019t reach the push function. Check that it\u2019s deployed as push with this release\u2019s code, and that its JWT verification is off.", "a 404 the page can read (none in a browser: check round 3, F1)");
  assert.strictEqual(r.noDevice.said, "This iPhone isn\u2019t saved for alerts yet. Turn Allow Notifications off and on, then try again.");
  assert.strictEqual(r.gone.said, "The alert couldn\u2019t reach this iPhone. Turn Allow Notifications off and on, then try again.");
});

test("in the browser: Back goes to Settings; in again it knows this device's address; off gives it up and drops it on the server", () => {
  assert.deepStrictEqual(r.backTo, { settings: true, open: "settings" });
  assert.strictEqual(r.again.checked, "true"); assert.strictEqual(r.again.more, true);
  assert.strictEqual(r.off.checked, "false"); assert.strictEqual(r.off.more, false);
  assert.deepStrictEqual(r.off.log.slice().sort(), ['rpc push_drop {"p_endpoint":"https://web.push.apple.com/made-up-1"}', "unsubscribe https://web.push.apple.com/made-up-1"], "both at once (check round 1, B8)");
});

test("in the browser: Don't Allow, the server's rules missing, a Safari tab: each says what to do", () => {
  assert.deepStrictEqual({ checked: r.denied.checked, disabled: r.denied.disabled, more: r.denied.more }, { checked: "false", disabled: "true", more: false });
  assert.strictEqual(r.denied.foot, "Alerts are off for Fiala in iPhone Settings\u00a0\u2192 Notifications\u00a0\u2192 Fiala. Turn them on there first.");
  assert.strictEqual(r.noRule.foot, "Allowed on this iPhone. Alerts aren\u2019t set up on the server yet: they start once they are.");
  assert.deepStrictEqual({ checked: r.badHost.checked, more: r.badHost.more, foot: r.badHost.foot }, { checked: "false", more: false, foot: "Alerts can\u2019t be used in this browser. Open Fiala in Safari or Chrome." });
  assert.ok(r.badHost.log.some((l) => l.startsWith("unsubscribe ")), JSON.stringify(r.badHost.log));
  assert.deepStrictEqual({ checked: r.tab.checked, disabled: r.tab.disabled }, { checked: "false", disabled: "true" });
  assert.strictEqual(r.tab.foot, "To get alerts on this iPhone, add Fiala to your Home Screen: in Safari, tap the Page Menu button, then Share, View More and Add to Home Screen, with Open as Web App on. Then open Fiala from your Home Screen.", "iOS 27's Safari (check round 1, B12; round 2, D5)");
});

test("no wait without an end (v386's rule; on the iOS 27.2 simulator WebKit's push service never starts and subscribe never answered, measured 24 Dec 2026): the switch and the test free within their waits, with words; none while the device's question is up", () => {
  assert.deepStrictEqual(r.waits, { ask: 90000, say: 2000, max: 120000, net: 20000, lead: 5000, room: 5000 }, "90 s once the question is answered (15 until 30 Dec 2026), 2 minutes for the question, 20 s for the server; a test alert sent 5 s after its answer, 5 s for its way (rounds 4 to 8; no clock rules it out)");
  const s = (x) => ({ busy: x.busy, checked: x.checked, foot: x.foot });
  assert.deepStrictEqual(s(r.questionUp), { busy: "true", checked: "true", foot: "Get alerts on this iPhone, even when Fiala is closed." }, "the question still up: he may take his time (the switch on while it turns on, check round 1, B8)");
  assert.deepStrictEqual(s(r.questionAnswered), { busy: null, checked: "false", foot: "Couldn\u2019t turn alerts on here. Try again." }, "answered, the push service silent");
  assert.deepStrictEqual({ busy: r.hangAsking.busy, checked: r.hangAsking.checked }, { busy: "true", checked: "true" });
  assert.deepStrictEqual(s(r.hangAsk), { busy: null, checked: "false", foot: "Couldn\u2019t turn alerts on here. Try again." }, "allowed before, the push service silent");
  assert.deepStrictEqual({ ...s(r.hangAgain), more: r.hangAgain.more }, { busy: null, checked: "true", foot: "Get alerts on this iPhone, even when Fiala is closed.", more: true }, "tapped again with the push service back: on");
  assert.deepStrictEqual({ busy: r.offHanging.busy, checked: r.offHanging.checked }, { busy: "true", checked: "false" }, "off at once");
  assert.deepStrictEqual({ busy: r.offHung.busy, checked: r.offHung.checked }, { busy: null, checked: "false" }, "and free within the wait");
  assert.deepStrictEqual(s(r.saveHung), { busy: null, checked: "true", foot: "Allowed on this iPhone. Not saved on the server yet: it tries again each time Fiala opens." }, "the server silent as the address is saved");
  assert.strictEqual(r.testHanging.said, "Sending\u2026");
  assert.strictEqual(r.testHung.said, "Couldn\u2019t send. Check the connection and try again.", "the test, the server silent");
  assert.strictEqual(r.testAfter.said, "Sent. It comes within a few seconds.", "and the button takes the next tap");
});

test("in the browser: a double tap on the Settings row turns no switch that comes under the finger, and sends no test alert; the switch taken by a tap of its own; a reload lands back on the page", () => {
  const all = (x) => ({ done: x, skip: x, note: x, move: x, health: x }), k = r.underFinger;
  assert.ok(k in all(true), "one of his switches is under the finger (else this proves nothing): " + k);
  assert.deepStrictEqual(r.kinds, { shown: all("true"), kept: all(true) }, "every kind still on");
  assert.deepStrictEqual(r.kindOff, { shown: { ...all("true"), [k]: "false" }, kept: { ...all(true), [k]: false } }, "a tap of its own turns that one off, and no other");
  assert.deepStrictEqual(r.kindOn, r.kinds, "and the next on again");
  assert.ok(!r.doubleTap.log.some((l) => l.startsWith("invoke")), JSON.stringify(r.doubleTap.log));
  assert.deepStrictEqual(r.reload, { open: "notif", shown: true });
});
