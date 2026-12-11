// v373, check round 6 (T-1): the year kept on the server (a teen's own Delete Date of Birth, a withdrawal) is dropped by the coach's save only when
// this device changed the year itself (its own Delete of a teen date, Under 18 switched off) or when a date of birth he entered still stands (the
// date decides: check round 4, R-5; round 5, S-2). Round 5's skip honoured any mark: a date entered then deleted before the save went, or Under 18
// switched on (which marked the year too), dropped a year his copy had not seen, and a teen (or a child) was then asked no parent. Made-up people only.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const app = await load();
const { fns, maps } = app;
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const Y = new Date().getFullYear(), AG = { health: { state: "agreed", at: "2026-11-18T08:00:00.000Z", by: "client" } };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v373-r6-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());

// The coach's copy read `rec0` (with or without a copy read to merge against); the server meanwhile holds `server` (a year his copy has not seen);
// `act` is his change, as main.js makes it; then the signal is back and his save goes. Answers what the server and his copy hold.
const run = async ({ rec0, server, act, base }) => {
  const sb = makeSupabase();
  app.reset(); fns.leaveSettings();
  try {
    app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" } });
    const s0 = sb.seed("ft_clients", "c1", { ...rec0 });
    maps.clients.set("c1", JSON.parse(JSON.stringify(rec0))); maps.seenAt.set("clients/c1", s0); if (base) maps.seenDoc.set("clients/c1", JSON.stringify(rec0));
    const row = sb.tables.ft_clients.get("c1"); row.data = { ...server }; row.updated_at = "2026-10-13T00:00:50Z";
    act(maps.clients.get("c1"));
    await settle();
    const sv = sb.tables.ft_clients.get("c1").data, hc = maps.clients.get("c1");
    return { server: { birthday: sv.birthday || null, minorUntil: sv.minorUntil ?? null }, copy: { birthday: hc.birthday || null, minorUntil: hc.minorUntil ?? null }, note: fns.cardHealthNote(hc) };
  } finally { quiet(); app.reset(); localStorage.clear(); }
};
const TEEN = { id: "c1", name: "Ada Fox", unit: "lb", birthday: (Y - 16) + "-06-05", dobAt: "2026-12-10T10:00:00.000Z", choices: AG };   // his copy read her teen date
const HER_DELETE = { id: "c1", name: "Ada Fox", unit: "lb", minorUntil: Y + 2, choices: AG };                                      // her own Delete meanwhile: the year kept
const switchOn = (c) => { c.minor = true; if (!maps.profileTouched.has("c1")) maps.profileTouched.set("c1", new Set()); for (const k of P.on.marks) maps.profileTouched.get("c1").add(k); fns.scheduleSave("clients", "c1"); };   // the switch's own lines, with the marks the real switch left in the page

for (const base of [true, false]) {
  test("v373 (check round 6, T-1): a date he entered, then deleted before his save went, leaves the year the server kept " + (base ? "(a copy read)" : "(nothing read)"), async () => {
    const r = await run({ rec0: TEEN, server: HER_DELETE, base, act: () => { fns.setProfile("c1", "birthday", "1990-06-05"); fns.setProfile("c1", "birthday", null); } });
    assert.deepStrictEqual([r.server, r.copy], [{ birthday: null, minorUntil: Y + 2 }, { birthday: null, minorUntil: Y + 2 }], JSON.stringify(r));
    assert.strictEqual(r.note, "Waiting for a parent or guardian to agree in Ada’s app.", "a parent still asked");
  });
  test("v373 (check round 6, T-1): Under 18 switched on leaves a child's year the server kept " + (base ? "(a copy read)" : "(nothing read)"), async () => {
    const rec0 = { id: "c1", name: "Ada Fox", unit: "lb", choices: AG };
    const r = await run({ rec0, server: { ...rec0, minorUntil: Y + 7 }, base, act: switchOn });
    assert.deepStrictEqual([r.server.minorUntil, r.copy.minorUntil], [Y + 7, Y + 7], JSON.stringify(r));
    assert.ok(/under 13 by the year kept/.test(r.note), "still under 13 on his card: " + r.note);
  });
  test("v373 (check rounds 4 to 6, controls): a date he entered and that stands still beats the server's year " + (base ? "(a copy read)" : "(nothing read)"), async () => {
    const r = await run({ rec0: TEEN, server: HER_DELETE, base, act: () => fns.setProfile("c1", "birthday", "1990-06-05") });
    assert.deepStrictEqual([r.server, r.copy], [{ birthday: "1990-06-05", minorUntil: null }, { birthday: "1990-06-05", minorUntil: null }], JSON.stringify(r));
  });
}

test("v373 (check round 6, T-1): the real Under 18 switch marks the year as his own only when it turns off (off clears it), never when it turns on", () => {
  assert.deepStrictEqual(P.on, { minor: true, marks: ["minor"] }, "on: " + JSON.stringify(P.on));
  assert.deepStrictEqual(P.off, { minor: false, year: null, marks: ["minor", "minorUntil"] }, "off: " + JSON.stringify(P.off));
});

test("v373 (check round 6, control): Under 18 switched off still clears a year the server kept (his switch decides, round 5)", async () => {
  const rec0 = { id: "c1", name: "Ada Fox", unit: "lb", minor: true, choices: AG };
  const r = await run({ rec0, server: { ...rec0, minorUntil: Y + 2 }, base: true, act: (c) => { delete c.minor; delete c.minorUntil; maps.profileTouched.set("c1", new Set(["minor", "minorUntil"])); fns.scheduleSave("clients", "c1"); } });
  assert.deepStrictEqual([r.server.minorUntil, r.copy.minorUntil], [null, null], JSON.stringify(r));
  assert.ok(src.includes('if (!yearMine(mine, cc)) { if (Number.isInteger(data.minorUntil)) r.minorUntil = data.minorUntil; else delete r.minorUntil; }'), "a coach rule's answer reads the same rule (takeAnswer)");
});
