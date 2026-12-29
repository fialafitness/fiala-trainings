// The coach's own phone alerts (his "Build mine first" of 28 Dec 2026, after v398's test alert "rang and vibrated" on his locked iPhone):
// a client finishes, skips or moves a workout, sends a note or a video, or updates Health & Safety, and his phone says so, in the Inbox's
// own words. The database notes it (supabase/alerts.sql, checked on a real Postgres: checks-v316/tools/pg/alerts.mjs, 241 checks) and hands
// the push function a key that works once; the function reads what is due, words it, locks it for each of his devices and says how it went.
// Here: the function's side. The app's side (his switches, Moved in Unread and the Inbox, what a tap opens) is further down and in
// alerts-probe.mjs.
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
import { makeSupabase } from "./fake-supabase.js";
import { setClockPick } from "../app/util.js";
import * as fn from "../supabase/functions/push/index.ts";
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const app = await load(); const { fns, maps } = app;

// ---------- a made-up project: its key pair, his devices (RFC 8291's example keys stand in for a phone's), a stand-in network ----------
const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]), SECRET = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, PUB = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
const env = (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: SECRET, VAPID_PUBLIC_KEY: PUB, PUSH_WAIT_MS: "300" })[k];
const UA = { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" }, UA_PRIVATE = "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94";
const uaKeys = await (async () => { const pub = fn.unb64u(UA.p256dh), alg = { name: "ECDH", namedCurve: "P-256" }; return crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", d: UA_PRIVATE, x: fn.b64u(pub.slice(1, 33)), y: fn.b64u(pub.slice(33, 65)), ext: true }, alg, true, ["deriveBits"]); })();
async function unlock(body) {                                        // a device's own side of RFC 8291: what its browser does to read an alert
  const salt = body.slice(0, 16), n = body[20], asPub = body.slice(21, 21 + n), sealed = body.slice(21 + n), e = new TextEncoder();
  const hmac = async (k, d) => new Uint8Array(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", k, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]), d));
  const cat = (...p) => { const o = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; };
  const asKey = await crypto.subtle.importKey("raw", asPub, { name: "ECDH", namedCurve: "P-256" }, false, []), ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: asKey }, uaKeys, 256));
  const ikm = await hmac(await hmac(fn.unb64u(UA.auth), ecdh), cat(e.encode("WebPush: info\0"), fn.unb64u(UA.p256dh), asPub, Uint8Array.of(1))), prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(e.encode("Content-Encoding: aes128gcm\0"), Uint8Array.of(1)))).slice(0, 16), nonce = (await hmac(prk, cat(e.encode("Content-Encoding: nonce\0"), Uint8Array.of(1)))).slice(0, 12);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: nonce, tagLength: 128 }, await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["decrypt"]), sealed));
  return JSON.parse(new TextDecoder().decode(plain.slice(0, -1)));
}
const PHONE = "https://web.push.apple.com/phone-1", MAC = "https://web.push.apple.com/mac-2", CHROME = "https://fcm.googleapis.com/fcm/send/chrome-3";
const dev = (endpoint) => ({ endpoint, ...UA }), KEY = "0123456789abcdef".repeat(4);
const ask = (body = { kind: "deliver", key: KEY }, headers = { apikey: "pk" }) => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
const silent = (o) => new Promise((_, no) => { const t = setTimeout(() => {}, 60000); o.signal.addEventListener("abort", () => { clearTimeout(t); no(o.signal.reason); }); });   // never answers, until its asker gives up (the timer: Node ends a run that waits on nothing but such a signal)
// the database and the push services: what was asked of each, in order; `answer(url)` a push service's status (201 when it says none)
function net({ alerts = [], devices = [dev(PHONE)], take = 200, done = 204, answer = () => 201 } = {}) {
  const log = { rpc: [], sent: [] };
  log.net = async (url, o) => {
    if (url.startsWith("https://proj.example.co/rest/v1/rpc/")) {
      const name = url.split("/").pop(); log.rpc.push({ name, headers: o.headers, args: JSON.parse(o.body), redirect: o.redirect });
      if (name === "push_take") return take === 200 ? new Response(JSON.stringify({ alerts, devices }), { status: 200 }) : new Response(JSON.stringify({ code: "P0001", message: "not allowed" }), { status: take });
      return new Response(null, { status: done });
    }
    const st = answer(url, log.sent.filter((s) => s.url === url).length); log.sent.push({ url, o, message: await unlock(o.body) });
    if (st === "silent") return silent(o); if (st === "cut") throw new TypeError("fetch failed");
    return typeof st === "object" ? new Response(JSON.stringify(st.body), { status: st.status }) : new Response("", { status: st });
  };
  log.said = () => log.rpc.find((c) => c.name === "push_done"); return log;
}
async function quietly(f) {                                          // the function's own lines, kept rather than printed
  const lines = [], e = console.error, l = console.log; console.error = (...a) => lines.push(a.join(" ")); console.log = (...a) => lines.push(a.join(" "));
  try { return { out: await f(), lines }; } finally { console.error = e; console.log = l; }
}
const uid = (n) => "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
const DONE = (n, x = {}) => ({ event: uid(n), kind: "done", client: uid(901), name: "Jane Smith", todo: null, training: uid(800 + n), title: "Upper Body", rows: [{ done: true, setsDone: 3, repsDone: ["8", "8", "8"] }, { done: false, setsDone: 0, repsDone: [] }], ...x });
const SKIP = (n, x = {}) => ({ event: uid(n), kind: "skip", client: uid(901), name: "Jane Smith", todo: null, training: uid(800 + n), title: "Conditioning", reason: "Knee is sore", ...x });
const MOVE = (n, x = {}) => ({ event: uid(n), kind: "move", client: uid(901), name: "Jane Smith", todo: null, training: uid(800 + n), title: "Full Body", date: "2026-12-28", time: "17:30", had: "", ...x });
const NOTE = (n, x = {}) => ({ event: uid(n), kind: "note", client: uid(901), name: "Jane Smith", todo: null, training: uid(800 + n), title: "Upper Body", row: "r1", post: null, gym: false, exercise: "Bench press", text: "Felt it in the left shoulder", ...x });
const HEALTH = (n, x = {}) => ({ event: uid(n), kind: "health", client: uid(901), name: "Jane Smith", todo: null, ...x });

test("the database's own call: read with its key and no one's sign-in, each alert locked and sent to each of his devices, then how it went", async () => {
  const w = net({ alerts: [DONE(1), NOTE(2), HEALTH(3)], devices: [dev(PHONE), dev(CHROME)] });
  const { out, lines } = await quietly(async () => fn.handle(ask(), env, w.net));
  assert.strictEqual(out.status, 200); assert.deepStrictEqual(await out.json(), { alerts: 3, devices: 2, sent: 6, busy: 0, gone: 0, refused: 0 });
  assert.deepStrictEqual(w.rpc.map((c) => c.name), ["push_take", "push_done"]);
  assert.deepStrictEqual(w.rpc[0].args, { p_key: KEY });
  assert.deepStrictEqual(w.rpc[1].args, { p_key: KEY, p_sent: [1, 2, 3].map((n) => ({ event: uid(n), again: [] })), p_gone: [] });
  for (const c of w.rpc) { assert.deepStrictEqual(Object.keys(c.headers).map((k) => k.toLowerCase()).sort(), ["apikey", "content-type"], "the app's own key and no token: the rule is open to that key alone"); assert.strictEqual(c.headers.apikey, "pk"); assert.strictEqual(c.redirect, "manual"); }
  for (const url of [PHONE, CHROME]) assert.deepStrictEqual(w.sent.filter((s) => s.url === url).map((s) => s.message.body), ["Finished Upper Body · 1 of 2 exercises", "Note on Bench press: Felt it in the left shoulder", "Updated Health & Safety"], "each device, in order");
  for (const s of w.sent) { assert.strictEqual(s.o.headers.TTL, "86400", "a phone that is off gets it for a day"); assert.strictEqual(s.o.headers.Urgency, "high"); assert.ok(/^vapid t=/.test(s.o.headers.Authorization)); assert.strictEqual(s.message.title, "Jane Smith"); }
  assert.deepStrictEqual(lines, ['push: {"alerts":3,"devices":2,"sent":6,"busy":0,"gone":0,"refused":0}'], "the logs: counts alone");
});

test("what a tap opens goes with each alert, and its own name: the same one sent again takes the first one's place", () => {
  assert.deepStrictEqual(fn.alertOf(DONE(1)), { title: "Jane Smith", body: "Finished Upper Body · 1 of 2 exercises", tag: uid(1), open: { k: "done", c: uid(901), t: uid(801) } });
  assert.deepStrictEqual(fn.alertOf(SKIP(2)), { title: "Jane Smith", body: "Skipped Conditioning · Knee is sore", tag: uid(2), open: { k: "skip", c: uid(901), t: uid(802) } });
  assert.deepStrictEqual(fn.alertOf(NOTE(3)).open, { k: "note", c: uid(901), t: uid(803), r: "r1", p: null }, "a typed note: the exercise's own, no post");
  assert.deepStrictEqual(fn.alertOf(NOTE(4, { post: "p7", media: "mp4", text: "" })), { title: "Jane Smith", body: "Video on Bench press", tag: uid(4), open: { k: "note", c: uid(901), t: uid(804), r: "r1", p: "p7" } });
  assert.deepStrictEqual(fn.alertOf(HEALTH(5)), { title: "Jane Smith", body: "Updated Health & Safety", tag: uid(5), open: { k: "health", c: uid(901) } }, "never what she wrote there: it may stand on a locked phone");
  const m = fn.alertOf(MOVE(6)); assert.deepStrictEqual(m.open, { k: "move", c: uid(901), t: uid(806) });
  assert.deepStrictEqual(m.when, { a: "Moved Full Body · to ", d: "2026-12-28", t: "17:30", z: "" }, "the day and the time as facts too: his phone writes them its own way (12 or 24-hour)");
  assert.strictEqual(fn.alertOf({ ...DONE(7), kind: "other" }), null, "a kind this copy does not know: no alert");
});

