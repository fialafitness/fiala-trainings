// v373, check round 8 (V-1 to V-3), the year kept (`minorUntil`) once more. V-1: the year the server's guard stores at a coach's write (a teen date
// deleted keeps it, a date entered drops it) is read back with the write's answer, so his next save before a sync never writes his copy's year over
// it. V-2: the date decides in the merge too: a date merged in beside a year only his copy kept loses that year (an adult was held for a parent).
// V-3: each mark counts only for the change it stands for, against the copy read (a landed save's marks, with a newer edit that only switched
// Under 18 on or deleted an adult date, dropped a year her phone had left). The stand-in server runs the guard's two year rules
// (client-consent.sql, E-2 and Q-2) on every write, as Postgres's trigger does before it answers. Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear(), AG = { health: { state: "agreed", at: "2026-11-18T08:00:00.000Z", by: "client" } };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const pick = (d) => ({ birthday: (d && d.birthday) || null, minor: !!(d && d.minor === true), minorUntil: d && d.minorUntil != null ? d.minorUntil : null });
const LA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const teen = (b) => { if (!b) return false; const [y, m, d] = b.split("-").map(Number), [ty, tm, td] = LA.split("-").map(Number); let a = ty - y; if (tm < m || (tm === m && td < d)) a--; return a < 18; };
const guard = (old, nw) => { const d = clone(nw), ob = (old && old.birthday) || "", nb = d.birthday || "";   // client-consent.sql's guard, its year rules
  if (old && nb === "" && ob !== "" && teen(ob)) d.minorUntil = Math.max(+ob.slice(0, 4) + 18, Number.isInteger(d.minorUntil) ? d.minorUntil : 0);   // E-2
  if (nb !== "" && "minorUntil" in d && (!old || ob !== nb)) delete d.minorUntil;                                                                      // Q-2
  return d; };
const withGuard = (sb) => { const from = sb.from; sb.from = (table) => { const b = from(table); if (table !== "ft_clients") return b; const ou = b.update, os = b.upsert;
  b.update = (row) => { const r0 = sb.tables.ft_clients.get(row.id); ou({ ...row, data: guard(r0 ? r0.data : null, row.data) }); return b; };
  b.upsert = (row, o) => { const r0 = sb.tables.ft_clients.get(row.id); os({ ...row, data: guard(r0 ? r0.data : null, row.data) }, o); return b; };
  return b; }; return sb; };
const NONE = { id: "c1", name: "Ada Fox", unit: "lb", choices: AG };
const TEEN = { ...NONE, birthday: (Y - 16) + "-06-05", dobAt: "2026-12-10T10:00:00.000Z" };
const coach = (rec0) => {
  const sb = withGuard(makeSupabase()); app.reset(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" } });
  const s0 = sb.seed("ft_clients", "c1", clone(rec0)); maps.clients.set("c1", clone(rec0)); maps.seenAt.set("clients/c1", s0); maps.seenDoc.set("clients/c1", JSON.stringify(rec0));
  return sb;
};
let n = 0; const elsewhere = (sb, change) => { const row = sb.tables.ft_clients.get("c1"); row.data = change(clone(row.data)); row.updated_at = "2026-10-14T00:00:" + String(10 + (n++ % 50)) + ".000Z"; };   // her phone or his iPad (as the guard leaves it)
const done = () => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); };
const state = (sb) => ({ server: pick(sb.tables.ft_clients.get("c1").data), copy: pick(maps.clients.get("c1")), note: fns.cardHealthNote(maps.clients.get("c1")) });
const nextEdit = async () => { maps.clients.get("c1").phone = "+1 555 0100"; fns.scheduleSave("clients", "c1"); await settle(); };   // his next change to her card, before any sync
const WAIT = "Waiting for a parent or guardian to agree in Ada’s app.";

