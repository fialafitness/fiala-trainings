// v380 (the owner's "look if those are still issues and if so fix it", 14 Dec 2026, of the older things v371's check rounds had found): Back from a
// conversation the message banner opened over one of the same client's pages comes back to that page, one step (his rule), and that page's own Back
// goes on from there (O-3: only Notes and Videos did; every other page went to the client's page); Goals keeps its place when drawn again and while
// typed in (O-1: it jumped to the top). In headless Chrome (back-over-v380-probe.mjs, a 402-point phone). All but the Notes control fail on v379.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "back-over-v380-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };

test("his app: a message from the client whose card, card page, About, History or Progress page is open, Show Conversation, Back: that very page, its title on Back", () => {
  for (const k of ["his card", "his card>personal", "his card>plan", "his card>safety", "his coaching>about", "his history", "his bests", "his lift"]) {
    const r = ok(P(), k);
    assert.strictEqual(r.conv, "post", k + ": the conversation opened: " + JSON.stringify(r));
    assert.strictEqual(r.backs[0], r.page, k + ": Back comes back to the page it was opened over: " + JSON.stringify(r));
    assert.ok(r.label && r.label !== "Back", k + ": Back names it: " + JSON.stringify(r));
  }
});

test("her app: the same from her Settings, Goals, Personal Details and Health Details", () => {
  for (const k of ["her settings", "her settings>goals", "her settings>personal", "her settings>health"]) {
    const r = ok(P(), k);
    assert.strictEqual(r.conv, "post", k + ": " + JSON.stringify(r)); assert.strictEqual(r.backs[0], r.page, k + ": " + JSON.stringify(r));
  }
});

test("one step at a time: from Goals' conversation, Back to Goals, then the card (his) or Settings (hers), then the client's page; Notes as before", () => {
  assert.deepStrictEqual(ok(P(), "his card>goals").backs, ["goals [Goals]", "card [Jane Smith]", "client [Jane Smith]"]);
  assert.deepStrictEqual(ok(P(), "her settings>goals").backs, ["goals [Goals]", "settings [Settings]", "client [Jane Smith]"]);
  const n = ok(P(), "his coaching>notes"); assert.strictEqual(n.backs[0], n.page, "Notes, as before v380: " + JSON.stringify(n));
});

test("the swipe back shows the page under the conversation and lands on it; a second conversation over the first, and the conversation's workout, come back to it too", () => {
  assert.deepStrictEqual(ok(P(), "swipe"), { picture: "Goals", landed: "goals [Goals]" });
  assert.deepStrictEqual(ok(P(), "again"), ["goals [Goals]"]);
  assert.deepStrictEqual(ok(P(), "workout"), { opened: "training", backs: ["post", "goals [Goals]"] });
});

test("another client's message over his client's Goals (from the card), History or About, read in the middle: Back from that client's page comes back to the page left, where it was, the swipe under its own picture, and its own Back goes on (they went to the client's page, at its top)", () => {
  for (const [k, next] of [["other card>goals", "goals>card"], ["other history", "history>client"], ["other about", "about>client"]]) {
    const r = ok(P(), k), [pg, nx] = next.split(">");
    assert.strictEqual(r.other.v, "client/c2", k + ": the other client's page first: " + JSON.stringify(r));
    assert.deepStrictEqual([r.landed.so, r.landed.v, r.landed.y], [pg, "client/c1", r.left.y], k + ": back on the page left, where it was: " + JSON.stringify(r));
    assert.strictEqual(r.next.so || r.next.v.split("/")[0], nx, k + ": then its own Back: " + JSON.stringify(r));
  }
  assert.strictEqual(ok(P(), "other card>goals").picture, "Goals", "the swipe shows Goals under the finger");
});

test("Goals scrolled down keeps its place when the page is drawn again (a sync) and while a letter is typed at its end (it jumped to the top)", () => {
  const r = ok(P(), "goalsPlace");
  assert.ok(r.before.room > 100 && r.before.y === r.before.room, "scrolled to its end: " + JSON.stringify(r));
  assert.strictEqual(r.redrawn.y, r.before.y, "drawn again, the same place: " + JSON.stringify(r));
  assert.ok(r.typingFrom.y > 100 && Math.abs(r.typed.y - r.typingFrom.y) <= 30, "typing, the same place (a line more at most): " + JSON.stringify(r));
});