test("a move's day and time in words: the year only when it is another one, a time taken off said, a time the workout never had not", () => {
  const body = (x) => fn.alertOf(MOVE(1, x)).body, y = Number(new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", year: "numeric" }));
  const wd = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
  assert.strictEqual(body({ date: y + "-12-28", time: "17:30" }), "Moved Full Body · to " + wd(y + "-12-28") + " at 5:30 PM");
  assert.strictEqual(body({ date: y + "-12-28", time: "00:05" }), "Moved Full Body · to " + wd(y + "-12-28") + " at 12:05 AM"); assert.strictEqual(body({ date: y + "-12-28", time: "12:00" }), "Moved Full Body · to " + wd(y + "-12-28") + " at 12:00 PM");
  assert.strictEqual(body({ date: y + "-12-28", time: "" }), "Moved Full Body · to " + wd(y + "-12-28"), "no time, and none before");
  assert.strictEqual(body({ date: y + "-12-28", time: "", had: "17:30" }), "Moved Full Body · to " + wd(y + "-12-28") + ", no time", "its time taken off");
  assert.strictEqual(body({ date: (y + 1) + "-03-01", time: "09:00" }), "Moved Full Body · to " + wd((y + 1) + "-03-01") + ", " + (y + 1) + " at 9:00 AM");
});

test("long or odd words: one line of 300 letters at most, whole characters, no line empty", () => {
  const long = fn.alertOf(NOTE(1, { text: "🏋️".repeat(400) })).body;
  assert.ok([...long].length === 300 && long.endsWith("\u2026") && !/\uFFFD|[\uD800-\uDBFF]$/.test(long), long.slice(-6));
  assert.strictEqual(fn.alertOf(DONE(2, { title: "  ", name: "", rows: [{ done: true, setsDone: 1 }] })).body, "Finished Workout · 1 of 1 exercise"); assert.strictEqual(fn.alertOf(DONE(2, { name: " " })).title, "Client");
  assert.strictEqual(fn.alertOf(NOTE(3, { exercise: "", text: "Hi" })).body, "Note on Exercise: Hi"); assert.strictEqual(fn.alertOf(SKIP(4, { reason: "" })).body, "Skipped Conditioning");
  assert.strictEqual(fn.alertOf(DONE(5, { rows: null })).body, "Finished Upper Body · 0 of 0 exercises");
});

test("several skips or moves in one go are one alert, its tap that client's page; everything else is its own", () => {
  const g = fn.gather([SKIP(1), SKIP(2, { title: "Lower Body" }), DONE(3), SKIP(4, { client: uid(902), name: "Tom Brown" }), MOVE(5), MOVE(6), SKIP(7), NOTE(8), NOTE(9)]);
  assert.deepStrictEqual(g.map((x) => [x.message.title, x.message.body, x.events.length]), [["Jane Smith", "Skipped 3 workouts", 3], ["Jane Smith", "Finished Upper Body · 1 of 2 exercises", 1], ["Tom Brown", "Skipped Conditioning · Knee is sore", 1], ["Jane Smith", "Moved 2 workouts", 2], ["Jane Smith", "Note on Bench press: Felt it in the left shoulder", 1], ["Jane Smith", "Note on Bench press: Felt it in the left shoulder", 1]]);
  assert.deepStrictEqual(g[0].events, [uid(1), uid(2), uid(7)], "each of them reported"); assert.deepStrictEqual(g[0].message.open, { k: "client", c: uid(901) }); assert.strictEqual(g[0].message.tag, uid(1));
  assert.ok(!("when" in g[3].message), "no one day to write");
  const split = fn.gather([SKIP(1), SKIP(2, { todo: [CHROME] })]); assert.deepStrictEqual(split.map((x) => x.events.length), [1, 1], "one that waits for one device alone is not joined to one for all of them");
});

test("a push service too busy, down or silent: that device again later, the others sent; one gone is dropped; a refusal is not tried again", async () => {
  const A = [DONE(1), NOTE(2)];
  for (const st of [429, 500, 503, "silent", "cut"]) {
    const w = net({ alerts: A, devices: [dev(PHONE), dev(CHROME)], answer: (url) => (url === PHONE ? st : 201) });
    const { out, lines } = await quietly(async () => (await fn.handle(ask(), env, w.net)).json());
    assert.deepStrictEqual(out, { alerts: 2, devices: 2, sent: 2, busy: 2, gone: 0, refused: 0 }, String(st));
    assert.strictEqual(w.sent.filter((s) => s.url === PHONE).length, 1, "asked once: the rest wait with it");
    assert.deepStrictEqual(w.said().args.p_sent, [{ event: uid(1), again: [PHONE] }, { event: uid(2), again: [PHONE] }], "only that device again");
    assert.strictEqual(lines[0], "push: web.push.apple.com answered " + (st === "silent" || st === "cut" ? "nothing" : st));
  }
  for (const [st, first] of [["silent", []], ["cut", [PHONE]], [503, [PHONE]]]) { const w = net({ alerts: A.map((a) => ({ ...a, todo: [PHONE] })), answer: () => st }); await quietly(() => fn.handle(ask(), env, w.net)); assert.deepStrictEqual(w.said().args.p_sent, [{ event: uid(1), again: first }, { event: uid(2), again: [PHONE] }], st + ", for the second time: one that never answers may have rung the phone each time, so never a third; one that says no, or was never reached, surely has not"); }
  const second = net({ alerts: A, devices: [dev(PHONE)], answer: (url, n) => (n === 1 ? 503 : 201) }); await quietly(() => fn.handle(ask(), env, second.net));
  assert.deepStrictEqual(second.said().args.p_sent, [{ event: uid(1), again: [] }, { event: uid(2), again: [PHONE] }], "the first went, the second waits");
  for (const st of [404, 410, { status: 400, body: { reason: "BadWebPushToken" } }]) {
    const w = net({ alerts: A, devices: [dev(PHONE), dev(MAC)], answer: (url) => (url === PHONE ? st : 201) });
    const { out } = await quietly(async () => (await fn.handle(ask(), env, w.net)).json());
    assert.deepStrictEqual(out, { alerts: 2, devices: 2, sent: 2, busy: 0, gone: 1, refused: 0 }); assert.deepStrictEqual(w.said().args.p_gone, [PHONE]); assert.deepStrictEqual(w.said().args.p_sent.map((x) => x.again), [[], []]);
  }
  for (const st of [401, 403, 400, 413]) {
    const w = net({ alerts: A, answer: () => st }); const { out, lines } = await quietly(async () => (await fn.handle(ask(), env, w.net)).json());
    assert.deepStrictEqual(out, { alerts: 2, devices: 1, sent: 0, busy: 0, gone: 0, refused: 2 }, String(st)); assert.deepStrictEqual(w.said().args.p_sent.map((x) => x.again), [[], []], "the same again would be refused too"); assert.deepStrictEqual(w.said().args.p_gone, []); assert.strictEqual(lines[0], "push: web.push.apple.com answered " + st);
  }
  const keys = net({ alerts: A, devices: [{ endpoint: PHONE, p256dh: "short", auth: UA.auth }, dev(MAC)] }); await quietly(() => fn.handle(ask(), env, keys.net));
  assert.deepStrictEqual(keys.said().args.p_gone, [PHONE], "keys that can lock nothing: dropped");
  const odd = net({ alerts: A, devices: [dev("https://evil.example.com/1"), dev(MAC)] }); await quietly(() => fn.handle(ask(), env, odd.net));
  assert.deepStrictEqual(odd.sent.map((s) => s.url), [MAC, MAC], "an address no push service has: nothing is ever sent there");
});

test("an alert that waits for one device goes to that one alone; a repeat within one call keeps its place", async () => {
  const w = net({ alerts: [DONE(1, { todo: [CHROME] }), NOTE(2)], devices: [dev(PHONE), dev(CHROME)] }); const { out } = await quietly(async () => (await fn.handle(ask(), env, w.net)).json());
  assert.deepStrictEqual(out, { alerts: 2, devices: 2, sent: 3, busy: 0, gone: 0, refused: 0 });
  assert.deepStrictEqual(w.sent.filter((s) => s.url === PHONE).map((s) => s.message.tag), [uid(2)]); assert.deepStrictEqual(w.sent.filter((s) => s.url === CHROME).map((s) => s.message.tag), [uid(1), uid(2)]);
});

test("no key, a wrong one, a used one, no secret: nothing read, nothing sent, nothing said of anyone", async () => {
  for (const key of [undefined, "", "short", KEY.toUpperCase().replace(/[0-9]/g, "A"), KEY + "0", KEY.slice(1), { a: 1 }, KEY.slice(0, 63) + "'"]) {
    const { out } = await quietly(() => fn.handle(ask({ kind: "deliver", key }), env, async () => { throw new Error("no call"); })); assert.strictEqual(out.status, 400, JSON.stringify(key)); assert.deepStrictEqual(await out.json(), { error: "unknown" });
  }
  const used = net({ alerts: [DONE(1)], take: 400 }); const u = await quietly(async () => (await fn.handle(ask(), env, used.net)).json());
  assert.deepStrictEqual(u.out, { alerts: 0, devices: 0, sent: 0, busy: 0, gone: 0, refused: 0, error: "take" }); assert.deepStrictEqual(used.rpc.map((c) => c.name), ["push_take"]); assert.deepStrictEqual(used.sent, []); assert.deepStrictEqual(u.lines, ["push: push_take answered 400"]);
  const down = await quietly(async () => (await fn.handle(ask(), env, async (url, o) => silent(o))).json()); assert.strictEqual(down.out.error, "take", "the database silent: given up within its wait"); assert.deepStrictEqual(down.lines, ["push: push_take answered nothing"]);
  for (const bad of [undefined, PUB]) { const { out } = await quietly(() => fn.handle(ask(), (k) => (k === "VAPID_PRIVATE_KEY" ? bad : env(k)), async () => { throw new Error("no call"); })); assert.strictEqual(out.status, 503, "a missing or wrong secret: the key is not spent, the alert waits"); }
  const none = net({ alerts: [] }); const n = await quietly(async () => (await fn.handle(ask(), env, none.net)).json()); assert.strictEqual(n.out.alerts, 0); assert.deepStrictEqual(none.rpc.map((c) => c.name), ["push_take"], "nothing due: nothing to say");
  const nodev = net({ alerts: [DONE(1)], devices: [] }); await quietly(() => fn.handle(ask(), env, nodev.net)); assert.deepStrictEqual(nodev.said().args.p_sent, [{ event: uid(1), again: [] }], "no device left: done with");
  assert.strictEqual((await quietly(() => fn.handle(ask({ kind: "test", endpoint: PHONE }), env, async () => { throw new Error("no call"); }))).out.status, 401, "every other request still asks for a sign-in");
});

test("on Supabase the database is answered at once, the sending goes on after it; an answer push_done never got is one line in the logs", async () => {
  const w = net({ alerts: [DONE(1)], answer: () => 201 }), tasks = [], slow = async (url, o) => { await new Promise((r) => setTimeout(r, 60)); return w.net(url, o); };
  globalThis.EdgeRuntime = { waitUntil: (p) => tasks.push(p) };
  try {
    const { lines } = await quietly(async () => {
      const t0 = Date.now(), res = await fn.handle(ask(), env, slow), took = Date.now() - t0; assert.deepStrictEqual(await res.json(), { taken: true }); assert.ok(took < 55 && !w.sent.length, "answered before it reads or sends (" + took + " ms)");
      assert.strictEqual(tasks.length, 1); await tasks[0]; assert.strictEqual(w.sent.length, 1); assert.ok(w.said());
    }); assert.strictEqual(lines.length, 1);
  } finally { delete globalThis.EdgeRuntime; }
  const lost = net({ alerts: [DONE(1)], done: 500 }); const l = await quietly(async () => (await fn.handle(ask(), env, lost.net)).json()); assert.strictEqual(l.out.sent, 1); assert.strictEqual(l.lines[0], "push: push_done answered 500");
});

test("a test alert asked for as \"test2\" proves the clients' alerts can come too: refused with its own reason while alerts.sql has not been run, sent once it has; v398's own \"test\" as before", async () => {
  const world = (take) => { const w = { log: [] }; w.net = async (url, o) => { const n = url.split("/").pop(); w.log.push(n); if (n === "push_mine") return new Response(JSON.stringify([dev(PHONE)]), { status: 200 }); if (n !== "push_take") return new Response("", { status: 201 }); w.take = { args: JSON.parse(o.body), heads: Object.keys(o.headers).map((k) => k.toLowerCase()).sort() }; return take === "silent" ? silent(o) : new Response(JSON.stringify({ code: take === 404 ? "PGRST202" : "P0001" }), { status: take }); }; return w; };
  const go = async (w, kind, endpoint = PHONE) => { const { out, lines } = await quietly(async () => { const r = await fn.handle(ask({ kind, endpoint }, { apikey: "pk", authorization: "Bearer tok" }), env, w.net); return [r.status, await r.json()]; }); return [...out, lines]; };
  { const w = world(404); assert.deepStrictEqual(await go(w, "test2"), [503, { error: "not set up", why: "alerts" }, ["push: push_take is not there: alerts.sql has not been run"]]); assert.deepStrictEqual(w.log, ["push_mine", "push_take"], "nothing sent"); }
  for (const st of [400, 500, "silent"]) { const w = world(st), [status, body] = await go(w, "test2"); assert.deepStrictEqual([status, body.here, body.sent], [200, true, 1], String(st)); assert.deepStrictEqual(w.take, { args: { p_key: "" }, heads: ["apikey", "content-type"] }, "asked as the database's own call asks it, with a key that is none: nothing is taken"); }
  { const w = world(404), [status, body] = await go(w, "test"); assert.deepStrictEqual([status, body.sent, w.log.includes("push_take")], [200, 1, false], "an app still on v398"); }
  { const w = world(404), [status, body] = await go(w, "test2", MAC); assert.deepStrictEqual([status, body.here, w.log], [200, false, ["push_mine"]], "a device that is not this sign-in's"); }
});

test("one call sends for 90 seconds at most: what is left then goes with a later one, before the database gives it out anew; a record nobody could word costs only its own alert", async () => {
  assert.strictEqual(fn.DELIVER_WAIT, 90000); const w = net({ alerts: [DONE(1), NOTE(2), NOTE(3)] }), now = Date.now; let on = 0;
  Date.now = () => now() + on; try { const { out } = await quietly(async () => (await fn.handle(ask(), env, async (url, o) => { const r = await w.net(url, o); if (url === PHONE) on = 91000; return r; })).json()); assert.deepStrictEqual(out, { alerts: 3, devices: 1, sent: 1, busy: 2, gone: 0, refused: 0 }); } finally { Date.now = now; }
  assert.deepStrictEqual(w.said().args.p_sent, [{ event: uid(1), again: [] }, { event: uid(2), again: [PHONE] }, { event: uid(3), again: [PHONE] }]);
  const odd = net({ alerts: [DONE(1, { rows: [{ done: true, setsDone: { toString: 1 } }] }), NOTE(2)] }), o = await quietly(async () => (await fn.handle(ask(), env, odd.net)).json());
  assert.deepStrictEqual(o.out, { alerts: 2, devices: 1, sent: 1, busy: 0, gone: 0, refused: 0 }); assert.strictEqual(o.lines[0], "push: one alert could not be worded"); assert.deepStrictEqual(odd.said().args.p_sent, [{ event: uid(1), again: [] }, { event: uid(2), again: [] }], "done with, not given out again");
});

test("the logs hold no name, no words, no address and no key", async () => {
  const w = net({ alerts: [DONE(1), SKIP(2), MOVE(3), NOTE(4), HEALTH(5)], devices: [dev(PHONE), dev(MAC), dev(CHROME), dev("https://evil.example.com/1"), { ...dev("https://web.push.apple.com/keys"), auth: "x" }], answer: (url) => (url === PHONE ? 503 : url === MAC ? 410 : url === CHROME ? 403 : 201) });
  const { lines } = await quietly(() => fn.handle(ask(), env, w.net)); const all = lines.join("\n"); assert.ok(lines.length >= 5, all);
  for (const x of ["Jane", "Smith", "Upper Body", "Conditioning", "Full Body", "Bench", "shoulder", "Knee", "phone-1", "mac-2", "chrome-3", KEY, SECRET, uid(901)]) assert.ok(!all.includes(x), x + " in: " + all);
});

test("alerts.sql calls this project's own function with the app's own publishable key, and opens nothing but its three rules", () => {
  const sql = read("supabase/alerts.sql"), main = read("app/main.js");
  const url = /SUPABASE_URL = "([^"]+)"/.exec(main)[1], key = /SUPABASE_KEY = "([^"]+)"/.exec(main)[1];
  assert.ok(sql.includes("'" + url + "/functions/v1/push'"), "the function's address"); assert.ok(key.startsWith("sb_publishable_") && sql.includes("'" + key + "'"), "the publishable key, no secret one"); assert.ok(!/sb_secret|service_role|eyJ/.test(sql));
  const open = { push_take: "anon", push_done: "anon", client_moved: "authenticated" }, names = [...sql.matchAll(/^create or replace function (\w+)\(/gm)].map((m) => m[1]); assert.ok(names.length >= 11, names.join());
  for (const f of names) {
    const rev = new RegExp("^revoke execute on function " + f + "\\([^;]*\\) from ([^;]+);", "m").exec(sql); assert.ok(rev, f + " is closed first"); const shut = rev[1].split(/,\s*/);
    assert.ok(shut.includes("public"), f); for (const role of ["anon", "authenticated"]) if (open[f] !== role) assert.ok(shut.includes(role), f + " closed to " + role);
    const g = [...sql.matchAll(new RegExp("^grant execute on function " + f + "\\([^;]*\\) to ([^;]+);", "gm"))].map((m) => m[1]); assert.deepStrictEqual(g, open[f] ? [open[f]] : [], f);
    const head = new RegExp("function " + f + "\\([\\s\\S]*?as \\$\\$").exec(sql)[0]; assert.ok(/set search_path = public/.test(head), f + ": its own search path");
  }
  for (const t of ["ft_alerts", "ft_push_calls", "ft_told"]) { assert.ok(new RegExp("alter table " + t + " enable row level security").test(sql), t); assert.ok(new RegExp("revoke all on (table )?" + t + " from [^;]*anon[^;]*authenticated").test(sql), t + " closed to the app"); }
});

// ---------- the app's side: made-up people on his phone, or on a client's ----------
const day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return fns.localIso(d); }, ago = (min) => new Date(Date.now() - min * 60e3).toISOString(), TPL = "00000000-0000-4000-8000-0000000000f1";
const ex = (id, name, x) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb", ...x });
const W = (id, x) => ({ id, clientId: "c1", title: "Full Body", date: day(2), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex(id + "r", "Squat")], ...x });
const MOVED = (min, from = {}) => ({ movedAt: ago(min), movedBy: "client", movedFrom: { date: day(1), time: "", to: day(2) + " ", ...from } });   // from tomorrow to the day W stands on
const start = (clientMode, sb) => {
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); app.reset(); setClockPick(null);
  app.set({ ...(sb ? { sb, backend: clientMode ? fns.clientBackend : fns.cloudBackend } : {}), signedIn: true, clientMode, myClientId: clientMode ? "c1" : null, tab: "workouts", view: { name: "clients" }, renderedTraining: null });
  maps.clients.set("c1", { id: "c1", name: "Jane Smith", email: "jane@example.com", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [] });
};
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const clone = (x) => JSON.parse(JSON.stringify(x)), rowWords = (it) => { const w = fns.ibWords(it); return w.lead + (w.rest ? w.sep + w.rest : ""); };