test("v373 (check round 8, V-1): offline he turns a teen's date to an adult's, then deletes it: the year the server's guard kept comes back with the answer, and his next save keeps it", async () => {
  const sb = coach(TEEN);
  try {
    fns.setProfile("c1", "birthday", "1990-06-05"); fns.setProfile("c1", "birthday", null); await settle();
    const first = state(sb); await nextEdit(); const r = state(sb);
    assert.deepStrictEqual(first.server, { birthday: null, minor: false, minorUntil: Y + 2 }, "the guard kept her teen date's year: " + JSON.stringify(first));
    assert.deepStrictEqual([r.server, r.copy], [{ birthday: null, minor: false, minorUntil: Y + 2 }, { birthday: null, minor: false, minorUntil: Y + 2 }], JSON.stringify(r));
    assert.strictEqual(r.note, WAIT, "a parent still asked");
  } finally { done(); }
});

test("v373 (check round 8, V-1): his Delete of a teen date over his iPad's 14-year-old date: the server's later year comes back, and his next save keeps it", async () => {
  const sb = coach(TEEN);
  try {
    elsewhere(sb, (d) => ({ ...d, birthday: (Y - 14) + "-05-05", dobAt: "2026-12-11T09:30:00.000Z" }));
    fns.setProfile("c1", "birthday", null); await settle(); await nextEdit();
    const r = state(sb);
    assert.deepStrictEqual([r.server, r.copy], [{ birthday: null, minor: false, minorUntil: Y + 4 }, { birthday: null, minor: false, minorUntil: Y + 4 }], JSON.stringify(r));
  } finally { done(); }
});

test("v373 (check round 8, V-2): a teen date he typed and deleted offline, her adult date meanwhile: the date decides, no year beside it", async () => {
  const sb = coach(NONE);
  try {
    fns.setProfile("c1", "birthday", (Y - 15) + "-03-01"); fns.setProfile("c1", "birthday", null);
    elsewhere(sb, (d) => ({ ...d, birthday: "1990-06-05", dobAt: "2026-12-11T09:30:00.000Z" }));
    await settle();
    const r = state(sb);
    assert.deepStrictEqual([r.server, r.copy], [{ birthday: "1990-06-05", minor: false, minorUntil: null }, { birthday: "1990-06-05", minor: false, minorUntil: null }], JSON.stringify(r));
    assert.notStrictEqual(r.note, WAIT, "no parent asked for an adult");
  } finally { done(); }
});

// His change lands while a newer edit of hers waits (flushOne keeps his marks; the copy read is the copy that landed); `act2` is that newer edit;
// then the server changes elsewhere; then his next save goes.
const landed = async (rec0, act1, act2, change) => {
  const sb = coach(rec0);
  try {
    act1(); quiet();
    const copy = clone(maps.clients.get("c1")), s1 = sb.seed("ft_clients", "c1", copy);
    maps.seenAt.set("clients/c1", s1); maps.seenDoc.set("clients/c1", JSON.stringify(copy));
    act2(maps.clients.get("c1"));
    elsewhere(sb, change);
    fns.scheduleSave("clients", "c1"); await settle();
    return state(sb);
  } finally { done(); }
};
const herTeenDateDeleted = (d) => { const o = { ...d }; delete o.birthday; delete o.dobAt; o.minorUntil = Y + 1; return o; };   // her phone: a teen date (17) typed, then deleted: the guard keeps its year

test("v373 (check round 8, V-3): his adult date landed, Under 18 switched on while it was out; then her teen date typed and deleted: her year stays beside his switch", async () => {
  const r = await landed(NONE, () => fns.setProfile("c1", "birthday", "1990-06-05"), (c) => { c.minor = true; maps.profileTouched.get("c1").add("minor"); fns.scheduleSave("clients", "c1"); }, herTeenDateDeleted);
  assert.deepStrictEqual(r.server, { birthday: null, minor: true, minorUntil: Y + 1 }, JSON.stringify(r));
});

test("v373 (check round 8, V-3): his adult date over a year kept landed; then his Delete of it, and her teen date typed and deleted: her year stays, a parent still asked", async () => {
  const r = await landed({ ...NONE, minorUntil: Y + 1 }, () => fns.setProfile("c1", "birthday", "1990-06-05"), () => fns.setProfile("c1", "birthday", null), herTeenDateDeleted);
  assert.deepStrictEqual([r.server, r.copy], [{ birthday: null, minor: false, minorUntil: Y + 1 }, { birthday: null, minor: false, minorUntil: Y + 1 }], JSON.stringify(r));
  assert.strictEqual(r.note, WAIT);
});
