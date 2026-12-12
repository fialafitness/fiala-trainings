// v374, check round 1 (19 findings, A-1 to A-19, scratchpad r1/A.txt): the fixes that a Node test reaches. The page's own (Back from the parent's
// page, Change Parent or Guardian, the day picker, Add Note, the parent's question while paused, Delete Client's words) are in v374-child-probe.mjs,
// asserted in v374-child.test.js. Each fails on the code before round 1 (the reviewer's scripts showed each one; the server's own on PGlite).
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { isChild, childReady, kidAnswer } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear(), DAY = Y + "-06-15", AT = "2026-12-11T10:00:00.000Z";

test("v374 round 1 (A-11, A-12): with no date of birth, a child by the year kept only while it says under 13 for certain; in the year a client turns 13, one who signs in stays a client, a child with no sign-in stays a child", () => {
  const y13 = Y;   // born Y - 13: minorUntil Y + 5, she turns 13 this year
  assert.deepStrictEqual([isChild({ minorUntil: y13 + 5 + 1, email: "a@x.com" }, DAY), isChild({ minorUntil: y13 + 5, email: "a@x.com", parent: { id: "p" } }, DAY), isChild({ minorUntil: y13 + 5, parent: { id: "p" } }, DAY), isChild({ minorUntil: y13 + 5 }, DAY), isChild({ minorUntil: y13 + 4, parent: { id: "p" } }, DAY)],
    [true, false, true, false, false], "under 13 for certain (the year before she turns 13): a child; the year she turns 13: one with her own email is a client, a child with no sign-in stays one; past it, no child");
  assert.strictEqual(isChild({ birthday: (Y - 13) + "-12-31", email: "a@x.com" }, DAY), true, "a date of birth decides (12 until Dec 31)");
});

test("v374 round 1 (A-10): a parent's Don't Allow keeps the records shut at 13 too, until the coach deletes them or a parent agrees", () => {
  const declined = { birthday: (Y - 13) + "-01-01", parent: { id: "p" }, choices: { child: { state: "declined", at: AT } } };
  assert.deepStrictEqual([childReady(declined, DAY), childReady({ ...declined, choices: { child: { state: "agreed", at: AT } } }, DAY), childReady({ birthday: (Y - 13) + "-01-01", parent: { id: "p" } }, DAY)], [false, true, true]);
});

test("v374 round 1 (A-4, A-13): a parent's answer 'gone' (13 now) counts as answered; the coach's app asks again when the child waits while the parent's mark says answered", () => {
  const mom = { kids: [{ id: "k1", first: "Mia" }, { id: "k2", first: "Ava", asked: "2026-12-12T10:00:00.000Z" }, { id: "k3", first: "Leo" }], choices: { kids: { k1: { state: "gone", at: AT }, k2: { state: "agreed", at: AT }, k3: { state: "declined", at: AT } } } };
  assert.deepStrictEqual([!!kidAnswer(mom, "k1"), fns.kidOpen(mom, mom.kids[0]), fns.kidOpen(mom, mom.kids[1]), fns.kidOpen(mom, mom.kids[2])], [true, false, true, false], "gone: answered; asked after her answer: open again; answered, nothing newer: closed");
});

test("v374 round 1 (A-2, A-5, A-13, A-18): after each sync, every parent's list of children follows the children's own links; a child restored waits and her parent is asked again; a child's files are emptied once", () => {
  app.reset(); app.set({ signedIn: true, clientMode: false });
  const kid = (id, extra) => ({ id, name: "Kid " + id, first: "Kid" + id, unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: AT, ...extra });
  maps.clients.set("p1", { id: "p1", name: "Jane Smith", first: "Jane", unit: "lb", email: "jane@x.com", kids: [{ id: "gone", first: "Gone" }, { id: "k3", first: "Kid3" }] });
  maps.clients.set("p2", { id: "p2", name: "Sam Example", first: "Sam", unit: "lb", email: "sam@x.com", choices: { kids: { k2: { state: "agreed", at: AT, via: "app" } } } });
  maps.clients.set("k1", kid("k1", { parent: { id: "p1" } }));                     // linked, the reply lost: not on Jane's list
  maps.clients.set("k2", kid("k2", { parent: { id: "p2" } }));                     // restored: no answer on her record, Sam's mark says agreed
  maps.clients.set("k3", kid("k3", { parent: { id: "p2" } }));                     // relinked to Sam: still on Jane's list
  maps.clients.set("k4", kid("k4", { parent: { id: "p1" }, birthday: (Y - 14) + "-01-01" }));   // 14 now: no child
  const saved = []; const was = fns.scheduleSave; maps.timers.clear();
  fns.kidsPass();
  const jane = maps.clients.get("p1"), sam = maps.clients.get("p2");
  assert.deepStrictEqual((jane.kids || []).map((k) => k.id), ["k1"], "Jane's list: the child linked to her, the deleted one and the one relinked gone, the 14-year-old not on it");
  assert.deepStrictEqual((sam.kids || []).map((k) => k.id).sort(), ["k2", "k3"]);
  const k2 = sam.kids.find((k) => k.id === "k2"); assert.ok(k2.asked && Date.parse(k2.asked) > Date.parse(AT) && fns.kidOpen(sam, k2), "the restored child waits: Sam is asked again");
  assert.ok(maps.dirty.has("clients/p1") || maps.timers.has("clients/p1"), "Jane's record saved");
  const before = JSON.stringify([jane.kids, sam.kids]); fns.kidsPass(); assert.strictEqual(JSON.stringify([maps.clients.get("p1").kids, maps.clients.get("p2").kids]), before, "a second pass changes nothing (no save back and forth)");
  app.reset();
});

test("v374 round 1 (A-2): a restore keeps a parent's list of children as here; a child's own sign-in never comes back", () => {
  const C = "1b4e28ba-2fa1-41d2-883f-0016d3cca4aa", P = "3b4e28ba-2fa1-41d2-883f-0016d3cca4aa";
  app.reset(); app.set({ signedIn: true, clientMode: false, backend: fns.cloudBackend });
  maps.clients.set(P, { id: P, name: "Jane Smith", unit: "lb", email: "jane@example.com", kids: [{ id: C, first: "Mia" }] }); maps.seenAt.set("clients/" + P, "S1");
  maps.clients.set(C, { id: C, name: "Mia Smith", unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: AT, parent: { id: P } }); maps.seenAt.set("clients/" + C, "S1");
  const plan = fns.planRestore({ app: "fiala-trainings", format: 1, clients: { [P]: { id: P, name: "Jane A. Smith", unit: "lb", email: "jane@example.com" }, [C]: { id: C, name: "Mia Smith", unit: "lb", birthday: (Y - 9) + "-05-02", dobAt: AT, parent: { id: P } } }, trainings: {} });
  const j = plan.cs.find((x) => x.id === P);
  assert.deepStrictEqual([j && j.name, j && j.kids], ["Jane A. Smith", [{ id: C, first: "Mia" }]], "the file's name, the list as here (a backup from before Mia was linked never takes her off it)");
  app.reset();
});