test("each alert says word for word what the Inbox's row of it says: 700 made-up workouts, every kind", () => {
  // what alert_facts (alerts.sql, on a real Postgres: alerts.mjs) hands the function for what a row of the Inbox stands for
  const facts = ({ k, t, x, c }) => {
    const p = x && x.post, v = { event: uid(1), client: c.id, name: c.name, training: t.id, title: t.title || "" };
    if (k === "done") return { ...v, kind: k, rows: t.rows.filter((r) => r && typeof r === "object").map((r) => ({ done: r.done, setsDone: r.setsDone, repsDone: r.repsDone })) };
    if (k === "skip") return { ...v, kind: k, reason: t.skipReason || "" };
    if (k === "move") return { ...v, kind: k, date: t.date, time: t.time || "", had: t.movedFrom.time || "" };
    return { ...v, kind: "note", row: x.r.id, post: p ? p.id : null, gym: t.kind === "gym", exercise: x.r.name || "", text: (p ? p.text : x.r.clientNote) || "", media: (p && p.video && p.video.type) || "" };
  };
  let z = 7; const rnd = (n) => { z = (z * 48271) % 2147483647; return z % n; }, of = (...l) => l[rnd(l.length)];
  start(false); maps.clients.set("c2", { id: "c2", name: "Tom Brown", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [] });
  const title = () => of("Upper Body", "Legs & Core", "  Push  ", "", null, undefined, "Day 3 \u00b7 Pull", "Żaneta\u2019s day 💪"), name = () => of("Bench press", " Row ", "", null, "90/90 hip switch");
  for (let n = 0; n < 700; n++) {
    const id = "w" + n, rows = Array.from({ length: 1 + rnd(5) }, (_, i) => ex(id + "r" + i, name(), { done: of(true, false, undefined), setsDone: of(0, 1, 3, 4, 25, "2", "", null, undefined, -1), repsDone: of([], ["8"], [null, "10"], ["", " "], undefined, [0]) })), k = n % 5;
    const t = W(id, { title: title(), rows, date: day(rnd(20)) }); if (k === 0) Object.assign(t, { completedAt: ago(5 + n), completedBy: "client" });
    if (k === 1) Object.assign(t, { skippedAt: ago(5 + n), skipReason: of("Knee is sore", "", undefined, " Travelling ") });
    if (k === 2) { t.time = of("17:30", "00:05", "12:00", "", undefined); Object.assign(t, MOVED(5 + n, { date: day(30), time: of("", "09:00"), to: t.date + " " + (t.time || "") })); }
    if (k === 3) Object.assign(rows[0], { clientNote: of("Felt it in the left shoulder", "Too heavy?", "  two lines\nof it "), clientNoteBy: "client", clientNoteAt: ago(5 + n) });
    if (k === 4) rows[0].posts = [{ id: "p" + n, at: ago(5 + n), by: "client", ...of({ text: "Is this right?" }, { video: { secs: 9, w: 9, h: 16, type: "mp4" } }, { text: "Slow one", video: { secs: 9, w: 9, h: 16, type: "webm" } }, { video: { secs: 0, w: 9, h: 9, type: "jpg" } }) }];
    maps.trainings.set(id, t);
  }
  const gym = "67796d00" + "c2".slice(8); maps.trainings.set(gym, { id: gym, clientId: "c2", kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0, posts: [{ id: "g1", at: ago(1), by: "client", text: "Hotel gym" }, { id: "g2", at: ago(2), by: "client", video: { secs: 9, w: 9, h: 16, type: "mp4" } }, { id: "g3", at: ago(3), by: "client", text: "The rack", video: { secs: 0, w: 9, h: 9, type: "jpg" } }] }] });
  const seen = {}, sameYear = new Date().getFullYear() === Number(new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles", year: "numeric" }));
  for (const it of fns.inboxItems()) {
    const a = facts(it), said = fn.alertOf(a); seen[it.k] = (seen[it.k] || 0) + 1;
    if (it.k === "move" && !sameYear) continue;                      // (the hours in which the new year has begun here and not in Los Angeles)
    assert.strictEqual(said.body, rowWords(it), JSON.stringify(a)); assert.strictEqual(said.title, it.c.name);
  }
  assert.ok(seen.done >= 100 && seen.skip >= 100 && seen.move >= 100 && seen.note >= 100 && seen.vid >= 50, JSON.stringify(seen));
});

// ---------- the worker (sw.js), on its own ----------
function worker({ clock = "", open: slow = null } = {}) {
  const src = read("sw.js"), listeners = {}, w = { shown: [], puts: [], order: [], wins: [], opened: [], refuse: false };
  const win = (url) => ({ url, postMessage: (m) => { w.order.push("told " + url); (w.told = w.told || []).push(m); }, focus: async () => { if (w.refuse) throw new TypeError("WindowClient focus failed"); w.order.push("focus " + url); } });
  const self = { location: { href: "https://app.fialafitness.com/sw.js" }, addEventListener: (t, f) => { listeners[t] = f; }, registration: { scope: "https://app.fialafitness.com/", showNotification: async (title, o) => { w.shown.push({ title, ...o, ms: Date.now() - w.t0 }); } }, clients: { matchAll: async () => w.wins.map(win), openWindow: async (u) => { w.order.push("open " + u); } } };
  const cache = { match: async (k) => (k === "/clock" && clock !== null ? (clock === "never" ? new Promise(() => {}) : clock ? new Response(clock) : undefined) : undefined), put: async (k, res) => { w.puts.push({ k, v: JSON.parse(await res.text()) }); w.order.push("noted"); }, delete: async () => true, keys: async () => [] };
  new Function("self", "caches", "fetch", "Request", "Response", "URL", "setTimeout", src)(self, { open: async () => (slow ? new Promise((r) => { if (slow !== "never") setTimeout(() => r(cache), slow); }) : cache), keys: async () => [], match: async () => null, delete: async () => true }, async () => new Response(""), Request, Response, URL, setTimeout);
  const fire = async (type, ev) => { const wait = []; w.t0 = Date.now(); listeners[type]({ ...ev, waitUntil: (p) => wait.push(p) }); await Promise.all(wait); };
  w.push = (d) => fire("push", { data: { json: () => clone(d) } }); w.tap = (d) => fire("notificationclick", { notification: { data: clone(d), close: () => { w.order.push("closed"); } } }); return w;
}
const APP = "https://app.fialafitness.com/";

