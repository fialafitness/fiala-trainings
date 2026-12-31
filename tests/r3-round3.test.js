// Round 3 check of the detail check's fixes (4 Dec 2026): the banner that waits for the keyboard, an opened one, Back's words from a template folder.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const O = JSON.parse(execFileSync(process.execPath, [path.join(here, "r3-p1.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const step = (log, label) => (log.find((x) => x[0] === label) || [])[1] || {};
test("the waiting banner: read meanwhile (another device, Clear All, its conversation) never comes up; two waiting: the newer only; a question or a sheet holds it; her app too", () => {
  assert.strictEqual(O.readElsewhere.after.shown, false); assert.strictEqual(O.clearAll.after.shown, false);
  assert.strictEqual(O.twoWaiting.up.msg, "Lunge: Newer from Alex"); assert.strictEqual(O.twoWaiting.later.shown, false); assert.strictEqual(O.twoWaiting.olderUnread, true);
  assert.deepStrictEqual(O.heldWait, { q: false, q2: "post/w2/j1/pb000000010", s1: false, s2: "post/w2/j1/pb000000011" });
  assert.strictEqual(O.convWhileWait.after.shown, false); assert.strictEqual(O.convWhileWait.read, true);
  assert.strictEqual(O.herWait.during, false); assert.deepStrictEqual([O.herWait.up.shown, O.herWait.up.box, O.herWait.up.ro], [true, "", false]);   // v344: her box answers too (not read-only), empty with no draft
  assert.strictEqual(O.signOut.after.shown, false);
});
test("F1: a card note changed while its banner waited comes up with its words now", () => {
  assert.strictEqual(O.edited.up.msg, "Calf Raise: Knee hurts, I stopped the set. Ice?"); assert.strictEqual(O.edited.opened.full, "Knee hurts, I stopped the set. Ice?");
});
test("F2: a message that comes while another is opened, or waits for the keyboard meanwhile, comes up once it is closed (iPhone and Mac alike; the newest)", () => {
  assert.strictEqual(O.openedPhone.during, O.openedPhone.opened); assert.strictEqual(O.openedPhone.after, "post/w1/r2/pb000000008");
  assert.strictEqual(O.openedMac.after, "post/w1/r2/pb000000006");
  assert.deepStrictEqual(O.whileOpen, { during: { cur: "post/w2/j1/pb000000017", open: true }, after: "post/w1/r1/pb000000019", olderUnread: true });
});
test("F3: words put into the conversation's box from its opened banner light its Send arrow", () => {
  assert.deepStrictEqual(O.convUnder.after, { pc: "Ice it tonight", sendDisabled: false, up: ["vPost"] });
  assert.deepStrictEqual(O.draftWhere, { alex: { pc: "" }, jane: { pc: "Use 20 kg", send: false } });
});
test("F4: from a template folder, Back on the client's page names the folder it goes back to", () => {
  assert.strictEqual(step(O.tplFolder, "go").crumb, "Summer block"); assert.strictEqual(step(O.tplFolder, "back2").back, "Summer block");   // (back1: the client's Notes page, 30 Dec 2026)
  assert.strictEqual(step(O.tplFolder, "back3").key, "client/00000000-0000-4000-8000-0000000000f1////F1/||"); assert.strictEqual(step(O.tplFolder, "back2").agree, true);
});
