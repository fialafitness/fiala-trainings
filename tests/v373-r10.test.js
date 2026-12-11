// v373, check round 10 (X-1): a coach's save whose merge changes what the card's switches read on the copy here (Under 18, the year kept, the date
// of birth, the answers: another device's change met at the save) redraws the card (ui.yearBack), as the year read back does (round 9, W-1). The
// card drawn before showed the old switches, and one tap did the opposite of what it showed: his iPad's Under 18 on, the Mac's tap meant "on" turned
// it off (a teen read as an adult); a paper form signed alone, a tap meant "off" recorded a parent's signature. Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { ui } from "../app/state.js";
const app = await load();
const { fns, maps } = app;
const AG = { health: { state: "agreed", at: "2026-11-18T08:00:00.000Z", by: "client" } };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const NONE = { id: "c1", name: "Ada Fox", unit: "lb", phone: "+1 555 0101", email: "ada@x.com", choices: AG };
let n = 0; const elsewhere = (sb, change) => { const row = sb.tables.ft_clients.get("c1"); row.data = change(clone(row.data)); row.updated_at = "2026-10-14T00:00:" + String(10 + (n++ % 50)) + ".000Z"; };   // his iPad
// His Mac saves a phone change over a copy read before his iPad's `change`; `stamp` false: a save with no stamp (it reads the server first)
const run = async (change, stamp = true) => {
  const sb = makeSupabase(), calls = [], was = ui.yearBack;
  app.reset(); fns.leaveSettings(); ui.yearBack = (id) => { calls.push(id); };
  try {
    app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "client", id: "c1" } });
    const s0 = sb.seed("ft_clients", "c1", clone(NONE)); maps.clients.set("c1", clone(NONE)); maps.seenDoc.set("clients/c1", JSON.stringify(NONE)); if (stamp) maps.seenAt.set("clients/c1", s0);
    elsewhere(sb, change);
    maps.clients.get("c1").phone = "+1 555 0202"; fns.scheduleSave("clients", "c1"); await settle();
    return { calls, copy: maps.clients.get("c1"), server: sb.tables.ft_clients.get("c1").data };
  } finally { ui.yearBack = was; quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); }
};

for (const stamp of [true, false]) {
  test("v373 (check round 10, X-1): his save meets his iPad's Under 18 on: the merged copy redraws the card " + (stamp ? "(a conflict)" : "(read first: no stamp)"), async () => {
    const r = await run((d) => ({ ...d, minor: true }), stamp);
    assert.deepStrictEqual([r.copy.minor, r.server.minor, r.server.phone, r.calls], [true, true, "+1 555 0202", ["c1"]], JSON.stringify(r));
  });
}

test("v373 (check round 10, X-1): his save meets her own adult date: the merged copy redraws the card", async () => {
  const r = await run((d) => ({ ...d, birthday: "1990-06-05", dobAt: "2026-12-11T09:30:00.000Z" }));
  assert.deepStrictEqual([r.copy.birthday, r.calls], ["1990-06-05", ["c1"]], JSON.stringify(r));
});

test("v373 (check round 10, X-1, control): his save meets a change the card's switches never read (her email): nothing redrawn for it", async () => {
  const r = await run((d) => ({ ...d, email: "ada.fox@x.com" }));
  assert.deepStrictEqual([r.copy.email, r.calls], ["ada.fox@x.com", []], JSON.stringify(r));
});
