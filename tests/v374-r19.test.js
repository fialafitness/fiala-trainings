// v374, check round 19 (S-1 to S-6; S-4's notes in CLAUDE.md, S-5's words for his call; S-3's voiding of an agreement from a parent under 18
// was taken back in round 20, T-1 to T-3: the agreement stands, as given): Change Parent or Guardian asks with the name signed (S-1); its read of the server's answer changes nothing once he has left the page (S-2); the child card's
// Choose for a child whose parent is linked goes Change Parent or Guardian's way, asking first over an agreement the server holds (S-6). All
// fail on the code before round 19. Made-up people only.
import { test, assert, tick } from "./assert.js";
import { byId, el } from "./env.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const $ = (id) => document.getElementById(id);
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); maps.clients.set("s9p", { id: "s9p", name: "Alex Lee", first: "Alex", last: "Lee", email: "alex@example.com", unit: "lb" }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };
const MIA = (extra) => ({ id: "s9k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", birthday: (Y - 9) + "-04-02", dobAt: "2026-11-30T10:00:00.000Z", parent: { id: "s9p" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 1) + "-12-01T10:00:00.000Z", by: "coach", rows: [] }] }, ...(extra || {}) });
const AGREED = (at) => ({ state: "agreed", at, by: "parent", name: "Alex Lee", via: "app" });
const asking = async (fn, row) => {   // runs fn with the question's buttons stood in for, and a server answering one read (row) after `wait`; says what was asked
  const H = {}, keep = ["askYes", "askNo"].map((id) => [id, byId.get(id)]);
  for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, f) => { (H[id] ||= []).push(f); }; b.removeEventListener = (t, f) => { H[id] = (H[id] || []).filter((x) => x !== f); }; byId.set(id, b); }
  try {
    if (row !== undefined) app.set({ sb: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: row ? { data: row } : null }) }) }) }) } });
    $("askText").textContent = ""; const done = fn(); await tick(60);
    const said = app.get().asking ? $("askText").textContent : ""; for (const f of [...(H.askNo || [])]) f({}); await done; return said;
  } finally { for (const [id, b] of keep) byId.set(id, b); app.set({ sb: null }); }
};

test("v374 round 19 (S-1, as settled in round 20): Change Parent or Guardian over an agreement asks with the name signed (never \"Not chosen\"), a parent known since to be under 18 too", async () => {
  try {
    coach(); maps.clients.get("s9p").minor = true; maps.clients.set("s9k", MIA({ choices: { child: AGREED("2026-12-02T10:00:00.000Z"), log: [] } }));
    assert.ok(/^Alex Lee’s agreement ends/.test(await asking(() => fns.changeParent("s9k"))), "asked, with Alex's name");
  } finally { quiet(); app.reset(); }
});

test("v374 round 19 (S-2): Change Parent or Guardian's read of the server's answer: he left the page meanwhile, nothing comes up", async () => {
  try {
    coach(); maps.clients.set("s9k", MIA()); app.set({ view: { name: "client", id: "s9k" } });
    const row = { ...MIA(), choices: { child: AGREED("2026-12-02T10:00:00.000Z"), log: [] } };
    const said = await asking(() => { const p = fns.changeParent("s9k"); app.set({ view: { name: "clients" } }); return p; }, row);
    assert.strictEqual(said, "", "nothing over the Clients page");
  } finally { quiet(); app.reset(); }
});

test("v374 round 19 (S-6): the child card's Choose for a child whose parent's record was deleted here: it asks first over the server's agreement", async () => {
  try {
    coach(); maps.clients.set("s9k", MIA()); maps.clients.delete("s9p"); app.set({ view: { name: "client", id: "s9k" } });
    assert.strictEqual(fns.childWords(maps.clients.get("s9k")).state, "none", "(the setup: Choose)");
    const row = { ...MIA(), choices: { child: AGREED("2026-12-02T10:00:00.000Z"), log: [] } };
    const said = await asking(() => fns.childTap("s9k"), row);
    assert.ok(/Alex Lee’s agreement ends/.test(said), "asked first: " + said);
  } finally { quiet(); app.reset(); }
});
