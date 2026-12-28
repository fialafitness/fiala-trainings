// v398's check round 16 (25 Dec 2026, two reviewers: the newest code, adversarially; the whole feature end to end). The push function's side
// in Node (its very file, made-up keys); the app's side on the real page in headless Chrome (push-v398-r16-probe.mjs, made-up people, the
// app's own stand-ins; the function's 5 s and the alert's 5 s of way shortened).
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
import * as fn from "../supabase/functions/push/index.ts";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "push-v398-r16-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop());
const OPEN = "The alert came while Fiala was open. Try again, and keep your iPhone locked until the alert comes.", CAME = "The alert came.";
const NOTYET = "No alert yet. If none comes, try again. If it still doesn\u2019t come, turn Allow Notifications off and on.";

test("check round 16, AG1: a secret set but wrong (the app's public key, another pair's private key, a word) answers the app's look 503 \"secret\" too, before its body and with nothing read; the right secret's look is still 400, and no token is still the sign-in's 401", async () => {
  const gen = () => crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  const pair = await gen(), d = (await crypto.subtle.exportKey("jwk", pair.privateKey)).d, pub = fn.b64u(await crypto.subtle.exportKey("raw", pair.publicKey));
  const other = (await crypto.subtle.exportKey("jwk", (await gen()).privateKey)).d;
  const req = (body, auth = "Bearer tok") => new Request("https://proj.example.co/functions/v1/push", { method: "POST", headers: { "content-type": "application/json", authorization: auth, apikey: "pk" }, body: JSON.stringify(body) });
  const envOf = (secret) => (k) => ({ SUPABASE_URL: "https://proj.example.co", VAPID_PRIVATE_KEY: secret, VAPID_PUBLIC_KEY: pub })[k];
  const none = async () => { throw new Error("no call"); };
  const errs = [], was = console.error; console.error = (...a) => errs.push(a.join(" "));
  try {
    for (const bad of [pub, other, "abc"]) {
      const looked = await fn.handle(req({ kind: "look" }), envOf(bad), none);
      assert.strictEqual(looked.status, 503, "a wrong secret: the look is told so"); assert.deepStrictEqual(await looked.json(), { error: "not set up", why: "secret" });
      const odd = await fn.handle(req({ kind: "test" }), envOf(bad), none);
      assert.strictEqual(odd.status, 503, "before the body's own check");
    }
    assert.ok(errs.length === 6 && errs.every((l) => /VAPID_PRIVATE_KEY is not the private half/.test(l) && !l.includes(d) && !l.includes(other)), JSON.stringify(errs));
    const ok = await fn.handle(req({ kind: "look" }), envOf(d), none);
    assert.strictEqual(ok.status, 400, "the right secret: the look's 400, nothing read");
    assert.strictEqual((await fn.handle(req({ kind: "look" }, ""), envOf(pub), none)).status, 401, "no token: the sign-in's 401 first");
  } finally { console.error = was; }
});

test("check round 16, AG2: once this test's alert time has passed, the earlier test's alert that came in front is said and this test still listens: locked, its own alert says \"The alert came.\" (after the hedged order and after the queued one); in front, the same words", () => {
  assert.strictEqual(r.ids, true);
  assert.deepStrictEqual({ time: r.ag2Time, done: r.ag2Done }, { time: OPEN, done: false }, "said, the test not ended");
  assert.strictEqual(r.ag2, CAME, "the hedged order: its own alert on the locked phone");
  assert.strictEqual(r.ag2qTime, OPEN); assert.strictEqual(r.ag2q, CAME, "queued: its own alert on the locked phone");
  assert.deepStrictEqual({ front: r.ag2Front, done: r.ag2FrontDone }, { front: OPEN, done: true }, "its own in front: the same words, settled");
});

test("check round 16, AG2: Back and Notifications again keep those words while the test still listens; locked, its own alert: \"The alert came.\"", () => {
  assert.strictEqual(r.ag2Back, OPEN); assert.strictEqual(r.ag2BackCame, CAME);
});

test("check round 16, AG3: an earlier test's alert that lands in front after this test's \"No alert yet\" is said at once, never those words under its banner; locked, this test's own alert: \"The alert came.\"", () => {
  assert.strictEqual(r.ag3Late, NOTYET); assert.strictEqual(r.ag3, OPEN); assert.strictEqual(r.ag3Came, CAME);
});