test("a moved workout's alert is written on the phone, its day and time as the app writes them there, 12 or 24-hour as he picked", async () => {
  start(false); const y = new Date().getFullYear();
  for (const clock of ["12", "24", ""]) for (const [date, time, had] of [[day(3), "17:30", ""], [day(1), "00:05", ""], [day(9), "", "17:30"], [day(9), "", ""], [(y + 1) + "-03-01", "12:00", "09:00"]]) {
    const w = worker({ clock }); setClockPick(clock || null);
    await w.push(fn.alertOf(MOVE(1, { date, time, had }))); const t = W("w1", { date, ...(time ? { time } : {}), ...MOVED(1, { time: had }) });
    assert.strictEqual(w.shown[0].body, "Moved Full Body \u00b7 to " + fns.movedTo(t), [clock, date, time].join()); if (clock === "24" && time === "17:30") assert.ok(/ at 17:30$/.test(w.shown[0].body), w.shown[0].body);
  }
  setClockPick(null);
  const m = fn.alertOf(MOVE(1)); for (const w of [worker({ clock: "never" }), worker({ open: "never" })]) { await w.push(m); assert.strictEqual(w.shown.length, 1); assert.ok(w.shown[0].ms < 1500, "its own words late: the function's stand, a second at most (" + w.shown[0].ms + ")"); }
  const bad = worker(); await bad.push({ ...m, when: { a: "x", d: "soon", t: "17:30", z: "" } }); assert.strictEqual(bad.shown[0].body, m.body, "a day it cannot read: the function's words");
  for (const a of [DONE(1), NOTE(2), HEALTH(3)].map(fn.alertOf)) { const w = worker({ open: "never" }); await w.push(a); const { ms, ...o } = w.shown[0]; assert.deepStrictEqual(o, { title: a.title, body: a.body, tag: a.tag, icon: "./icon-192.png", data: { url: "./", open: a.open } }); assert.ok(ms < 300, "every other alert at once"); }
});

test("a tap: noted for the page, told to the pages open now, then the app comes up; within WebKit's two seconds whatever the phone's store does", async () => {
  const a = fn.alertOf(NOTE(1, { post: "p1" })), data = { url: "./", open: a.open };
  { const w = worker(); await w.tap(data); assert.deepStrictEqual(w.order, ["closed", "noted", "open " + APP], "Fiala closed: noted before it starts"); assert.strictEqual(w.puts[0].k, "/push-open"); assert.deepStrictEqual(w.puts[0].v.open, a.open); assert.ok(Math.abs(w.puts[0].v.at - Date.now()) < 3000); }
  { const w = worker(); w.wins = ["https://example.com/", APP, APP + "?x"]; await w.tap(data); assert.deepStrictEqual(w.order, ["closed", "noted", "told " + APP, "told " + APP + "?x", "focus " + APP], "open: told, then brought up; another site's page never told"); assert.deepStrictEqual(w.told[0], { type: "open", open: a.open, at: w.puts[0].v.at }, "the same tap, by the same moment"); }
  { const w = worker(); w.wins = [APP]; w.refuse = true; await w.tap(data); assert.strictEqual(w.order.pop(), "open " + APP, "a page that will not come up: a new one"); }
  { const w = worker({ open: "never" }); w.wins = [APP]; const t0 = Date.now(); await w.tap(data); assert.strictEqual(w.order.pop(), "focus " + APP); assert.ok(Date.now() - t0 < 1300, "the store silent: 0.8 s at most"); }
  { const w = worker(); w.wins = [APP]; await w.tap({ url: "./" }); assert.deepStrictEqual(w.order, ["closed", "focus " + APP], "a test alert: brought up, nothing noted, nothing told"); }
  for (const url of ["https://example.com/x", "https://app.fialafitness.com.example.com/", "//example.com", "javascript:alert(1)"]) { const w = worker(); await w.tap({ url, open: a.open }); assert.strictEqual(w.order.pop(), "open " + APP, "only the app's own pages: " + url); }
});

test("his app and his worker speak of the same places: the tap's note, the clock's, the message", () => {
  const main = read("app/main.js"), sw = read("sw.js"); assert.ok(/META = "fiala-meta"/.test(sw));
  for (const [there, here2] of [['c.put("/push-open"', 'c.match("/push-open")'], ['c.match("/clock")', 'c.put("/clock"'], ['type: "open", open, at', 'm.type === "open"']]) { assert.ok(sw.includes(there), there); assert.ok(main.includes(here2), here2); }
  assert.ok(main.includes('caches.open("fiala-meta")'));
});

// ---------- Moved in his Unread and Inbox ----------
test("a workout a client moved is news in Unread and the Inbox until he reads it, while it is still to do; moved again, news again", () => {
  start(false); const t = W("w1", { time: "17:30", rows: [], ...MOVED(3) }), c = maps.clients.get("c1"); maps.trainings.set("w1", t);   // (no rows: the stand-in page draws no card)
  const kinds = () => fns.inboxItems().map((it) => it.k + ":" + it.t.id); assert.deepStrictEqual(kinds(), ["move:w1"]);
  const it = fns.inboxItems()[0]; assert.deepStrictEqual(fns.ibWords(it), { lead: "Moved Full Body", rest: "to " + fns.movedTo(t), sep: " \u00b7 " }); assert.ok(/ at 5:30\sPM$/.test(fns.movedTo(t)), fns.movedTo(t));
  assert.deepStrictEqual(fns.unreadOf(fns.clientNews(c)).map((x) => x.k), ["move"]);
  for (const [x, want] of [[{ completedAt: ago(1), completedBy: "client" }, ["done:w1"]], [{ skippedAt: ago(1) }, ["skip:w1"]], [{ date: day(-3) }, ["miss:w1"]], [{ movedBy: "coach" }, []], [{ movedAt: "" }, []], [{ title: "", rows: [] }, []]]) { maps.trainings.set("w1", { ...t, ...x }); assert.deepStrictEqual(kinds(), want, JSON.stringify(x)); }
  maps.trainings.set("w1", t); fns.go({ name: "training", id: "w1" }); assert.deepStrictEqual(kinds(), [], "opened: read"); assert.deepStrictEqual(c.seenOther, [fns.moveMark(t)]);
  Object.assign(t, MOVED(1)); assert.deepStrictEqual(kinds(), ["move:w1"], "moved again");
  app.set({ clientMode: true, myClientId: "c1" }); assert.deepStrictEqual(fns.herUnread(c), [], "her own app never lists it");
});

test("a move is news part by part, as the server's move_stands: while the day, or the time, is as the client put it and not as it was before; what the coach has changed since never hides the other", () => {
  start(false); const kinds = (x, from) => { maps.trainings.set("w1", W("w1", { date: day(3), ...MOVED(3, from), ...x })); return fns.inboxItems().map((it) => it.k); }, each = (from, list) => { for (const [x, news, why] of list) assert.deepStrictEqual(kinds(x, from), news ? ["move"] : [], JSON.stringify(from) + ": " + why); };
  each({ time: "17:30", to: day(3) + " 17:30" }, [[{ time: "17:30" }, 1, "the day, where it was put"], [{ time: "08:00" }, 1, "another time since: the day still stands"], [{ time: "" }, 1, "its time taken off since"], [{ date: day(6), time: "17:30" }, 0, "another day since"], [{ date: day(1), time: "17:30" }, 0, "back where it was"], [{ date: day(1), time: "08:00" }, 0, "back on its day, his own time"]]);
  each({ date: day(3), time: "09:00", to: day(3) + " 17:30" }, [[{ time: "17:30" }, 1, "the time"], [{ date: day(6), time: "17:30" }, 1, "another day since: the time still stands"], [{ time: "08:00" }, 0, "another time since"], [{ time: "" }, 0, "taken off since"], [{ time: "09:00" }, 0, "back as it was"]]);
  each({ date: day(3), time: "09:00", to: day(3) + " " }, [[{}, 1, "its time taken off"], [{ time: "17:30" }, 1, "...and another one set"], [{ time: "09:00" }, 0, "...and the same one set again: as it was"], [{ date: day(6) }, 1, "another day since: still off"]]);
  each({ time: "", to: day(3) + " " }, [[{}, 1, "a day, no time"], [{ time: "08:00" }, 1, "a first time since"], [{ date: day(4), time: "08:00" }, 0, "another day since, and a first time"], [{ date: day(1), time: "08:00" }, 0, "back on its day with a first time: no move (his word of 21 Dec 2026)"]]);
  each({ time: "17:30", to: day(3) + " 18:00" }, [[{ time: "18:00" }, 1, "both"], [{ date: day(1), time: "18:00" }, 1, "the day back: the time still"], [{ time: "17:30" }, 1, "the time back: the day still"], [{ date: day(1), time: "17:30" }, 0, "both back"], [{ date: day(6), time: "08:00" }, 0, "both changed since"]]);
  for (const from of [null, {}, { date: day(1) }, { to: "" }]) { maps.trainings.set("w1", { ...W("w1", { date: day(3) }), movedAt: ago(1), movedBy: "client", movedFrom: from }); assert.deepStrictEqual(fns.inboxItems(), [], "marks in no shape of ours: " + JSON.stringify(from)); }
  assert.deepStrictEqual([kinds({ rows: [ex("a", "Squat", { setsDone: 1, repsDone: ["8"], loggedAt: ago(1) }), ex("b", "Row")] }, { to: day(3) + " " }), fns.todoState(maps.trainings.get("w1"))], [["move"], "going"], "begun a moment ago: still to do");
});

