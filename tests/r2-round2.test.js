// Round 2 check of the detail check's fixes (4 Dec 2026): the banner's draft, its pull, a conversation gone, Back's label on a page the banner opened.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (f) => JSON.parse(execFileSync(process.execPath, [path.join(here, f)], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const step = (log, label) => (log.find((x) => x[0] === label) || [])[1] || {};
const O = run("r2-p1.mjs"), Q = run("r2-p4.mjs"), B = run("revB-p2.mjs");
test("R1: a banner left closed never writes into the conversation's box: words typed there stay, an answer sent there never comes back", () => {
  assert.strictEqual(step(O.typedLost, "typed"), "Ice it tonight");
  assert.strictEqual(step(O.typedLost, "after5s").pc, "Ice it tonight");
  assert.deepStrictEqual(step(O.sentBack, "sent"), { pc: "", answers: ["Rest 2 days"] });
  assert.strictEqual(step(O.sentBack, "after5s").pc, "");
});
test("R4: the conversation emptied before its icon is tapped: his note page stays as it was, and what he types next is kept", () => {
  assert.deepStrictEqual(Q.go.up, ["vNote"]); assert.strictEqual(Q.go.box, "Call her physio on Monday");
  assert.ok(Q.after.own.includes("Call her physio on Monday Also ask about the MRI"), JSON.stringify(Q.after.own));
});
test("R5: on another client's page opened from the banner, Back names the page it goes back to", () => {
  assert.strictEqual(step(B.otherOnNotes, "back2").back, "Alex"); assert.strictEqual(step(B.otherOnNotes, "back3").key, "client/c1/////|cnotes|");   // (back1: her Notes page, 30 Dec 2026)
  assert.strictEqual(step(B.janeTwice, "back3").back, "Alex · Legs"); assert.strictEqual(step(B.janeTwice, "back4").key, "training/w1/////||");
  assert.strictEqual(step(B.fromClients, "back2").back, "Clients"); assert.strictEqual(step(B.fromClients, "go").back, "Notes");
});
