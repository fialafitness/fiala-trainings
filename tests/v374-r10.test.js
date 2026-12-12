// v374, check round 10 (J-1 to J-4): a record shut while her workout's page, its calendar preview or the report's sheet is up leaves them (her
// page and its card; no PDF of hers), and a reload stored on her workout lands on her page (J-1); a restore keeps the parent link and his notes
// for every record still shut, and a shut teen's own sign-in as here, never one from the file (J-2); an Agree stands while it covers everything
// her own app logged, so a date slip put right keeps it, and only a set she logged after it voids it (J-3; the server's side: pg/child.mjs); a
// parent marked 'gone' (she was 13 once) is asked anew for a child again (J-4). All fail on the code before round 10. Made-up people only.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();
const coach = () => { app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend }); };
const quiet = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); maps.dirty.clear(); };
const MADE = (at, again) => ({ kind: "child", answer: "made", at, by: "coach", ...(again ? { again: true } : {}) });
const ANS = (answer, at) => ({ kind: "child", answer, at, got: at, by: "parent", name: "Jane Smith", via: "app" });
// the preview's cards drawn into elements that keep what is put in them (as preview.test.js's seeing: the shared stand-in drops them)
const seeing = (fn) => { const make = document.createElement, cards = document.getElementById("pvCards"), chip = (sel) => (sel === ".chip" ? make("div") : null);
  document.createElement = (tag) => { const e = make(tag); e.kids = []; e.append = (...k) => { e.kids.push(...k); }; e.appendChild = (c) => { e.kids.push(c); return c; }; e.closest = chip; e.querySelector = () => { const c = make("input"); c.closest = chip; return c; }; e.querySelectorAll = (sel) => (sel === ".specs .chip" ? [make("div"), make("div")] : []); return e; };
  cards.replaceChildren = () => {}; try { return fn(); } finally { document.createElement = make; delete cards.replaceChildren; } };
const LATE_NO = () => ({ kind: "child", answer: "decline", at: (Y - 2) + "-12-30T03:00:00.000Z", got: Y + "-01-02T17:00:00.000Z", by: "parent", name: "Jane Smith", via: "app", late: true });

