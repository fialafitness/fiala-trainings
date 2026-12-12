// v374, check round 18 (R-1 to R-6; R-3 is a release-day step in CLAUDE.md): Change Parent or Guardian asks first over an agreement the server
// holds that the copy here has not heard of (R-1); a 'bad parent' refusal says under 18 (R-2); a child still waiting whose client parent is known
// since to be under 18 offers Choose, an agreement already given standing (R-4, as settled in round 20); once a child is answered, his app asks her parent nothing again,
// and a copy of hers still to send sets no ask (R-5); a long email under its words wraps whole (R-6, v374-r18-probe.mjs). All fail on the code
// before round 18. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { byId, el } from "./env.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const $ = (id) => document.getElementById(id);
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("r8p", { id: "r8p", name: "Jane Smith", first: "Jane", last: "Smith", email: "jane@example.com", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };
const MIA = () => ({ id: "r8k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 9) + "-04-02", dobAt: "2026-11-30T10:00:00.000Z", parent: { id: "r8p" }, choices: { log: [{ kind: "child", answer: "made", at: "2026-12-01T10:00:00.000Z", by: "coach", rows: [] }] } });
const AGREED = { state: "agreed", at: "2026-12-02T10:00:00.000Z", by: "parent", name: "Jane Smith", via: "app" };

test("v374 round 18 (R-1): Change Parent or Guardian on a copy that has not heard of Jane's Agree: it reads the server's, and asks first", async () => {
  const H = {}, keep = ["askYes", "askNo"].map((id) => [id, byId.get(id)]);
  for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
  const answer = (id) => { for (const fn of [...(H[id] || [])]) fn({}); };
  try {
    coach(); maps.clients.set("r8k", MIA());   // waiting, as this copy knows it
    const row = { ...MIA(), choices: { child: AGREED, log: [] } }, sb = { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { data: row } }) }) }) }) };
    app.set({ sb, signedIn: true });
    const done = fns.changeParent("r8k"); await tick(50);
    assert.ok(app.get().asking && /Jane Smith’s agreement ends/.test($("askText").textContent), "asked first: " + $("askText").textContent);
    answer("askNo"); await done;
  } finally { for (const [id, b] of keep) byId.set(id, b); quiet(); app.set({ sb: null }); app.reset(); }
});

test("v374 round 18 (R-2): a 'bad parent' refusal says under 18 (the server's own reason, under 13 included)", () => {
  const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
  assert.ok(src.includes("That parent or guardian can’t be chosen now (deleted on another device, or under 18). Choose again.") && !src.includes("(deleted on another device, or under 13)"), "the words");
});

test("v374 round 18 (R-4, as settled in round 20): Jane known since to be under 18: an agreement she already gave stands; a child still waiting offers Choose", () => {
  try {
    coach(); maps.clients.set("r8k", { ...MIA(), choices: { child: AGREED, log: [] } }); maps.clients.get("r8p").minor = true;
    assert.deepStrictEqual([fns.canPlan(maps.clients.get("r8k")), fns.childWords(maps.clients.get("r8k")).state], [true, "agreed"], "her agreement stands, as given");
    maps.clients.set("r8k", MIA());
    assert.deepStrictEqual([fns.canPlan(maps.clients.get("r8k")), fns.childWords(maps.clients.get("r8k")).state], [false, "none"], "still waiting: Choose");
  } finally { quiet(); app.reset(); }
});

test("v374 round 18 (R-5): an answered child's ask mark goes from her parent's list; a copy of hers still to send sets none", () => {
  try {
    coach(); maps.clients.get("r8p").kids = [{ id: "r8k", first: "Mia", asked: "2026-12-05T10:00:00.000Z" }]; maps.clients.get("r8p").choices = { kids: { r8k: { state: "agreed", at: "2026-12-02T10:00:00.000Z", via: "app" } } };
    maps.clients.set("r8k", { ...MIA(), choices: { child: AGREED, log: [] } });
    fns.kidsPass();
    assert.deepStrictEqual(maps.clients.get("r8p").kids, [{ id: "r8k", first: "Mia" }], "answered: no ask mark");
    maps.clients.set("r8k", MIA()); fns.markDirty("clients", "r8k");   // his copy still to send says waiting
    fns.kidsPass();
    assert.deepStrictEqual(maps.clients.get("r8p").kids, [{ id: "r8k", first: "Mia" }], "a copy still to send: no ask mark");
  } finally { quiet(); app.reset(); }
});

test("v374 round 18 (R-6) in the real page at 320 points, the largest Text Size (v374-r18-probe.mjs): a long email under its words wraps whole", () => {
  const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v374-r18-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());
  assert.deepStrictEqual(P.errs, [], "no page errors");
  assert.deepStrictEqual([P.parentEmail.whole, P.mine.whole], [true, true], "whole: " + JSON.stringify([P.parentEmail, P.mine]));
});
