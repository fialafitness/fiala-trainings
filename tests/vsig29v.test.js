// r29/verify-signin (check round 29, the sign-in lens's verifier): the lens's vsig29.test.js without its R29-SIG-2 case (refusing Sign out is the owner's choice), without its R29-SIG-4 case (its fix is not taken: see the verifier's verdicts), plus a confirmation link and an expired link; held by vsig29v-probe.mjs (vsig28-probe.mjs's stand-in for supabase-js
// 2.117.2), one mode per process, all at once. Each was first reproduced with the real library in headless Chrome (the lens's h/rl/ harness). Made-up people only.
import path from "node:path";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const MODES = ["recElsewhere", "recElsewhereIdle", "recOwnLink", "linkAddress", "linkAddressSlow", "recLinkPageSignIn", "recLinkPageOwn", "liveLanding", "confirmLinkAddress", "expiredLink"];
const run = (m) => new Promise((done) => execFile(process.execPath, [path.join(here, "vsig29v-probe.mjs"), m], { encoding: "utf8", timeout: 120000 }, (e, so, se) => {
  if (e) { done({ err: m + ": " + String((se || "") + (e.message || e)).slice(-600) }); return; }
  try { done(JSON.parse(String(so).trim().split("\n").pop())); } catch (_) { done({ err: m + ": " + String(so).slice(-600) }); }
}));
const r = Object.fromEntries(await Promise.all(MODES.map(async (m) => [m, await run(m)])));
const ok = (m) => { assert.strictEqual(r[m].err, undefined, r[m].err); assert.strictEqual(r[m].error, undefined, r[m].error); return r[m]; };
const OUT = "Signed out. Sign in again to keep syncing.", JANE = "jane@x.com", MIA = "mia@x.com";
const pick = (x, keys) => Object.fromEntries(keys.map((k) => [k, x[k]]));

test("(r29/signin, R29-SIG-1, older) Jane's pages are up when Mia's reset link, whose tab lost Fiala before its check answered, lands from the other window: no New password page here (Jane's Save set Mia's password and opened Mia's pages); the page stops as at another account's sign-in and that sign-in leaves the device", () => {
  const x = ok("recElsewhere");
  assert.deepStrictEqual(pick(x.before, ["shown", "as"]), { shown: ["vClient"], as: JANE }, "(the case)");
  assert.deepStrictEqual(pick(x, ["set", "readsAsMia", "shown", "signedIn", "msg", "stored", "side"]), { set: [], readsAsMia: [], shown: ["vLogin"], signedIn: false, msg: OUT, stored: null, side: ["side /logout as " + MIA + " local"] }, JSON.stringify(x));
});
test("(r29/signin, R29-SIG-1) the same over the sign-in page, nothing typed: no New password page, nothing set, and that sign-in leaves the device", () => {
  const x = ok("recElsewhereIdle");
  assert.deepStrictEqual(x.before, ["vLogin"], "(the case)");
  assert.deepStrictEqual(pick(x, ["set", "readsAsMia", "shown", "stored"]), { set: [], readsAsMia: [], shown: ["vLogin"], stored: null }, JSON.stringify(x));
});
test("(r29/signin, R29-SIG-1 kept) Mia's own reset link opened here: New password, Save sets her own password and her pages open", () => {
  const x = ok("recOwnLink");
  assert.deepStrictEqual(pick(x, ["page", "set", "shown", "as"]), { page: ["vRecovery"], set: ["password set for " + MIA], shown: ["vClient"], as: MIA }, JSON.stringify(x));
});

test("(r29/signin, R29-SIG-1, the link's own page, older) Mia's reset link is slow to check (the sign-in page first); Jane signs in on that page; then the link's session lands: no New password page over Jane's pages (her Save set Mia's password and opened Mia's pages); Jane's page stops as at another account's sign-in and the link's sign-in leaves the device", () => {
  const x = ok("recLinkPageSignIn");
  assert.deepStrictEqual([x.page, x.janeIn.shown, x.janeIn.as], [["vLogin"], ["vClient"], JANE], "(the case)");
  assert.deepStrictEqual(pick(x, ["set", "shown", "signedIn", "msg", "stored", "side"]), { set: [], shown: ["vLogin"], signedIn: false, msg: OUT, stored: null, side: ["side /logout as " + MIA + " local"] }, JSON.stringify(x));
});
test("(r29/signin, R29-SIG-1) the same with Mia herself signing in there (her old password): she stays in her own pages, nothing dropped (New password came up over them)", () => {
  const x = ok("recLinkPageOwn");
  assert.deepStrictEqual(pick(x, ["set", "side", "shown", "signedIn", "as", "stored"]), { set: [], side: [], shown: ["vClient"], signedIn: true, as: MIA, stored: MIA }, JSON.stringify(x));
});

for (const m of ["linkAddress", "linkAddressSlow"]) test("(r29/signin, R29-SIG-3, older) Mia's reset link" + (m === "linkAddress" ? "" : ", its check slower than 4 s,") + " opens New password, and once the page is settled the address holds none of the link's tokens (the library's own clearing of the address was a step the Back handling took back: the link stayed for good, every reload opened New password again, and the next person's reload ran the old link)", () => {
  const x = ok(m);
  assert.deepStrictEqual(x.page, ["vRecovery"], "(the case)");
  assert.strictEqual(x.address, "(none)", JSON.stringify(x));
});

test("(r29/signin, R27-PRV-2 kept; r29/verify-signin: R29-SIG-4 left as a known limit, its fix read the device's sign-in, which Chrome does not keep in step across tabs, and let Mia's page run on Jane's sign-in) Jane's sign-in lands over Mia's on the device: Mia's page stops and that sign-in leaves the device, as before", () => {
  const x = ok("liveLanding");
  assert.deepStrictEqual(pick(x, ["shown", "signedIn", "msg", "stored", "side"]), { shown: ["vLogin"], signedIn: false, msg: OUT, stored: null, side: ["side /logout as " + JANE + " local"] }, JSON.stringify(x));
});

test("(r29/verify-signin, R29-SIG-3, older) a sign-up confirmation link opens her pages, and the address keeps none of its tokens (the library's clearing was stepped back over the same way: the link stayed, and a reload in the next person's sign-in ran it again)", () => {
  const x = ok("confirmLinkAddress");
  assert.deepStrictEqual([x.page, x.as], [["vClient"], MIA], "(the case) " + JSON.stringify(x));
  assert.strictEqual(x.address, "(none)", JSON.stringify(x));
});
test("(r29/verify-signin, R29-SIG-3 kept) an expired link: the sign-in page says the link has expired, and the address is cleared (the error is read before anything else touches the address)", () => {
  const x = ok("expiredLink");
  assert.deepStrictEqual(x, { page: ["vLogin"], msg: "That link has expired. Ask for a new one.", address: "(none)", stored: null }, JSON.stringify(x));
});
