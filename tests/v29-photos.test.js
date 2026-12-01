// Round 29 (lens "saving", verified). The coach's photo pass runs on the browser's online event, before that launch's first sync has landed. In a launch that
// read no device copy (its database did not open: the copy lives only there since v306; or v327's hold on a short queue) the maps are still empty then:
// a photo he picked with no signal was taken for a deleted client's and dropped, and (in the hold, which restores no waiting save) an old file the server's record
// still names was removed. Each launch its own process (v29-photo-probe.mjs: the app's own boot and photo pass). Made-up people.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "v29-photo-probe.mjs"), ...args], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fiala-v29p-")), at = (n) => path.join(tmp, n);
run("A", at("a.json")); fs.copyFileSync(at("a.json"), at("c.json"));
const noDb = run("B", at("a.json"), "error"), ctl = run("B", at("c.json"), "ok");
const sA = run("A", at("s.json"), "slim"), held = run("B", at("s.json"), "error");
fs.rmSync(tmp, { recursive: true, force: true });
const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
const MIA = ["miaOnServerNames", "miaNewFileThere", "miaHere", "photosWaiting"];

test("(round 29, F3) a photo picked with no signal survives a launch whose database did not open: the pass before the first sync waits for it instead of taking the client for deleted (the pick was dropped)", () => {
  assert.deepStrictEqual(pick(ctl.after, MIA), { miaOnServerNames: "m1", miaNewFileThere: true, miaHere: "m1", photosWaiting: 0 }, "a launch whose database opened");
  assert.deepStrictEqual(pick(noDb.offlineStart, ["clientsInMemory", "photoWork"]), { clientsInMemory: 1, photoWork: 1 }, "no device copy read: only the waiting record is in memory");
  assert.deepStrictEqual(pick(noDb.after, MIA), { miaOnServerNames: "m1", miaNewFileThere: true, miaHere: "m1", photosWaiting: 0 }, "a launch whose database did not open");
});
test("(round 29, F3) in a launch holding a short queue, the old photo of a client whose save naming the new one is held stays on the server while the server's record names it (it was removed: her photo was broken on every device)", () => {
  assert.deepStrictEqual(pick(sA.closed, ["queueSlim", "janeInQueue"]), { queueSlim: true, janeInQueue: true }, "the device as the app was closed");
  assert.deepStrictEqual(pick(held.after, ["holds", "janeOnServerNames", "old1There", "new1There", "miaOnServerNames", "miaNewFileThere"]), { holds: true, janeOnServerNames: "old1", old1There: true, new1There: true, miaOnServerNames: "m1", miaNewFileThere: true });
});
