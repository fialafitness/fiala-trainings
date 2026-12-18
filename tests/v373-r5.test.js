// v373, check round 5: the date of birth's wheel. The page Back lands on shows the date just kept (S-1: it was saved after that page was drawn);
// the coach's date beats the server's year in a three-way merge too (S-2); a pause that came while her wheel was open keeps the date she had turned to
// when she turns it again (S-3); a session ended elsewhere keeps the waiting date (S-4: the device was wiped first, as if nothing waited); a child
// under 13 by a year kept never opens her own row but in the year she turns 13, and then keeps only a date in her own birth year, on the phone and
// on the server (S-5); a sync's redraw of her Settings repaints her row (S-6). Made-up people only.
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
const sql = fs.readFileSync(new URL("../supabase/client-profile.sql", import.meta.url), "utf8");
const Y = new Date().getFullYear();
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v373-r5-probe.mjs")], { encoding: "utf8", timeout: 240000 }).trim().split("\n").pop());

test("v373 (check round 5, S-1): the page Back lands on shows the date the wheel just kept, at once", () => {
  assert.deepStrictEqual(P.s1.atOnce, P.s1.redrawn, "the coach's card at once, as a redraw draws it");
  assert.deepStrictEqual([P.s1.atOnce.minor, P.s1.atOnce.note], ["true", "Waiting for a parent or guardian to agree in Jane’s app."], "a teen now: Under 18 by the date, a parent awaited");
  assert.deepStrictEqual(P.s1p.atOnce, P.s1p.redrawn, "a paper form signed alone: the card at once, as a redraw draws it");
  assert.deepStrictEqual([P.s1p.atOnce.paperOn, P.s1p.atOnce.note], ["false", "Waiting for a parent or guardian to sign the paper form too."], "its switch off, waiting for a parent: a tap never records a parent's signature unseen");
  assert.ok(P.s1me.atOnce !== P.s1me.before && P.s1me.atOnce === P.s1me.redrawn, "her own line at once: " + JSON.stringify(P.s1me));
});

test("v373 (check round 5, S-3): a pause that came while her wheel was open: turned again, it closes, says Access is paused, and the date she had turned to waits on the phone", () => {
  assert.deepStrictEqual([P.s3.wheel === "dob", P.s3.alerts.some((a) => /Access is paused/.test(a)), P.s3.rec, P.s3.queued], [false, true, (P.y - 38) + "-03-14", ["birthday"]], JSON.stringify(P.s3));
});

test("v373 (check round 5, S-5): a child under 13 by a year kept opens her own row only in the year she turns 13, on her own birth year, and keeps only a date in it", () => {
  assert.strictEqual(P.s5kid.off, true, "11 by the year kept: her row stays shut");
  assert.strictEqual(P.s5.off, false, "13 this year by the year kept: her row opens");
  assert.ok(P.s5.start.includes(String(P.y - 13)), "on her own birth year: " + P.s5.start);
  assert.deepStrictEqual([P.s5.other.alerts.some((a) => /13 and up/.test(a)), P.s5.other.waiting, P.s5.other.rec], [true, null, null], "another year: refused, nothing kept");
  assert.deepStrictEqual([String(P.s5.kept.birthday).slice(0, 4), P.s5.kept.minorUntil], [String(P.y - 13), null], "her birth year's date: kept, the year it replaces gone: " + JSON.stringify(P.s5));
  assert.ok(/p_key = 'birthday' and v_val is not null and coalesce\(v_data ->> 'birthday', ''\) = '' and jsonb_typeof\(v_data -> 'minorUntil'\) = 'number'/.test(sql), "client_set_profile refuses another year while the year kept says she may be under 13 (checked on PGlite)");
});

test("v373 (check round 5, S-6): a sync's redraw of her Settings repaints her date of birth's row, its lock too", () => {
  assert.ok(/Jul 1, 1985/.test(P.s6.adult) && P.s6.adult !== P.s6.before, "the coach's new date: " + JSON.stringify(P.s6));
  assert.strictEqual(P.s6.kidOff, true, "a date under 13: the row shut");
  assert.deepStrictEqual(P.errs, [], "no page errors");
});