test("his own change of its day or time ends the news; his other changes and the merges keep it; a copy never carries it", async () => {
  const marks = (t) => ["movedAt", "movedBy", "movedFrom"].filter((k) => t[k] !== undefined).length;
  for (const [what, f] of [["Reschedule", () => fns.moveWorkout("w1", day(6))], ["the time's wheel", () => fns.setTime("w1", "08:00")], ["Remove Time", () => fns.setTime("w1", "")]]) { start(false); maps.trainings.set("w1", W("w1", { time: "17:30", ...MOVED(3) })); assert.strictEqual(f(), true, what); assert.strictEqual(marks(maps.trainings.get("w1")), 0, what); }
  start(false); maps.trainings.set("w1", W("w1", { time: "17:30", inPerson: true, fromTemplate: "x", ...MOVED(3) })); const copy = maps.trainings.get(fns.addTraining("c1", maps.trainings.get("w1"), day(8), true, "17:30")); assert.strictEqual(marks(copy), 0, "a copy");
  // saved from a copy that had not heard of the move: the server's stands; his own new day: gone there too
  const sb = makeSupabase(); start(false, sb); const mine = W("w1", { title: "Legs" }), moved = { ...clone(mine), date: day(4), ...MOVED(2, { date: day(2) }) };
  maps.trainings.set("w1", mine); sb.seed("ft_trainings", "w1", moved); mine.rows[0].reps = "10"; await fns.cloudBackend.set("trainings", "w1", clone(mine)); let there = sb.tables.ft_trainings.get("w1").data;
  assert.deepStrictEqual([there.movedAt, there.movedBy, there.movedFrom, there.date, there.rows[0].reps], [moved.movedAt, "client", moved.movedFrom, day(4), "10"]); assert.strictEqual(marks(maps.trainings.get("w1")), 3, "here too");
  fns.moveWorkout("w1", day(9)); await fns.cloudBackend.set("trainings", "w1", clone(maps.trainings.get("w1"))); there = sb.tables.ft_trainings.get("w1").data; assert.strictEqual(marks(there), 0); assert.strictEqual(there.date, day(9)); await settle();
  // from a device that has not heard of the client's move: his own part stands, and what the client changed beside it is still news; the marks go only where he has seen them
  const his = async (t, c) => { const s = makeSupabase(); start(false, s); const C = { ...maps.clients.get("c1"), id: uid(901), ...c }; maps.clients.clear(); s.seed("ft_clients", C.id, C); s.seed("ft_trainings", uid(801), { ...t, id: uid(801), clientId: C.id }, { client_id: C.id }); await fns.syncDownNow(); await settle(); return { put: (x) => s.seed("ft_trainings", uid(801), { ...x, id: uid(801), clientId: C.id }, { client_id: C.id }), there: () => s.tables.ft_trainings.get(uid(801)).data, here: () => maps.trainings.get(uid(801)), C }; };
  { const h = await his(W("x", { date: day(1), time: "17:30" })); h.put(W("x", { date: day(2), time: "17:30", ...MOVED(60, { to: day(2) + " 17:30" }) })); fns.moveWorkout(uid(801), day(9)); await settle(); assert.deepStrictEqual([h.there().date, h.there().time, h.here().date], [day(9), "17:30", day(9)]); assert.deepStrictEqual(fns.inboxItems(), [], "the day he has given it himself: no news of the client's"); }
  { const h = await his(W("x", { date: day(1), time: "17:30" })); h.put(W("x", { date: day(2), time: "17:30", ...MOVED(60, { time: "17:30", to: day(2) + " 17:30" }) })); assert.strictEqual(fns.setTime(uid(801), "06:00", "17:30"), true); await settle(); for (const t of [h.there(), h.here()]) assert.deepStrictEqual([t.date, t.time, marks(t)], [day(2), "06:00", 3], "his time, the client's day"); assert.deepStrictEqual(fns.inboxItems().map((it) => fns.ibWords(it).rest), ["to " + fns.movedTo(h.here())]); assert.ok(/ at 6:00\sAM$/.test(fns.movedTo(h.here()))); }
  { const from = { time: "17:30" }, one = MOVED(60, { ...from, to: day(2) + " 17:30" }), h = await his(W("x", { date: day(2), time: "17:30", ...one })), two = MOVED(1, { date: day(2), ...from, to: day(4) + " 17:30" }); h.put(W("x", { date: day(4), time: "17:30", ...two })); assert.strictEqual(fns.setTime(uid(801), "06:00", "17:30"), true); assert.strictEqual(marks(h.here()), 0, "the move he sees: done with"); await settle(); for (const t of [h.there(), h.here()]) assert.deepStrictEqual([t.date, t.time, t.movedAt, t.movedFrom], [day(4), "06:00", two.movedAt, two.movedFrom], "moved again meanwhile: that one is news"); }
  { const h = await his(W("x", { date: day(2), time: "17:30", ...MOVED(60, { time: "17:30", to: day(2) + " 17:30" }) })); h.put({ ...clone(h.there()), title: "Legs" }); assert.strictEqual(fns.setTime(uid(801), "06:00", "17:30"), true); await settle(); for (const t of [h.there(), h.here()]) assert.deepStrictEqual([t.title, t.time, marks(t)], ["Legs", "06:00", 0], "something else saved there meanwhile: the move he has seen stays done with"); }
  // a backup from before the client took the finish back and moved it: the day here stands, and what says who moved it with it
  { const h = await his(W("x", { date: day(3), time: "17:30", ...MOVED(60, { date: day(0), time: "17:30", to: day(3) + " 17:30" }) })), plan = fns.planRestore({ app: "fiala-trainings", format: 1, exported: ago(600), clients: { [h.C.id]: clone(h.C) }, trainings: { [uid(801)]: W("x", { id: uid(801), clientId: h.C.id, date: day(0), time: "17:30", completedAt: ago(900), completedBy: "client" }) } });
    fns.applyRestore(plan); await settle(); for (const t of [h.here(), h.there()]) assert.deepStrictEqual([t.date, t.completedAt || null, marks(t)], [day(3), null, 3], "restored"); assert.deepStrictEqual(fns.inboxItems().map((it) => it.k), ["move"]); }
});

// ---------- the client's phone: a move of their own, told once it is saved ----------
const refuse = (code) => () => { throw Object.assign(new Error("not allowed"), { code }); };
const her = (rules = {}) => {                                        // their phone with one workout (in two days, 17:30), and a server that takes all it is sent, or answers by `rules`
  const sb = makeSupabase(), calls = [], told = () => calls.filter((c) => c[0] === "client_moved");
  for (const n of ["client_move_training", "client_set_time", "client_row_note", "client_row_post", "client_moved"]) sb.rpcs[n] = async (a) => { calls.push([n, ...Object.values(a).slice(1)]); return rules[n] ? rules[n](a) : null; };
  start(true, sb); maps.newTimes.clear(); maps.trainings.set("w1", W("w1", { time: "17:30" }));
  return { sb, names: () => calls.map((c) => c[0]), told: () => told().map((c) => c.slice(1, 5)), ids: () => told().map((c) => c[5]), again: () => told().map((c) => c[6]), send: () => fns.clientBackend.set("trainings", "w1", clone(maps.trainings.get("w1"))), t: () => maps.trainings.get("w1") };
};
const waits = () => { const m = maps.pendingMoved.get("w1"); if (!m) return null; assert.ok(typeof m.id === "string" && m.id.length > 8 && m.id.length <= 60, "a number of its own: " + m.id); return [m.date, m.time, m.to.date, m.to.time]; };   // what is still to tell: from where, to where

test("a client's move is told after its day and time are saved, from where it stood to where they put it; back there, or a first time set, tells nothing", async () => {
  { const h = her(); assert.strictEqual(fns.applyReschedule("w1", day(5)), true); fns.setTime("w1", "18:00", "17:30"); assert.deepStrictEqual(waits(), [day(2), "17:30", day(5), "18:00"]); const { id } = maps.pendingMoved.get("w1");
    await h.send(); assert.deepStrictEqual(h.names(), ["client_move_training", "client_set_time", "client_moved"]); assert.deepStrictEqual(h.told(), [[day(2), "17:30", day(5), "18:00"]]); assert.deepStrictEqual([h.ids(), h.again()], [[id], [false]]); assert.strictEqual(maps.pendingMoved.size, 0);
    const rule = /function client_moved\(([^)]+)\)/.exec(read("supabase/alerts.sql"))[1].split(",").map((x) => x.trim().split(" ")[0]); assert.deepStrictEqual(Object.keys(h.sb.log.find((l) => l.rpc === "client_moved").args), rule, "the server's rule finds its values by these names"); }
  { const h = her(); fns.applyReschedule("w1", day(5)); const { id } = maps.pendingMoved.get("w1"); fns.applyReschedule("w1", day(7)); assert.deepStrictEqual(waits(), [day(2), "17:30", day(7), "17:30"], "moved twice before it was sent"); assert.notStrictEqual(maps.pendingMoved.get("w1").id, id, "another telling"); fns.applyReschedule("w1", day(2)); assert.strictEqual(waits(), null, "back where it was"); await h.send(); assert.deepStrictEqual(h.told(), []); }
  { const h = her(); fns.setTime("w1", "", "17:30"); await h.send(); assert.deepStrictEqual(h.told(), [[day(2), "17:30", day(2), ""]], "its time taken off"); }
  { const h = her(); h.t().date = day(-2); assert.strictEqual(fns.doToday("w1"), true); await h.send(); assert.deepStrictEqual(h.told(), [[day(-2), "17:30", day(0), "17:30"]], "Do it today"); }
  { const h = her(); delete h.t().time; fns.applyReschedule("w1", day(5)); fns.setTime("w1", "18:00", ""); assert.deepStrictEqual(waits(), [day(2), "", day(5), ""], "a first time on the new day: the move alone"); fns.applyReschedule("w1", day(2)); assert.strictEqual(waits(), null, "back on its day, now with a first time: no move"); await h.send(); assert.deepStrictEqual(h.told(), []); }
  { const h = her(); fns.applyReschedule("w1", day(5)); h.t().date = day(8); fns.applyReschedule("w1", day(2)); assert.deepStrictEqual(waits(), [day(8), "17:30", day(2), "17:30"], "moved on by the coach before it was told, then put back: news, from the day he had put it on"); await h.send(); assert.strictEqual(h.told().length, 1); }
  { const h = her(); fns.applyReschedule("w1", day(5)); h.t().time = "08:00"; fns.applyReschedule("w1", day(7)); assert.deepStrictEqual(waits(), [day(2), "08:00", day(7), "08:00"], "the coach's own time there since: each part from where he knows it"); fns.applyReschedule("w1", day(2)); assert.strictEqual(waits(), null, "back on its day: his time is his own"); }
  { const h = her(); fns.setTime("w1", "09:00", "17:30"); fns.setTime("w1", "08:00", "09:00"); assert.deepStrictEqual(waits(), [day(2), "17:30", day(2), "08:00"], "its time changed twice before it was sent: from the first"); fns.setTime("w1", "17:30", "08:00"); assert.strictEqual(waits(), null, "back at its time"); await h.send(); assert.deepStrictEqual(h.told(), []); }
  { const h = her(); fns.setTime("w1", "", "17:30"); fns.setTime("w1", "09:00", ""); fns.applyReschedule("w1", day(5)); fns.applyReschedule("w1", day(2)); assert.deepStrictEqual(waits(), [day(2), "17:30", day(2), "09:00"], "its time taken off and another set, then moved and back on its day: the time is still news, from the one he knows"); await h.send(); assert.strictEqual(h.told().length, 1); }
  { const h = her(); fns.setTime("w1", "", "17:30"); assert.deepStrictEqual(waits(), [day(2), "17:30", day(2), ""]); fns.setTime("w1", "17:30", ""); await h.send(); assert.deepStrictEqual(h.told(), [[day(2), "17:30", day(2), ""]], "its time taken off by a slip and set again: said as it was, the server finds it where it stood (move_stands)"); }
  start(false); maps.trainings.set("w1", W("w1", { time: "17:30" })); fns.moveWorkout("w1", day(5)); fns.setTime("w1", "18:00", "17:30"); assert.strictEqual(maps.pendingMoved.size, 0, "the coach's own app tells nobody");
  await settle();
});

