// v380's check round 3 (checks-v316/v380/findings-r3/R3.txt in the parent folder): a trip begun on a page that does not come back as itself (his
// note from Notes, a conversation emptied meanwhile) lands the page that does where it was, as the swipe's picture shows it (R3-1: it landed at the
// other page's scroll); a long conversation left for another client's message comes back where it was (R3-O1: at its top); a picture taken with the
// page's own scroll bar on a Mac, the page then fitting the window, lands as it shows (R3-2: O-6 the other way round). In headless Chrome
// (v380-r3-probe.mjs, each scene on a fresh page).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
let memo = null;
const P = () => memo || (memo = JSON.parse(execFileSync(process.execPath, [path.join(here, "v380-r3-probe.mjs")], { encoding: "utf8", timeout: 300000 }).trim().split("\n").pop()));
const ok = (o, k) => { assert.ok(o[k] && !o[k].error, k + ": " + JSON.stringify(o[k] && o[k].error)); return o[k]; };
const near = (a, b) => a != null && b != null && Math.abs(a - b) <= 1;

test("R3-1: Notes read down, his long note read down, another client's message, Back: the swipe back lands Notes where it was, as its picture shows (it landed at the note's scroll)", () => {
  const r = ok(P(), "r1Note");
  assert.ok(r.notes.so === "cnotes" && r.notes.y > 300 && r.note.so === "note" && r.note.y > 300 && r.note.y !== r.notes.y && r.mia.v === "client/c2", "Notes and the note read down, then Mia's page: " + JSON.stringify(r));
  assert.ok(r.pic && r.pic.id === "vCoachNotes" && r.pic.top === r.notes.top, "the picture: Notes where it was: " + JSON.stringify(r));
  assert.ok(r.landed.so === "cnotes" && r.landed.y === r.notes.y && r.landed.top === r.pic.top, "it lands there: " + JSON.stringify(r));
});

test("R3-1: Notes read down, a conversation opened from it (at its newest), another client's message, Back, that conversation emptied by a sync: the swipe back lands Notes where it was (it landed at the conversation's scroll)", () => {
  const r = ok(P(), "r1Chat");
  assert.ok(r.notes.so === "cnotes" && r.notes.y > 300 && r.conv.so === "post" && r.conv.y > 300 && r.conv.y !== r.notes.y && r.mia.v === "client/c2", "Notes read down, the conversation at its newest, then Mia's page: " + JSON.stringify(r));
  assert.ok(r.pic && r.pic.id === "vCoachNotes" && r.pic.top === r.notes.top, "the picture: Notes where it was: " + JSON.stringify(r));
  assert.ok(r.landed.so === "cnotes" && r.landed.y === r.notes.y && r.landed.top === r.pic.top, "it lands there: " + JSON.stringify(r));
});

test("R3-1: her page read down, her conversation over it (at its newest), another client's message, Back, her conversation emptied by a sync: the swipe back lands her page where it was (it landed at the conversation's scroll, clamped)", () => {
  const r = ok(P(), "r1Page");
  assert.ok(r.page.v === "client/c1" && !r.page.so && r.page.y > 100 && r.conv.so === "post" && r.conv.y > r.page.y && r.mia.v === "client/c2", "her page read down, the conversation at its newest, then Mia's page: " + JSON.stringify(r));
  assert.ok(r.pic && r.pic.id === "vClient" && r.pic.top === r.page.top, "the picture: her page where it was: " + JSON.stringify(r));
  assert.ok(r.landed.v === "client/c1" && !r.landed.so && r.landed.y === r.page.y && r.landed.top === r.pic.top, "it lands there: " + JSON.stringify(r));
});

test("R3-O1: her long conversation at its newest, another client's message, Back: the swipe back lands the conversation where it was, as its picture shows (it came back at its top)", () => {
  const r = ok(P(), "o1Chat");
  assert.ok(r.conv.so === "post" && r.conv.y > 1000 && r.mia.v === "client/c2", "the conversation at its newest, then Mia's page: " + JSON.stringify(r));
  assert.ok(r.pic && r.pic.id === "vPost" && r.pic.top === r.conv.top, "the picture: the conversation where it was: " + JSON.stringify(r));
  assert.ok(r.landed.so === "post" && r.landed.y === r.conv.y && r.landed.top === r.pic.top, "it lands there: " + JSON.stringify(r));
});

test("R3-2: a Mac window with a 15-point scroll bar 120 shorter than Goals (its bar as it is left), the conversation over it, the window then just taller than Goals: the picture's column and box where Goals lands with no bar (the picture kept the narrower column, its box 24 points taller)", () => {
  const r = ok(P(), "r2Goals");
  assert.ok(r.left.bars === 15 && r.conv === "post" && r.page === "goals" && r.landed.bars === 0, "Goals left with its bar, lands with none: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && near(r.mid.top, r.landed.top) && near(r.mid.end, r.landed.end), "the box under the finger as it lands: " + JSON.stringify([r.mid, r.landed]));
});

test("R3-2: a Mac window with a 15-point scroll bar, About at 21 px running past it (its bar as it is left), another client's message, 17 px there (About fits): About's rows in the picture where the page lands (Emergency, Doctor and the foot 20 points lower)", () => {
  const r = ok(P(), "r2About");
  assert.ok(r.left.bars === 15 && r.mia.v === "client/c2" && r.page === "about" && r.landed.bars === 0, "About left with its bar, lands with none: " + JSON.stringify(r));
  assert.ok(r.mid && r.mid.w === r.landed.w && ["title", "limits", "emergency", "doctor", "foot"].every((k) => near(r.mid[k], r.landed[k])), "every row under the finger where it lands: " + JSON.stringify([r.mid, r.landed]));
});
