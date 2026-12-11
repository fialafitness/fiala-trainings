// v373, check round 9 (W-1 to W-3), after round 8's read-back of the year kept. W-2: only a write that changes the date of birth (or one with no copy
// read) asks for the record back: the guard's year rules act only then, and every other save of a client or of the Templates record downloads no
// record, as since v331. W-1: a year read back on the copy here redraws the card (its switches acted on the new year under the old look: one tap on
// Under 18 turned a teen into an adult). W-3: round 29's own-write check sees the copy sent as the guard stores it (the date's stamp the server's,
// the year by E-2 and Q-2), so a lost answer of a write that set a date is still known as this page's own and a change made since is not undone.
// The stand-in server runs the guard's date-stamp and year rules on every write before it stores and answers it. Made-up people only.
import fs from "node:fs";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { ui } from "../app/state.js";
const app = await load();
const { fns, maps } = app;
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const Y = new Date().getFullYear(), AG = { health: { state: "agreed", at: "2026-11-18T08:00:00.000Z", by: "client" } };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clone = (x) => JSON.parse(JSON.stringify(x));
const LA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const teen = (b) => { if (!b) return false; const [y, m, d] = b.split("-").map(Number), [ty, tm, td] = LA.split("-").map(Number); let a = ty - y; if (tm < m || (tm === m && td < d)) a--; return a < 18; };
let stamp = 0;
const guard = (old, nw) => { const d = clone(nw), ob = (old && old.birthday) || "", nb = d.birthday || "";   // client-consent.sql's guard: the date's stamp, E-2, Q-2
  if (nb === "") delete d.dobAt; else if (old && nb === ob) { if (old.dobAt) d.dobAt = old.dobAt; else delete d.dobAt; } else d.dobAt = "2026-12-11T20:00:00." + String(++stamp % 1000).padStart(3, "0") + "Z";
  if (old && nb === "" && ob !== "" && teen(ob)) d.minorUntil = Math.max(+ob.slice(0, 4) + 18, Number.isInteger(d.minorUntil) ? d.minorUntil : 0);
  if (nb !== "" && "minorUntil" in d && (!old || ob !== nb)) delete d.minorUntil;
  return d; };
const withGuard = (sb) => { const from = sb.from; sb.from = (table) => { const b = from(table); if (table !== "ft_clients") return b; const ou = b.update, os = b.upsert;
  b.update = (row) => { const r0 = sb.tables.ft_clients.get(row.id); ou({ ...row, data: guard(r0 ? r0.data : null, row.data) }); return b; };
  b.upsert = (row, o) => { const r0 = sb.tables.ft_clients.get(row.id); os({ ...row, data: guard(r0 ? r0.data : null, row.data) }, o); return b; };
  return b; }; return sb; };
const NONE = { id: "c1", name: "Ada Fox", unit: "lb", phone: "+1 555 0101", choices: AG };
const TEEN = { ...NONE, birthday: (Y - 16) + "-06-05", dobAt: "2026-12-10T10:00:00.000Z" };
const coach = (rec0) => {
  const sb = withGuard(makeSupabase()); app.reset(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" } });
  const s0 = sb.seed("ft_clients", "c1", clone(rec0)); maps.clients.set("c1", clone(rec0)); maps.seenAt.set("clients/c1", s0); maps.seenDoc.set("clients/c1", JSON.stringify(rec0));
  return sb;
};
const done = () => { quiet(); app.set({ saveWait: 0, offline: false }); app.reset(); fns.leaveSettings(); localStorage.clear(); };
const writes = (sb) => sb.log.filter((e) => e.table === "ft_clients" && (e.op === "update" || e.op === "upsert"));

test("v373 (check round 9, W-2): a client save that leaves the date of birth alone downloads no record; one that changes it asks for the record back", async () => {
  const sb = coach(NONE);
  try {
    maps.clients.get("c1").phone = "+1 555 0202"; fns.scheduleSave("clients", "c1"); await settle();
    fns.setProfile("c1", "birthday", "1990-06-05"); await settle();
    assert.deepStrictEqual(writes(sb).map((e) => /\bdata\b/.test(e.back || "")), [false, true], JSON.stringify(writes(sb).map((e) => e.back)));
  } finally { done(); }
});

test("v373 (check round 9, W-1): a year read back on the copy here redraws the card (ui.yearBack, which paints the card while it or one of its pages is up)", async () => {
  const sb = coach(TEEN), calls = [], was = ui.yearBack;
  ui.yearBack = (id) => { calls.push(id); };
  try {
    fns.setProfile("c1", "birthday", "1990-06-05"); fns.setProfile("c1", "birthday", null); await settle();   // offline: a teen's date turned to an adult's, then deleted
    assert.deepStrictEqual([sb.tables.ft_clients.get("c1").data.minorUntil, maps.clients.get("c1").minorUntil, calls], [Y + 2, Y + 2, ["c1"]], "the year back, the card told");
  } finally { ui.yearBack = was; done(); }
  assert.ok(src.includes('yearBack: (id) => { if (!S.clientMode && S.view.name === "client" && S.view.id === id && cardOpen()) paintCard(); }'), "main.js paints the card");
});

// His save lands on the server, but its answer is lost (the app gives up first: no signal); then he changes something; that save meets the conflict.
const lost = async (rec0, first, then) => {
  const sb = coach(rec0);
  try {
    app.set({ saveWait: 80 }); sb.delayMs = 400;
    first(maps.clients.get("c1")); fns.scheduleSave("clients", "c1");
    await sleep(1800);                                                  // the save went, the app gave up, the write landed
    const landed = clone(sb.tables.ft_clients.get("c1").data);
    sb.delayMs = 0; app.set({ saveWait: 0, offline: false });
    then(maps.clients.get("c1")); fns.scheduleSave("clients", "c1"); await settle();
    return { landed, server: sb.tables.ft_clients.get("c1").data, copy: maps.clients.get("c1") };
  } finally { done(); }
};

test("v373 (check round 9, W-3): her date entered, the answer lost, then his Delete Date of Birth: his Delete stands", async () => {
  const r = await lost(NONE, () => fns.setProfile("c1", "birthday", "1990-06-05"), () => fns.setProfile("c1", "birthday", null));
  assert.strictEqual(r.landed.birthday, "1990-06-05", "the lost write landed");
  assert.deepStrictEqual([r.server.birthday || null, r.copy.birthday || null], [null, null], "his Delete undone: " + JSON.stringify([r.server, r.copy]));
});

test("v373 (check round 9, W-3): her date and a new phone in one save, the answer lost, the phone put back: the phone stays put back", async () => {
  const r = await lost(NONE, (c) => { fns.setProfile("c1", "birthday", "1990-06-05"); c.phone = "+1 555 0202"; }, (c) => { c.phone = "+1 555 0101"; });
  assert.strictEqual(r.landed.phone, "+1 555 0202", "the lost write landed");
  assert.deepStrictEqual([r.server.phone, r.copy.phone, r.server.birthday], ["+1 555 0101", "+1 555 0101", "1990-06-05"], JSON.stringify([r.server, r.copy]));
});

test("v373 (check round 9, W-3, control): the same with no date in the lost save (round 29's own-write check, as before)", async () => {
  const r = await lost(NONE, (c) => { c.phone = "+1 555 0202"; }, (c) => { c.phone = "+1 555 0101"; });
  assert.deepStrictEqual([r.server.phone, r.copy.phone], ["+1 555 0101", "+1 555 0101"], JSON.stringify([r.server, r.copy]));
});
