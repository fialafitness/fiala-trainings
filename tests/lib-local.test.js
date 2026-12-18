// v384 (step 7 of the outside review's program, "the sign-in library shipped with the app"). index.html loaded supabase-js 2.117.2 from jsDelivr: a first
// launch that could not reach jsDelivr (a network that blocks it, an outage) had no library, so the app ran as a device that never signed in, with no
// sign-in page at all. The same file, its integrity hash unchanged, is now the app's own (vendor/), kept by sw.js with each release. Measured on the real
// page in headless Chrome (lib-local-probe.mjs, a process of its own) with every address but the page's own refused: the library loads, the sign-in page
// comes, and a made-up client signs in through the real library (a stand-in answers its requests inside the page) and sees her workout. Fails on v382.
// deploy.test.js checks the file against its hash and its place in the release; sw.test.js that the worker serves it from the release, with no signal too.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = () => JSON.parse(execFileSync(process.execPath, [path.join(here, "lib-local-probe.mjs")], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("(v384) jsDelivr out of reach, a first launch: the library comes from the app's own address, the sign-in page comes, and the client signs in and sees her workout", () => {
  const r = run();
  assert.strictEqual(r.error, undefined, String(r.error));
  assert.strictEqual(r.before.lib, true, "the library loaded with every outside address refused");
  assert.ok(r.before.src && !/^(https?:)?\/\//.test(r.before.src), "from the app's own address: " + r.before.src);
  assert.ok(/^sha384-/.test(r.before.sri || ""), "its integrity hash checked by the browser");
  assert.strictEqual(r.before.signInPage, true, "the sign-in page came (before v384: none, the app ran as a device that never signed in)");
  assert.ok(r.after, "signed in");
  assert.deepStrictEqual([r.after.signedIn, r.after.clientMode, r.after.me, r.after.shown], [true, true, "c-jane", true], "signed in as the client, her workout on screen");
  assert.ok(r.after.calls.includes("POST /auth/v1/token") && r.after.calls.includes("POST /rest/v1/rpc/client_my_data"), "through the real library: " + r.after.calls.join(", "));
});