test("a first time put right within ten minutes is still a first time (his word of 21 Dec 2026: a time set is no news); later, on another day, or once he has changed it, a change of it is a move", async () => {
  const now = Date.now, later = (ms, f) => { Date.now = () => now() + ms; try { return f(); } finally { Date.now = now; } }, first = () => { const h = her(); delete h.t().time; fns.setTime("w1", "09:00", ""); return h; };
  { const h = first(); fns.setTime("w1", "09:15", ""); assert.strictEqual(waits(), null, "the wheel still turning"); fns.setTime("w1", "09:30", "09:15"); later(590e3, () => fns.setTime("w1", "10:00", "09:30")); assert.strictEqual(waits(), null, "the wheel opened again"); await h.send(); assert.deepStrictEqual(h.names(), ["client_set_time"]); }
  first(); later(610e3, () => fns.setTime("w1", "10:00", "09:00")); assert.deepStrictEqual(waits(), [day(2), "09:00", day(2), "10:00"], "ten minutes later");
  first(); later(400e3, () => fns.setTime("w1", "09:30", "09:00")); later(610e3, () => fns.setTime("w1", "10:00", "09:30")); assert.deepStrictEqual(waits(), [day(2), "09:30", day(2), "10:00"], "ten minutes from the first, not from the last");
  first(); fns.applyReschedule("w1", day(5)); fns.setTime("w1", "10:00", "09:00"); assert.deepStrictEqual(waits(), [day(2), "09:00", day(5), "10:00"], "moved to another day meanwhile");
  { const h = first(); h.t().time = "11:00"; fns.setTime("w1", "12:00", "11:00"); assert.deepStrictEqual(waits(), [day(2), "11:00", day(2), "12:00"], "his own time put there meanwhile"); }
  // a first time put on a workout they have just moved goes out in that move's own alert ("Moved · to Wed at 5:30 PM"), so a change of it is news: he would stand there at the old time
  const moved = async () => { const h = her(); delete h.t().time; fns.applyReschedule("w1", day(5)); fns.setTime("w1", "17:00", ""); fns.setTime("w1", "17:30", ""); assert.deepStrictEqual(waits(), [day(2), "", day(5), ""], "the move alone"); await h.send(); assert.strictEqual(h.told().length, 1); return h; };
  { const h = await moved(); later(120e3, () => fns.setTime("w1", "09:00", "17:30")); assert.deepStrictEqual(waits(), [day(5), "17:30", day(5), "09:00"], "another time two minutes on"); await h.send(); assert.strictEqual(h.told().length, 2); later(180e3, () => fns.setTime("w1", "", "09:00")); assert.deepStrictEqual(waits(), [day(5), "09:00", day(5), ""], "and taken off again"); }
  { const h = her(); fns.setTime("w1", "", "17:30"); await h.send(); fns.setTime("w1", "17:30", ""); await h.send(); assert.strictEqual(h.told().length, 1, "their time taken off, and the same one set again"); later(120e3, () => fns.setTime("w1", "", "17:30")); assert.deepStrictEqual(waits(), [day(2), "17:30", day(2), ""], "taken off once more: told"); }
  { const h = her(); delete h.t().time; fns.applyReschedule("w1", day(5)); await h.send(); later(700e3, () => { fns.setTime("w1", "17:30", ""); fns.setTime("w1", "09:00", "17:30"); }); assert.strictEqual(waits(), null, "a first time set long after the move: a first time as any other"); }
  { const h = her(); delete h.t().time; fns.applyReschedule("w1", day(5)); fns.applyReschedule("w1", day(2)); fns.setTime("w1", "17:30", ""); fns.setTime("w1", "09:00", "17:30"); assert.strictEqual(waits(), null, "moved and put back before it was told: nothing went out"); }
  await settle();
});

test("told last, and once: a refusal or a fault there ends it and holds back nothing else of theirs; before alerts.sql is run nothing waits, and the next move is told with no restart", async () => {
  for (const code of ["P0001", "42501", "57014", "22P02", "XX000"]) {
    const h = her({ client_moved: refuse(code) }), r = h.t().rows[0]; r.clientNote = "Felt good"; maps.pendingNoteRows.set("w1", new Set([r.id])); r.posts = [{ id: "p1", by: "client", text: "Is this right?", at: ago(1), q: "send" }]; maps.pendingPostRows.set("w1", new Set([r.id]));
    fns.applyReschedule("w1", day(5)); await h.send(); assert.deepStrictEqual([...h.names()].sort(), ["client_move_training", "client_moved", "client_row_note", "client_row_post"], code); assert.strictEqual(h.names().pop(), "client_moved", code + ": the telling last");
    assert.deepStrictEqual([maps.pendingMoved.size, maps.pendingMove.size, (maps.pendingNoteRows.get("w1") || new Set()).size, (maps.pendingPostRows.get("w1") || new Set()).size], [0, 0, 0, 0], code + ": nothing left to send");
  }
  { const h = her(), rule = h.sb.rpcs.client_moved; delete h.sb.rpcs.client_moved; fns.applyReschedule("w1", day(5)); await h.send(); assert.deepStrictEqual([maps.pendingMoved.size, maps.pendingMove.size], [0, 0], "the move itself is saved"); h.sb.rpcs.client_moved = rule; fns.applyReschedule("w1", day(6)); await h.send(); assert.deepStrictEqual(h.told(), [[day(5), "17:30", day(6), "17:30"]], "asked anew"); }
  { const h = her(), rule = h.sb.rpcs.client_move_training; delete h.sb.rpcs.client_move_training; fns.applyReschedule("w1", day(5)); await h.send(); assert.deepStrictEqual(h.told(), [], "its new day not on the server yet: not told"); assert.deepStrictEqual(waits(), [day(2), "17:30", day(5), "17:30"]); h.sb.rpcs.client_move_training = rule; app.set({ moveMissing: false }); await h.send(); assert.deepStrictEqual(h.names(), ["client_move_training", "client_moved"]); }
  { const h = her(), rule = h.sb.rpcs.client_set_time; delete h.sb.rpcs.client_set_time; fns.setTime("w1", "18:00", "17:30"); await h.send(); assert.deepStrictEqual(h.told(), [], "nor its new time"); h.sb.rpcs.client_set_time = rule; app.set({ timeMissing: false }); await h.send(); assert.deepStrictEqual(h.names(), ["client_set_time", "client_moved"]); }
  await settle();
});

test("no signal keeps it, also across a relaunch, and it is told again by the same number; changed again once it has been sent, the next says so, for the coach may know of the first; another window's is taken over", async () => {
  const cut = async () => { throw Object.assign(new TypeError("Failed to fetch"), { code: "no answer" }); }, relaunch = () => { fns.persistPending(); maps.pendingMoved.clear(); maps.dirty.clear(); fns.restorePending(); }, fails = async (h) => { let lost = null; try { await h.send(); } catch (e) { lost = e; } assert.ok(lost, "the save is not done"); };
  { const h = her(), ok = h.sb.rpcs.client_moved; h.sb.rpcs.client_moved = cut; fns.applyReschedule("w1", day(5)); const { id } = maps.pendingMoved.get("w1"); await fails(h); assert.deepStrictEqual(waits(), [day(2), "17:30", day(5), "17:30"]);
    maps.pendingMoved.clear(); maps.dirty.clear(); fns.restorePending(); assert.deepStrictEqual(waits(), [day(2), "17:30", day(5), "17:30"], "kept on the phone"); assert.ok(maps.dirty.has("trainings/w1"), "and sent at the next start"); assert.strictEqual(maps.pendingMoved.get("w1").out, true, "...as sent once, kept before it went");
    h.sb.rpcs.client_moved = ok; await h.send(); assert.deepStrictEqual([h.told(), h.ids(), h.again()], [[[day(2), "17:30", day(5), "17:30"]], [id], [false]], "the same telling: the server, which may have had it, tells it once"); assert.strictEqual(maps.pendingMoved.size, 0); }
  // sent, no answer, and changed again before there is one: the server alone knows whether the coach has heard of the first
  for (const [to, why] of [[day(8), "moved on"], [day(2), "put back"]]) { const h = her(), ok = h.sb.rpcs.client_moved; h.sb.rpcs.client_moved = cut; fns.applyReschedule("w1", day(5)); const { id } = maps.pendingMoved.get("w1"); await fails(h); relaunch(); fns.applyReschedule("w1", to); assert.deepStrictEqual(waits(), [day(2), "17:30", to, "17:30"], why); relaunch(); h.sb.rpcs.client_moved = ok; await h.send(); assert.deepStrictEqual([h.told(), h.again(), h.ids().includes(id)], [[[day(2), "17:30", to, "17:30"]], [true], false], why + ": told from where it first stood, by a number of its own, and that one before it may have come through"); assert.strictEqual(maps.pendingMoved.size, 0);
    fns.applyReschedule("w1", day(9)); await h.send(); assert.deepStrictEqual([h.told()[1], h.again()[1]], [[to, "17:30", day(9), "17:30"], false], "answered: the one after it starts anew"); }
  { const h = her(), ok = h.sb.rpcs.client_moved; h.sb.rpcs.client_moved = cut; fns.applyReschedule("w1", day(5)); await fails(h); fns.applyReschedule("w1", day(8)); fns.applyReschedule("w1", day(2)); assert.deepStrictEqual(waits(), [day(2), "17:30", day(2), "17:30"], "changed twice since: still to be said"); await fails(h); fns.setTime("w1", "18:00", "17:30"); h.sb.rpcs.client_moved = ok; await h.send(); assert.deepStrictEqual([h.told(), h.again()], [[[day(2), "17:30", day(2), "18:00"]], [true]]); }
  { her(); const q = JSON.parse(localStorage.getItem("fiala.pending.v1") || "{}"); localStorage.setItem("fiala.pending.v1", JSON.stringify({ ...q, dirty: [], move: [], moved: [["w1", { date: day(1), time: "", to: { date: day(2), time: "17:30" }, id: "a-telling-of-its-own" }]] })); maps.dirty.clear(); fns.restorePending(); assert.ok(maps.dirty.has("trainings/w1"), "the telling alone left over from the last start: sent too"); }
  { const h = her({ client_moved: () => { if (h.told().length === 1) fns.applyReschedule("w1", day(8)); return null; } }); fns.applyReschedule("w1", day(5)); await h.send(); assert.deepStrictEqual(waits(), [day(2), "17:30", day(8), "17:30"], "moved again while the first is on its way: the second still to tell"); await h.send(); assert.deepStrictEqual([h.told(), h.again()], [[[day(2), "17:30", day(5), "17:30"], [day(2), "17:30", day(8), "17:30"]], [false, true]]); assert.strictEqual(new Set(h.ids()).size, 2); assert.strictEqual(maps.pendingMoved.size, 0); }
  { const h = her({ client_moved: () => { if (h.told().length === 1) fns.applyReschedule("w1", day(2)); return null; } }); fns.applyReschedule("w1", day(5)); await h.send(); await h.send(); assert.deepStrictEqual([h.told(), h.again()], [[[day(2), "17:30", day(5), "17:30"], [day(2), "17:30", day(2), "17:30"]], [false, true]], "put back while the first was on its way: told too, so the server takes the news back"); }
  { const { adoptQueue } = await import("../app/sync.js"), h = her(), m = { date: day(2), time: "17:30", to: { date: day(4), time: "17:30" }, id: "another-windows-telling" }; adoptQueue({ tab: "another", dirty: ["trainings/w1"], recs: [["trainings/w1", { ...clone(h.t()), date: day(4) }]], move: ["w1"], moved: [["w1", m], ["w9", { ...m, id: "gone" }]] }); assert.deepStrictEqual([...maps.pendingMoved], [["w1", m]], "another window's, taken over with its workout"); await h.send(); assert.deepStrictEqual([h.told(), h.ids()], [[[day(2), "17:30", day(4), "17:30"]], [m.id]]); }
  await settle();
});

test("what is still to tell goes with its workout: deleted by the coach, sent by the window it came from, or signed out", async () => {
  const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
  { const h = her(); h.sb.rpcs.client_my_data = async () => ({ clients: [{ id: "c1", data: clone(maps.clients.get("c1")) }], trainings: [] }); fns.applyReschedule("w1", day(5)); quiet(); assert.ok(waits()); await fns.syncDownNow(); await settle(); assert.deepStrictEqual([maps.pendingMoved.size, maps.trainings.has("w1"), h.told()], [0, false, []], "deleted by the coach"); }
  { const { adoptQueue } = await import("../app/sync.js"), h = her(); adoptQueue({ tab: "another", dirty: ["trainings/w1"], recs: [["trainings/w1", { ...clone(h.t()), date: day(4) }]], move: ["w1"], moved: [["w1", { date: day(2), time: "17:30", to: { date: day(4), time: "17:30" }, id: "another-windows-telling" }]] }); quiet();
    localStorage.setItem("fiala.pending.v1", JSON.stringify({ tab: "another", dirty: [], moved: [] })); localStorage.setItem("fiala.pending.tab", "another"); fns.flushOne("trainings", "w1"); await settle(); assert.deepStrictEqual([maps.pendingMoved.size, h.names()], [0, []], "that window has sent it since: nothing goes from here"); }
  const wipes = read("app/main.js").split("\n").filter((l) => l.includes("pendingTime.clear()")); assert.strictEqual(wipes.length, 3); for (const l of wipes) assert.ok(l.includes("pendingMoved.clear()"), "signed out: the next account's phone tells nothing of the last one's");
  localStorage.removeItem("fiala.pending.v1"); localStorage.removeItem("fiala.pending.tab");
});