test("v374 round 10 (J-1): her record shut while her workout's page or its preview is up: back to her page, the preview closed; the report's Share builds nothing", () => {
  try {
    coach(); maps.clients.set("j1p", { id: "j1p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    maps.clients.set("j1k", { id: "j1k", name: "Ava Smith", first: "Ava", last: "Smith", unit: "lb", birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", parent: { id: "j1p" }, choices: { log: [MADE((Y - 3) + "-06-01T18:00:00.000Z")] } });   // made a child at 11, no answer, nothing of hers: open at 13
    maps.trainings.set("j1w", { id: "j1w", clientId: "j1k", title: "Upper", date: fns.today(), createdAt: fns.today() + "T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, reps: "8", setsDone: 0, weights: [], repsDone: [] }] });
    seeing(() => {
      app.set({ view: { name: "training", id: "j1w" } }); fns.render();
      assert.strictEqual(app.get().view.name, "training", "(the setup: her workout open)");
      maps.clients.get("j1k").choices.log.push(LATE_NO());   // Jane's Don't Allow, given at 12, lands
      fns.render();
      assert.deepStrictEqual([app.get().view.name, app.get().view.id], ["client", "j1k"], "back to her page");
      maps.clients.get("j1k").choices.log.pop(); fns.render();
      assert.strictEqual(fns.openPreview("j1w"), true, "(the setup: her preview up)");
      maps.clients.get("j1k").choices.log.push(LATE_NO()); fns.render();
      assert.strictEqual(fns.previewState(), null, "the preview closed");
    });
    const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8"), body = src.slice(src.indexOf("async function shareReport("), src.indexOf("const fonts = await loadReportFonts();", src.indexOf("async function shareReport(")));
    assert.ok(body.includes("if (!canPlan(c)) { childBlocked(c); return; }"), "Share refuses a shut record before building");
  } finally { quiet(); try { fns.closePreview(); } catch (_) {} app.reset(); }
});

test("v374 round 10 (J-2): a restore of a backup from before she was made a child: a teen still shut keeps her parent link, her own sign-in as here, and his notes as here", () => {
  try {
    coach();
    const P = "3b4e28ba-2fa1-41d2-883f-0016d3cca4c2", K = "1b4e28ba-2fa1-41d2-883f-0016d3cca4c1";
    const jane = { id: P, name: "Jane Smith", first: "Jane", last: "Smith", unit: "lb", email: "jane@example.com", phone: "+13105550100" };
    const mia = { id: K, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", phone: "+13105550111", birthday: (Y - 14) + "-01-01", dobAt: (Y - 3) + "-06-01T18:00:00.000Z", parent: { id: P }, notes: { log: [] }, choices: { log: [MADE((Y - 3) + "-06-01T18:00:00.000Z"), LATE_NO()] } };   // shut by Jane's late Don't Allow; her own phone, no email
    maps.clients.set(P, JSON.parse(JSON.stringify(jane))); maps.seenAt.set("clients/" + P, "S1");
    maps.clients.set(K, JSON.parse(JSON.stringify(mia))); maps.seenAt.set("clients/" + K, "S2");
    assert.strictEqual(fns.canPlan(maps.clients.get(K)), false, "(the setup: shut)");
    const old = { id: K, name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", email: "mia.old@example.com", phone: "+13105550199", birthday: (Y - 14) + "-01-01", notes: { log: [{ id: "n1", at: (Y - 4) + "-01-01T10:00:00.000Z", text: "An old note of his" }] } };   // his backup from before she was made a child
    fns.applyRestore(fns.planRestore({ app: "fiala-trainings", format: 1, clients: { [P]: jane, [K]: old }, trainings: {} }));
    const m = maps.clients.get(K);
    assert.deepStrictEqual([m.parent && m.parent.id, m.email || null, m.phone, (m.notes && m.notes.log || []).length], [P, null, "+13105550111", 0], "the parent link, her phone (no old email) and his notes as here");
  } finally { quiet(); app.reset(); }
});

test("v374 round 10 (J-3): an Agree that covered everything she logged stands at 13 after she was made a child again; a set of hers after it voids it", () => {
  try {
    coach(); maps.clients.set("j3p", { id: "j3p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    maps.clients.set("j3k", { id: "j3k", name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: (Y - 1) + "-11-01T10:00:00.000Z", parent: { id: "j3p" }, choices: { log: [MADE((Y - 4) + "-05-01T10:00:00.000Z"), ANS("agree", (Y - 4) + "-05-02T10:00:00.000Z"), MADE((Y - 1) + "-11-01T10:00:00.000Z", true)] } });   // 13 since Jan 1
    maps.trainings.set("j3t", { id: "j3t", clientId: "j3k", title: "Her own", date: (Y - 5) + "-06-01", createdAt: (Y - 5) + "-06-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, weights: [30], repsDone: [8], logSeq: 1 }] });   // logged before she was first made a child, named in Jane's question
    const c = maps.clients.get("j3k");
    assert.strictEqual(fns.canPlan(c), true, "Jane's Agree covered it: open");
    maps.trainings.get("j3t").date = (Y - 1) + "-06-01";   // logged at 12, after Jane's Agree, in the app he gave her at a wrong 13
    assert.deepStrictEqual([fns.canPlan(c), fns.childWords(c).state], [false, "closed"], "a set after it: shut");
  } finally { quiet(); app.reset(); }
});

test("v374 round 10 (J-4): a parent marked 'gone' (her late answer when she was 13 once) is asked anew for a child again", () => {
  try {
    coach();
    maps.clients.set("j4p", { id: "j4p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb", choices: { kids: { j4k: { state: "gone", at: (Y - 1) + "-03-01T10:00:00.000Z", via: "app" } } }, kids: [{ id: "j4k", first: "Ivy" }] });
    maps.clients.set("j4k", { id: "j4k", name: "Ivy Smith", first: "Ivy", last: "Smith", unit: "lb", birthday: (Y - 12) + "-06-01", dobAt: Y + "-11-01T10:00:00.000Z", parent: { id: "j4p" }, choices: { log: [MADE((Y - 4) + "-05-01T10:00:00.000Z"), MADE(Y + "-11-01T10:00:00.000Z", true)] } });   // a child again, waiting
    fns.kidsPass();
    const p = maps.clients.get("j4p"), x = (p.kids || []).find((k) => k.id === "j4k");
    assert.ok(x && x.asked, "his app asks Jane again");
    assert.strictEqual(fns.kidOpen(p, x), true, "Jane's app asks");
  } finally { quiet(); app.reset(); }
});