test("v373 (check round 5, S-2): the coach's date beats the server's year in the three-way merge (a copy read), as without one", async () => {
  const sb = makeSupabase(); const AG = { health: { state: "agreed", at: "2026-11-18T08:00:00.000Z", by: "client" } };
  app.reset(); fns.leaveSettings();
  try {
    app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" } });
    const rec0 = { id: "c1", name: "Ada Fox", unit: "lb", birthday: (Y - 16) + "-06-05", dobAt: "2026-12-10T10:00:00.000Z", choices: AG };
    const s0 = sb.seed("ft_clients", "c1", { ...rec0 });
    maps.clients.set("c1", JSON.parse(JSON.stringify(rec0))); maps.seenAt.set("clients/c1", s0); maps.seenDoc.set("clients/c1", JSON.stringify(rec0));   // his copy read her teen date
    const row = sb.tables.ft_clients.get("c1"); row.data = { id: "c1", name: "Ada Fox", unit: "lb", minorUntil: Y + 2, choices: AG }; row.updated_at = "2026-10-13T00:00:50Z";   // her own Delete Date of Birth meanwhile: the year kept
    fns.setProfile("c1", "birthday", "1990-06-05");                   // he enters her real date (the wheel's close)
    await settle();
    const sent = sb.log.filter((e) => e.table === "ft_clients" && (e.op === "update" || e.op === "upsert")).map((e) => e.payload.data.minorUntil);
    assert.ok(sent.length >= 1 && sent.every((m) => m === undefined), "no save carries the server's year: " + JSON.stringify(sent));
    assert.strictEqual(maps.clients.get("c1").minorUntil, undefined, "nor his copy");
    assert.strictEqual(sb.tables.ft_clients.get("c1").data.birthday, "1990-06-05");
  } finally { quiet(); app.reset(); localStorage.clear(); }
});

test("v373 (check round 5, S-4): her session ends elsewhere with the wheel's date waiting and nothing else: the date waits in her queue, the device is not wiped", async () => {
  const sb = makeSupabase(); let told = null; sb.tables.trainers = new Map();
  const JC = "7c1d2e3f-1111-4a5b-8c9d-0e1f2a3b4c5d", AG = { zone: { state: "deny", at: "2026-11-18T08:00:00.000Z", by: "client" }, health: { state: "agreed", at: "2026-11-30T18:00:00.000Z", by: "client" } };
  sb.auth.getSession = async () => ({ data: { session: { user: { email: "ada@x.com" } } }, error: null });
  sb.auth.onAuthStateChange = (cb) => { told = cb; return { data: { subscription: { unsubscribe() {} } } }; };
  sb.seed("ft_clients", JC, { id: JC, name: "Ada Fox", unit: "lb", email: "ada@x.com", birthday: "1990-03-14", dobAt: "2026-12-10T10:00:00.000Z", choices: AG });
  sb.rpcs.client_my_data = async () => ({ clients: [{ id: JC, data: JSON.parse(JSON.stringify(sb.tables.ft_clients.get(JC).data)) }], trainings: [] });
  app.reset(); fns.leaveSettings(); localStorage.clear();
  try {
    globalThis.supabase = { createClient: () => sb }; try { await fns.boot(); await settle(); } finally { delete globalThis.supabase; }
    assert.deepStrictEqual([app.get().clientMode, app.get().myClientId], [true, JC], "her app");
    fns.dobHold(JC, "1985-03-14");                                     // her wheel rests on a new date (nothing else waits)
    sb.auth.getSession = async () => ({ data: { session: null }, error: null }); told("SIGNED_OUT", null); await settle();
    const q = JSON.parse(localStorage.getItem("fiala.pending.v1") || "null");
    assert.strictEqual(app.get().signedIn, false, "the sign-in page");
    assert.ok(q && JSON.stringify(q.profile || []).includes("birthday"), "the date in her queue: " + JSON.stringify(q && q.profile));
    assert.strictEqual(fns.dobWaiting(), null, "nothing left on the wheel");
  } finally { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); }
  assert.ok(src.includes('if (event === "SIGNED_OUT" && S.signedIn) { commitDob(); if (idleDevice()) wipeDevice();') && src.includes('norm(session.user.email) !== norm(S.sessionEmail || "")) { commitDob(); if (idleDevice()) wipeDevice();'), "both branches keep the date before asking whether anything waits");
});