// ---------- his switches ----------
test("his switches: all on until one is turned off, kept with his account under their own names, the ones the server reads; her app has none", () => {
  start(false); const kinds = ["done", "skip", "note", "move", "health"], tap = (k) => { const b = { dataset: { alert: k } }; fns.alertTap({ target: { closest: () => (k ? b : null) }, detail: 1, timeStamp: (tap.n = (tap.n || 1000) + 1000) }); };
  assert.deepStrictEqual(fns.alertsOf(), Object.fromEntries(kinds.map((k) => [k, true]))); assert.ok(!maps.clients.has(TPL), "nothing written by looking");
  tap("skip"); assert.deepStrictEqual(maps.clients.get(TPL).alerts, { skip: false }); assert.ok(maps.dirty.has("clients/" + TPL), "saved"); assert.strictEqual(fns.alertsOf().skip, false); assert.strictEqual(fns.alertsOf().done, true);
  maps.clients.get(TPL).alerts.birthday = false; tap("skip"); tap("note"); assert.deepStrictEqual(maps.clients.get(TPL).alerts, { skip: true, birthday: false, note: false }, "a later version's own switch stays");
  tap("weekly"); tap(""); assert.deepStrictEqual(Object.keys(maps.clients.get(TPL).alerts).length, 3); for (const bad of [null, "off", ["skip"], 0]) { maps.clients.get(TPL).alerts = bad; assert.deepStrictEqual(fns.alertsOf(), Object.fromEntries(kinds.map((k) => [k, true])), JSON.stringify(bad)); }
  app.set({ clientMode: true }); maps.clients.delete(TPL); tap("done"); assert.ok(!maps.clients.has(TPL));
  const html = read("index.html"), list = [...html.matchAll(/data-alert="(\w+)"/g)].map((m) => m[1]); assert.deepStrictEqual(list, ["done", "skip", "note", "move", "health"], "in his pictures' order");
  const sql = read("supabase/alerts.sql"); assert.ok(sql.includes("coalesce(p_on ->> a.kind, '') = 'false'") && /data -> 'alerts'/.test(sql) && sql.includes(TPL), "the server reads the same names on the same record");
});

test("a switch turned off on one of his devices stays off when another turns one off a moment later; one turned before this device has read his record leaves the rest of it as it is", async () => {
  const tap = (k, at) => { const b = { dataset: { alert: k } }; fns.alertTap({ target: { closest: () => b }, detail: 1, timeStamp: at }); }, rec = { id: TPL, name: "Templates", kind: "templates", createdAt: "2026-01-01T00:00:00.000Z", folders: [{ id: "f1", name: "Strength" }], remind: { on: true, sess: 3 }, customNames: ["Sled push"] };
  { const sb = makeSupabase(); start(false, sb); sb.seed("ft_clients", TPL, rec); await fns.syncDownNow(); await settle(); sb.seed("ft_clients", TPL, { ...clone(sb.tables.ft_clients.get(TPL).data), alerts: { done: false } });   // the iPhone, a moment ago
    tap("skip", 90000); await settle(); assert.deepStrictEqual(sb.tables.ft_clients.get(TPL).data.alerts, { done: false, skip: false }); assert.deepStrictEqual([fns.alertsOf().done, fns.alertsOf().skip, fns.alertsOf().note], [false, false, true], "and here");
    sb.seed("ft_clients", TPL, { ...clone(sb.tables.ft_clients.get(TPL).data), alerts: { done: true, skip: false } }); tap("note", 95000); await settle(); assert.deepStrictEqual(sb.tables.ft_clients.get(TPL).data.alerts, { done: true, skip: false, note: false }, "one turned back on there meanwhile stays on: only the switch turned here goes from here"); tap("done", 97000); await settle(); assert.deepStrictEqual(sb.tables.ft_clients.get(TPL).data.alerts, { done: false, skip: false, note: false }); }
  { const sb = makeSupabase(); start(false, sb); sb.seed("ft_clients", TPL, { ...rec, alerts: { done: false } }); assert.ok(!maps.clients.has(TPL), "not read yet (else this proves nothing)");
    tap("skip", 190000); await settle(); const there = sb.tables.ft_clients.get(TPL).data; assert.deepStrictEqual([there.alerts, there.folders, there.remind, there.customNames], [{ done: false, skip: false }, rec.folders, rec.remind, rec.customNames]); }
});

test("a backup from before his switches leaves them as they are; one that has them brings its own", async () => {
  for (const [file, want] of [[undefined, { done: false, health: false }], [{ skip: false }, { skip: false }]]) {
    const sb = makeSupabase(); start(false, sb); const tpl = { id: TPL, name: "Templates", kind: "templates", createdAt: "2026-01-01T00:00:00.000Z", folders: [], alerts: { done: false, health: false } }; sb.seed("ft_clients", TPL, tpl); await fns.syncDownNow(); await settle(); assert.deepStrictEqual(maps.clients.get(TPL).alerts, tpl.alerts);
    const old = { ...clone(maps.clients.get(TPL)), customNames: ["Sled push"] }; delete old.alerts; if (file) old.alerts = file; const plan = fns.planRestore({ app: "fiala-trainings", format: 1, exported: ago(600), clients: { [TPL]: old }, trainings: {} }); fns.applyRestore(plan); await settle();
    for (const c of [maps.clients.get(TPL), sb.tables.ft_clients.get(TPL).data]) assert.deepStrictEqual([c.alerts, c.customNames], [want, ["Sled push"]], JSON.stringify(file));
  }
});

test("his 12 or 24-hour pick is noted for the worker, which cannot read it itself: as he picks it, and at each look of his page", async () => {
  const puts = [], was = globalThis.caches, { here: h0, reg: r0 } = fns.pushHooks; globalThis.caches = { open: async (n) => ({ put: async (k, r) => { puts.push([n, k, await r.text()]); }, match: async () => undefined, delete: async () => true }) };
  try {
    start(false); setClockPick("12"); fns.pushHooks.here = () => true; fns.pushHooks.reg = () => null; fns.setClock("24"); await tick(5); assert.deepStrictEqual(puts, [["fiala-meta", "/clock", "24"]]); fns.setClock("12"); await tick(5); assert.deepStrictEqual(puts.pop(), ["fiala-meta", "/clock", "12"]);
    puts.length = 0; await fns.notifLook(); await tick(5); assert.deepStrictEqual(puts, [["fiala-meta", "/clock", "12"]]); fns.pushHooks.here = () => false; await fns.noteClock(); assert.strictEqual(puts.length, 1, "a browser with no alerts: nothing noted");
  } finally { Object.assign(fns.pushHooks, { here: h0, reg: r0 }); if (was === undefined) delete globalThis.caches; else globalThis.caches = was; setClockPick(null); localStorage.removeItem("fiala.clock"); }
});

test("a cache store that throws at once, is not there or refuses never ends a sign-in or a pick: what this device holds is looked at all the same", async () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, "caches"), { here: h0, reg: r0 } = fns.pushHooks, no = () => { throw new DOMException("denied", "SecurityError"); };
  try {
    for (const [why, d] of [["open throws", { value: { open: no } }], ["no store", { value: null }], ["the store itself throws", { get: no }], ["open refuses", { value: { open: async () => no() } }]]) {
      let looked = 0; start(false); setClockPick("12"); Object.defineProperty(globalThis, "caches", { configurable: true, ...d }); fns.pushHooks.here = () => true; fns.pushHooks.reg = () => { looked++; return null; };
      await fns.notifLook(); assert.strictEqual(looked, 1, why); fns.setClock("24"); await fns.noteClock(); assert.strictEqual(localStorage.getItem("fiala.clock"), JSON.stringify("24"), why);
    }
  } finally { Object.assign(fns.pushHooks, { here: h0, reg: r0 }); if (was) Object.defineProperty(globalThis, "caches", was); else delete globalThis.caches; setClockPick(null); localStorage.removeItem("fiala.clock"); }
});

// ---------- what a tap opens, on the real page in headless Chrome: six parts, three at a time ----------
const part = (name) => new Promise((res) => execFile(process.execPath, [path.join(here, "alerts-probe.mjs"), name], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 26 }, (e, out) => { try { res(JSON.parse(String(out).trim().split("\n").pop())); } catch (_) { res({ error: String(e || out).slice(0, 600) }); } }));
const [[K, F], [X, L], [M, Q]] = await Promise.all([["kinds", "closed"], ["states", "places"], ["more", "asks"]].map(async ([a, b]) => [await part(a), await part(b)]));
const at = (h) => [h.view, h.tab, h.up + (h.page ? " " + h.page : "")].join(" "), on = (h, view, tab, up, why) => assert.strictEqual(at(h), [view, tab, up].join(" "), (why || "") + " " + JSON.stringify(h));

test("a tap from the Clients page opens the thing itself; Back goes where he picked, then to the Clients page where it stood; what it opened is read", () => {
  assert.ok(!K.error, K.error); const WK = ["workouts", "vClient"], CO = ["notes", "vClient"];
  for (const [k, id] of [["done", "t1"], ["skip", "t2"], ["move", "t3"]]) { on(K[k][0], "training/" + id, "workouts", "vTraining", k); on(K[k][1], "client/c1", ...WK, k + ": Back, her Workouts tab"); }
  for (const [k, words] of [["note", "Left knee felt off"], ["typed", "Too heavy today"]]) { on(K[k][0], "client/c1", "notes", "vPost post", k); assert.ok(K[k][0].chat.includes(words), K[k][0].chat); on(K[k][1], "client/c1", ...CO, k + ": Back, her Coaching tab"); }
  on(K.health[0], "client/c1", "notes", "vSafety safety"); on(K.health[1], "client/c1", ...CO); on(K.several[0], "client/c1", ...CO, "several at once: her Coaching tab");
  for (const [k, n] of [["done", 2], ["skip", 2], ["move", 2], ["note", 2], ["typed", 2], ["health", 2], ["several", 1]]) { assert.strictEqual(K[k][n].view, "clients", k); assert.strictEqual(K[k][n].y, 180, k + ": where it was scrolled"); }
  assert.deepStrictEqual(K.newsBefore, ["done:t1", "skip:t2", "move:t3", "note:t4", "note:t4"]); assert.deepStrictEqual(K.newsAfter, ["skip:t2", "move:t3", "note:t4"]);
});

test("on that very page already it stays as it is; an open sheet closes; what he was typing is kept, saved or asked about first", () => {
  assert.ok(!X.error, X.error); on(X.already[0], "training/t1", "workouts", "vTraining"); assert.strictEqual(X.already[0].y, 90, "not moved"); on(X.already[1], "client/c1", "workouts", "vClient");
  on(X.alreadyChat[0], "client/c1", "notes", "vPost post"); assert.strictEqual(X.alreadyChat[1], "Half an ans"); on(X.answerKept[0], "client/c1", "notes", "vSafety safety"); assert.strictEqual(X.answerKept[3], "Half an ans", "his half answer waits in that conversation");
  for (const [k, sheet, id] of [["overInbox", "inboxSheet", "t2"], ["overDay", "datePick", "t3"], ["overEmptyNc", "ncSheet", "t1"]]) { assert.strictEqual(X[k][0].sheet, sheet, k); on(X[k][1], "training/" + id, "workouts", "vTraining", k); assert.deepStrictEqual([X[k][1].sheet, X[k][1].asking], ["", false], k); }
  assert.deepStrictEqual([X.ncAsked[0].view, X.ncAsked[0].sheet, X.ncAsked[1]], ["clients", "ncSheet", true], "New Client half filled: its own question"); on(X.ncDiscard, "training/t1", "workouts", "vTraining", "discarded: on it goes"); assert.strictEqual(X.ncDiscard.sheet, "");
  assert.deepStrictEqual([X.ncKept[0].view, X.ncKept[0].sheet, X.ncKept[1]], ["clients", "ncSheet", "Ann"], "kept: he stays");
  assert.strictEqual(X.ownNote[0], "note"); on(X.ownNote[1], "training/t1", "workouts", "vTraining"); assert.deepStrictEqual(X.ownNote[2], ["Try a wider grip"]);
  on(X.weight[1], "training/t1", "workouts", "vTraining"); assert.strictEqual(X.weight[2][0], "135"); assert.strictEqual(X.bubble[0], true); on(X.bubble[1], "training/t1", "workouts", "vTraining"); assert.deepStrictEqual(X.bubble[2], { cur: null, up: false, draft: "Half a rep" });
});

