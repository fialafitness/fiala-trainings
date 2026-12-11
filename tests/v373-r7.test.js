// v373, check round 7 (U-1): whose year kept (`minorUntil`) a coach's save keeps is decided once for each copy, before the merge changes it, and only
// while the copy really changed its date of birth, Under 18 or the year against the copy last read (sync.js `ownYear`). Before, a mark that was no
// change against that copy still decided: marks a landed save kept (a newer edit of the same client waited) dropped a year her own Delete Date of
// Birth left on the server since (a teen, then asked no parent) or wrote his old year back beside her adult date ('parent needed'); his iPad's Under 18
// off came undone; and a date turned away and back before the save dropped a teen's year. Made-up people only.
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
const NONE = { id: "c1", name: "Ada Fox", unit: "lb", choices: AG };
const TEEN = { ...NONE, birthday: (Y - 16) + "-06-05", dobAt: "2026-12-10T10:00:00.000Z" };
const coach = (rec0) => {
  const sb = makeSupabase(); app.reset(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" } });
  const s0 = sb.seed("ft_clients", "c1", clone(rec0)); maps.clients.set("c1", clone(rec0)); maps.seenAt.set("clients/c1", s0); maps.seenDoc.set("clients/c1", JSON.stringify(rec0));
  return sb;
};
let n = 0; const elsewhere = (sb, change) => { const row = sb.tables.ft_clients.get("c1"); row.data = change(clone(row.data)); row.updated_at = "2026-10-14T00:00:" + String(10 + (n++ % 50)) + ".000Z"; };   // her phone or his iPad
const done = () => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); };

// His change lands (as flushOne leaves it while a newer edit of the same client waits: the copy read is the copy that landed, his marks stay);
// then the server changes elsewhere; then his next save goes.
const landedThenElsewhere = async (rec0, act, change) => {
  const sb = coach(rec0);
  try {
    act(); quiet();
    const landed = clone(maps.clients.get("c1")), s1 = sb.seed("ft_clients", "c1", landed);
    maps.seenAt.set("clients/c1", s1); maps.seenDoc.set("clients/c1", JSON.stringify(landed));   // his save landed; his marks stay
    maps.clients.get("c1").phone = "+1 555 0100";                       // the newer edit that waited
    elsewhere(sb, change);
    const marks = [...(maps.profileTouched.get("c1") || [])];          // as his next save starts
    fns.scheduleSave("clients", "c1"); await settle();
    return { marks, server: pick(sb.tables.ft_clients.get("c1").data), copy: pick(maps.clients.get("c1")), note: fns.cardHealthNote(maps.clients.get("c1")) };
  } finally { done(); }
};

test("v373 (check round 7, U-1): his teen date landed, then her own Delete Date of Birth: the year it left stays, and a parent is still asked", async () => {
  const r = await landedThenElsewhere(NONE, () => fns.setProfile("c1", "birthday", (Y - 15) + "-03-01"), (d) => { delete d.birthday; delete d.dobAt; d.minorUntil = Y + 3; return d; });
  assert.ok(r.marks.includes("birthday"), "his marks stayed (the case): " + JSON.stringify(r.marks));
  assert.deepStrictEqual([r.server, r.copy], [{ birthday: null, minor: false, minorUntil: Y + 3 }, { birthday: null, minor: false, minorUntil: Y + 3 }], JSON.stringify(r));
  assert.strictEqual(r.note, "Waiting for a parent or guardian to agree in Ada’s app.");
});

test("v373 (check round 7, U-1): the same with his iPad's Under 18 on meanwhile: the year stays beside it", async () => {
  const r = await landedThenElsewhere(NONE, () => fns.setProfile("c1", "birthday", (Y - 15) + "-03-01"), (d) => { delete d.birthday; delete d.dobAt; d.minorUntil = Y + 3; d.minor = true; return d; });
  assert.deepStrictEqual(r.server, { birthday: null, minor: true, minorUntil: Y + 3 }, JSON.stringify(r));
});

test("v373 (check round 7, U-1): his Delete of her teen date landed, then her own adult date: no old year written back beside it", async () => {
  const r = await landedThenElsewhere(TEEN, () => fns.setProfile("c1", "birthday", null), (d) => { d.birthday = "1990-06-05"; d.dobAt = "2026-12-11T09:00:00.000Z"; delete d.minorUntil; return d; });
  assert.ok(r.marks.includes("minorUntil"), "his marks stayed (the case): " + JSON.stringify(r.marks));
  assert.deepStrictEqual([r.server, r.copy], [{ birthday: "1990-06-05", minor: false, minorUntil: null }, { birthday: "1990-06-05", minor: false, minorUntil: null }], JSON.stringify(r));
});

test("v373 (check round 7, U-1): his Delete of her teen date landed, then his iPad's Under 18 off: the iPad's off stands", async () => {
  const r = await landedThenElsewhere(TEEN, () => fns.setProfile("c1", "birthday", null), (d) => { delete d.minor; delete d.minorUntil; return d; });
  assert.deepStrictEqual(r.server, { birthday: null, minor: false, minorUntil: null }, JSON.stringify(r));
});

for (const [label, act] of [["his date turned away and back to the one he read", () => { fns.setProfile("c1", "birthday", "1990-06-05"); fns.setProfile("c1", "birthday", TEEN.birthday); }],
                            ["his Delete of her date, then the same date entered again", () => { fns.setProfile("c1", "birthday", null); fns.setProfile("c1", "birthday", TEEN.birthday); }]]) {
  test("v373 (check round 7, U-1): " + label + " before his save went, over her own Delete meanwhile: her Delete and its year stand", async () => {
    const sb = coach(TEEN);
    try {
      elsewhere(sb, () => ({ ...clone(NONE), minorUntil: Y + 2 }));
      act(); await settle();
      const r = { server: pick(sb.tables.ft_clients.get("c1").data), copy: pick(maps.clients.get("c1")) };
      assert.deepStrictEqual([r.server, r.copy], [{ birthday: null, minor: false, minorUntil: Y + 2 }, { birthday: null, minor: false, minorUntil: Y + 2 }], JSON.stringify(r));
    } finally { done(); }
  });
}

test("v373 (check rounds 4 to 7, controls): his new date still decides over a year the server kept; Under 18 switched off still clears one", async () => {
  { const sb = coach(TEEN);
    try { elsewhere(sb, () => ({ ...clone(NONE), minorUntil: Y + 2 })); fns.setProfile("c1", "birthday", "1990-06-05"); await settle();
      assert.deepStrictEqual(pick(sb.tables.ft_clients.get("c1").data), { birthday: "1990-06-05", minor: false, minorUntil: null }, "his date"); } finally { done(); } }
  { const rec0 = { ...NONE, minor: true }, sb = coach(rec0);
    try { elsewhere(sb, (d) => ({ ...d, minorUntil: Y + 2 })); const c = maps.clients.get("c1"); delete c.minor; delete c.minorUntil; maps.profileTouched.set("c1", new Set(["minor", "minorUntil"])); fns.scheduleSave("clients", "c1"); await settle();
      assert.deepStrictEqual(pick(sb.tables.ft_clients.get("c1").data), { birthday: null, minor: false, minorUntil: null }, "his switch off"); } finally { done(); } }
});
