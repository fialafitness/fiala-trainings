// v358's check round 3 (6 Dec 2026): the coach's Notifications, measured on the real page in headless Chrome (chrome-page.js), the probe in a process of
// its own. R3-1: on the big iPhones (414-440 points) a workout opened from a notification cut the status words to a letter and its dots between the round
// home button and the Coach | Client switch. (R2-6, the trip ended on the Clients page however it was reached, is in inbox.test.js.)
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const run = (name, ...args) => JSON.parse(execFileSync(process.execPath, [path.join(here, "inbox-r3-" + name + "-probe.mjs"), ...args], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop());

test("R3-1: on a 414- or 440-point iPhone, beside the home circle and the switch, the status words are not drawn (never \"S..\"); from 520 they are, and so they are on the same workout opened from her page", () => {
  const a = run("status", "414"), b = run("status", "440"), c = run("status", "520");
  for (const r of [a, b, c]) assert.strictEqual(r.error, undefined, r.error);
  assert.deepStrictEqual([a.notif.home, a.notif.drawn, b.notif.home, b.notif.drawn], [true, false, true, false], "414 and 440: the home circle up, no cut words");
  assert.deepStrictEqual([b.direct.home, b.direct.drawn], [false, true], "the same workout from her page: no home circle, the words shown");
  assert.deepStrictEqual([c.notif.home, c.notif.drawn], [true, true], "520 and wider (a Mac window): room for the words beside the home circle (round 4: to 519 they were cut)");
});