test("a template with unsaved changes asks first, then goes on; a tap told twice, an old one, an unknown kind, a client or thing gone, a client's own app", () => {
  assert.deepStrictEqual(X.draft[0], { bar: true, title: "My template 2" }); on(X.draft[1], "training/tp1", "profile", "vTraining", "asked, nothing moved yet, the tab underneath neither"); assert.deepStrictEqual(X.draft[2], X.draft[0]);
  on(X.draftGone[0], "training/t1", "workouts", "vTraining", "Discard goes on"); assert.strictEqual(X.draftGone[1].title, "My template"); on(X.draftGone[2], "client/c1", "workouts", "vClient");
  assert.strictEqual(X.draftTwice[1].view, "training/tp1"); assert.strictEqual(X.draftTwice[2].bar, true); on(X.draftTwice[3], "training/t1", "workouts", "vTraining", "the alert tapped last is where he goes");
  on(X.twice, "client/c1", "workouts", "vClient", "told again after Back: he stays"); on(X.old[0], "training/t1", "workouts", "vTraining"); assert.strictEqual(X.old[1].view, "clients", "two minutes old: too late to move him");
  assert.strictEqual(X.unknown.view, "clients"); assert.strictEqual(X.noClient.view, "clients"); on(X.noWorkout, "client/c1", "workouts", "vClient", "a workout gone: her page"); on(X.noNote, "client/c1", "notes", "vClient", "a note gone: her Coaching tab"); on(X.hers, "client/c1", "workouts", "vClient");
});

test("from an exercise's page with a change, or while choosing a template, a tap still goes there; what the server has still to bring opens when it comes, unless he has gone on; a window that lost Fiala stays", () => {
  assert.ok(!M.error, M.error); assert.deepStrictEqual([M.exAsked[0].page, M.exAsked[1]], ["exercise", { up: true, title: "Discard the changes?" }]); assert.deepStrictEqual([M.exKept[0].page, M.exKept[0].asking, M.exKept[1]], ["exercise", false, "High bar"], "kept: he stays, with what he typed");
  on(M.exDiscard[0], "training/t2", "workouts", "vTraining", "discarded: on it goes"); on(M.exDiscard[1], "client/c1", "workouts", "vClient");
  assert.deepStrictEqual([M.choosing[0].up, M.choosing[1]], ["vClient", true], "choosing (else this proves nothing)"); on(M.chosenAway[0], "training/t1", "workouts", "vTraining"); assert.deepStrictEqual(M.chosenAway[1], { note: false, left: false }, "the choosing over, the empty workout made for it gone"); on(M.chosenAway[2], "client/c1", "workouts", "vClient"); assert.strictEqual(M.chosenAway[3].view, "clients");
  assert.deepStrictEqual([M.newClient[0].view, M.newClient[1]], ["clients", true], "a client this phone has not heard of: asked for"); on(M.newClient[2], "client/c99", "notes", "vSafety safety", "and opened as they come"); on(M.newClient[4], "client/c99", "notes", "vClient");
  on(M.newNote[0], "client/c1", "notes", "vClient", "a note just written: her Coaching tab"); assert.strictEqual(M.newNote[1], true); on(M.newNote[2], "client/c1", "notes", "vPost post"); assert.ok(M.newNote[2].chat.endsWith("Just now"), M.newNote[2].chat); assert.strictEqual(M.newNote[3], false); on(M.newNote[4], "client/c1", "notes", "vClient");
  on(M.never[2], "client/c1", "workouts", "vClient", "a workout that never comes: her page"); assert.deepStrictEqual([M.never[1], M.never[3]], [true, false], "asked for once, then let go");
  on(M.goneOn[0], "client/c2", "workouts", "vClient", "he has gone on: left there"); assert.strictEqual(M.goneOn[1], false); assert.strictEqual(M.lost[0].view, "clients"); assert.strictEqual(M.lost[1], null);
});

test("what a tap leaves behind it: every page where it was scrolled, one step for each Back; the Inbox's round home button and a template's way back end with it; his words are saved while their page is still up", () => {
  assert.ok(!L.error, L.error); assert.strictEqual(L.settings[0].page, "settings"); on(L.settings[1], "training/t1", "workouts", "vTraining"); on(L.settings[3], "client/c1", "workouts", "vClient"); assert.deepStrictEqual([L.settings[5].view, L.settings[5].y], ["clients", 180], "under Settings: where it stood");
  assert.deepStrictEqual([L.settings[2], L.settings[4], L.settings[6]], [[3, "training/t1/////|"], [2, "client/c1/////|"], [0, "clients//////|"]], "her page is a step of its own (Settings had one too)");
  on(L.health[0], "client/c1", "notes", "vSafety safety"); on(L.health[1], "client/c1", "notes", "vClient"); assert.deepStrictEqual([L.health[1].y, L.health[2]], [0, 180], "her tab from its top, not as far down as the page Settings was opened on (and long enough to tell)");
  assert.deepStrictEqual([L.healthThere[0], L.healthThere[1].page, L.healthThere[1].y], [120, "safety", 120], "on Health & Safety already: left as it is");
  on(L.trail[0], "client/c1", "notes", "vPost post", "from the Inbox"); assert.deepStrictEqual([L.trail[1], L.trail[3]], [true, false], "the round home button is the Inbox's"); on(L.trail[2], "training/t1", "workouts", "vTraining"); on(L.trail[4], "client/c1", "workouts", "vClient"); assert.strictEqual(L.trail[5].view, "clients");
  assert.deepStrictEqual([L.show[1], L.show[4]], ["Templates", "Clients"], "a template's Show leads back to Templates; the alert's page to the Clients page"); on(L.show[3], "client/c1", "workouts", "vClient"); assert.strictEqual(L.show[5].view, "clients"); assert.deepStrictEqual(L.left, ["u1", true], "saved as on leaving the box: its workout still on screen");
});

test("asked first, in front: New Client under a list to choose from, a template with unsaved changes; the alert tapped last wins; a name half typed waits; nothing moves him while he is busy or signing out", () => {
  assert.ok(!Q.error, Q.error); assert.deepStrictEqual([Q.parent[0], Q.parent[2]], [{ q: false, list: true }, { q: true, list: false }], "the list is closed, the question in front"); assert.deepStrictEqual([Q.parent[1].view, Q.parent[1].sheet], ["clients", "ncSheet"]); on(Q.parent[3], "training/t1", "workouts", "vTraining");
  assert.strictEqual(Q.two[0].q, true); on(Q.two[1], "training/t2", "workouts", "vTraining", "the one tapped last"); on(Q.two[2], "client/c1", "workouts", "vClient");
  assert.strictEqual(Q.folder[0], "askSheet"); on(Q.folder[1], "training/t1", "workouts", "vTraining"); assert.deepStrictEqual(Q.folder.slice(2), [0, "Knee friendly"], "no folder made, the name there the next time");
  for (const [k, page] of [["note", "vPost post"], ["typed", "vPost post"], ["health", "vSafety safety"]]) { assert.deepStrictEqual([Q.draft[k][0].view, Q.draft[k][0].title], ["training/tp1", "My template 2"], k + ": its bar asks"); on(Q.draft[k][1], "client/c1", "notes", page, k + ": Discard opens the thing itself"); on(Q.draft[k][2], "client/c1", "notes", "vClient", k); }
  assert.strictEqual(Q.saved[0].view, "training/tp1", "Save: its bar asks first too"); on(Q.saved[1], "client/c1", "notes", "vPost post", "...then opens the thing itself"); assert.strictEqual(Q.saved[2], "My template 2", "with the template saved as he left it"); on(Q.saved[3], "client/c1", "notes", "vClient");
  assert.deepStrictEqual(Q.child, ["askSheet", ["training/t1", ""], "", "Mary Bro"], "a parent's name half typed for one child: never in another child's box, there again in that one's");
  on(Q.draftLater[0], "client/c1", "workouts", "vClient"); assert.strictEqual(Q.draftLater[1], true); on(Q.draftLater[2], "training/t9", "workouts", "vTraining", "over a template, and not here yet");
  on(Q.oldSync[0], "client/c1", "workouts", "vClient", "a sync begun before the tap"); assert.deepStrictEqual([Q.oldSync[1], Q.oldSync[3]], [true, false]); on(Q.oldSync[2], "training/t9", "workouts", "vTraining", "the next one");
  assert.strictEqual(Q.typing[0], "mbText"); on(Q.typing[1], "client/c1", "workouts", "vClient", "typing an answer: left there"); assert.strictEqual(Q.typing[2], false); assert.strictEqual(Q.sheet[0], "pvSheet"); on(Q.sheet[1], "client/c1", "workouts", "vClient", "a workout's preview up: left there"); assert.deepStrictEqual([Q.sheet[1].sheet, Q.sheet[2]], ["pvSheet", false]);
  for (const [a, kept, b] of Q.busy) { assert.deepStrictEqual([a.view, kept], ["clients", true], "a sign-out under way, a new password being set: it waits"); on(b, "training/t1", "workouts", "vTraining", "signed in after all"); }
});

test("Fiala closed or away: it opens straight on the thing, nothing else drawn before it; what the phone has not heard of yet comes with the sync", () => {
  assert.ok(!F.error, F.error); assert.strictEqual(F.first.view, "clients");
  assert.deepStrictEqual(F.done[0], ["vTraining"], "the first page drawn"); on(F.done[1], "training/t1", "workouts", "vTraining"); assert.strictEqual(F.done[2], false, "its note read once"); on(F.done[3], "client/c1", "workouts", "vClient"); assert.strictEqual(F.done[4].view, "clients");
  assert.strictEqual(F.closedOn, "settings"); assert.deepStrictEqual(F.note[0], ["vPost"]); on(F.note[1], "client/c1", "notes", "vPost post"); on(F.note[2], "client/c1", "notes", "vClient"); assert.strictEqual(F.again.view, "clients", "started again: nothing moves him a second time");
  assert.strictEqual(F.tooOld[0].view, "clients"); assert.strictEqual(F.tooOld[1], false); assert.deepStrictEqual(F.news[0], ["vClient", "vTraining"], "a workout just made: her page, then the workout"); on(F.news[1], "training/t9", "workouts", "vTraining"); assert.strictEqual(F.news[2], false, "and read");
  on(F.away[0], "training/t2", "workouts", "vTraining", "back on screen"); assert.strictEqual(F.away[1], false); on(F.late, "training/t10", "workouts", "vTraining", "the worker a moment late"); on(F.noSignal[0], "client/c1", "workouts", "vClient"); on(F.noSignal[1], "training/t11", "workouts", "vTraining", "once the signal is back");
  on(F.lostFirst[0], "client/c1", "workouts", "vClient", "the server in trouble for the first requests after the return"); on(F.lostFirst[1], "training/t12", "workouts", "vTraining", "asked again two seconds on");
  assert.strictEqual(F.overDraft[0], true); assert.deepStrictEqual(F.overDraft[1], ["vTraining"], "closed on a template with unsaved changes: that page first"); assert.deepStrictEqual([F.overDraft[2].view, F.overDraft[2].title, F.overDraft[3]], ["training/tp1", "My template 2", true], "its bar asking"); on(F.overDraft[4], "training/t1", "workouts", "vTraining", "Discard goes on");
  on(F.noLib[0], "training/t2", "workouts", "vTraining"); on(F.noLib[1], "client/c1", "workouts", "vClient"); assert.strictEqual(F.login[0].up, "vLogin"); on(F.login[1], "training/t3", "workouts", "vTraining", "signed in: what he tapped");
});
