// Round 29 (lens "saving", verified). A save of the coach's that the server applied but whose answer was lost (a gateway error after the write; or the deadline
// passed while it was applied: v325 cancels, but a request that has left the device still lands). The retry found the server's stamp moved by that very write
// and merged the server's copy three ways against the copy read BEFORE it: what he had put back since read as "unchanged here" and took his own earlier value,
// and an exercise he deleted again read as "added on another device" and came back, on the server and on his screen, with nothing left waiting.
// Now a server copy that is exactly the one this page's last write sent (its answer never came) is taken as this page's own write. In-process probe, made-up people.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "v29-lost-answer-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());

test("(round 29, F4) a field changed, its save applied with the answer lost, then put back: the put-back stands on the server and here (his earlier value came back)", () => {
  assert.deepStrictEqual(r.put, { mid: "555-0199", server: "555-0101", here: "555-0101", waiting: false });
  assert.deepStrictEqual(r.late, { server: "1", here: "1" }, "the answer given up at the deadline, the server applying it after");
});
test("(round 29, F4) an exercise added, its save applied with the answer lost, then deleted: it stays deleted, on a client's workout and on a template (it came back)", () => {
  assert.deepStrictEqual(r.del, { mid: ["Back squat", "Calf raise"], server: ["Back squat"], here: ["Back squat"], waiting: false });
  assert.deepStrictEqual(r.tpl, { server: ["Bench press"], here: ["Bench press"] });
});
test("(round 29, F4) a server copy that is not the one sent merges as before: the client's set logged after it and the iPad's change stay; a restore's own write and a new workout's first write are unchanged", () => {
  assert.deepStrictEqual(pick(r.herset, ["herWeights", "setsDone", "hereWeights"]), { herWeights: ["100"], setsDone: 1, hereWeights: ["100"] });
  assert.deepStrictEqual(pick(r.twodev, ["email", "hereEmail"]), { email: "ava.new@x.com", hereEmail: "ava.new@x.com" });
  assert.deepStrictEqual(r.file, { server: "1", here: "1", waiting: false, fromFile: false });
  assert.deepStrictEqual(r.new, { mid: ["Back squat", "Calf raise"], server: ["Back squat"], here: ["Back squat"] });
});
function pick(o, ks) { return Object.fromEntries(ks.map((k) => [k, o[k]])); }
