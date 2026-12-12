// v374, check round 8 (H-1, H-2; H-3 is a known limit in CLAUDE.md): client_set_child logs a parent's late answer only when it was given
// while the child was under 13 (H-1: one given at 13, in the parent's app asking from its copy before a sync, shut a teen's whole record or
// opened what she logged under 13), and the child guard stamps every child's record with the server's 'made' (H-2: a New Client child had
// none, so once her date of birth was deleted, the sets she logged at 13 in the app he gave her shut her record). The rules run on PGlite
// (pg/child.mjs); here their source, and the app reading a New Client child as the server now stamps her. The source checks fail on the code
// before round 8. Made-up people only.
import fs from "node:fs";
import { test, assert } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const Y = new Date().getFullYear();

test("v374 round 8 (H-1, H-2): client-child.sql logs a late answer only when given under 13, and the child guard stamps a child's record that has no stamp", () => {
  const sql = fs.readFileSync(new URL("../supabase/client-child.sql", import.meta.url), "utf8");
  assert.ok(sql.includes("extract(year from age((v_at at time zone 'America/Los_Angeles')::date, ft_date(v_data ->> 'birthday'))) < 13") && sql.includes("extract(year from (v_at at time zone 'America/Los_Angeles'))::numeric < (v_data ->> 'minorUntil')::numeric - 4"), "H-1: given under 13, by the date of birth or the year");
  const g = sql.slice(sql.indexOf("create or replace function ft_child_guard()"), sql.indexOf("drop trigger if exists ft_clients_young"));
  assert.ok(/e ->> 'answer' = 'made'\) then/.test(g) && g.includes("jsonb_build_object('kind', 'child', 'answer', 'made', 'at', now()"), "H-2: the guard stamps");
});

test("v374 round 8 (H-2): a New Client child, as the server stamps her, given the app at 13: the sets she logged that year never shut her, her date of birth deleted", () => {
  try {
    app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend });
    maps.clients.set("r8p", { id: "r8p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    maps.clients.set("r8k", { id: "r8k", name: "Mia Smith", first: "Mia", last: "Smith", unit: "lb", email: "mia@example.com", minorUntil: Y + 4, parent: { id: "r8p" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 4) + "-05-01T10:00:00.000Z", by: "coach" }] } });   // added at 9 or 10, 13 last year: no parent answered, he gave her the app, her date since deleted (the year kept)
    maps.trainings.set("r8t", { id: "r8t", clientId: "r8k", title: "Her own", date: (Y - 1) + "-11-20", createdAt: (Y - 1) + "-11-20T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, weights: [30], repsDone: [8], logSeq: 1 }] });
    const c = maps.clients.get("r8k");
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c)], [false, true], "open: what she logged came after the server first held her as a child");
  } finally { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); app.reset(); }
});

test("v374 round 8 (the last stamp decides): a teen given the app at 13, then found to be younger (a date under 13 makes her a child again): what she logged before that, under 13 by the date, stays unused at 13 with no answer", () => {
  try {
    app.reset(); fns.leaveSettings(); app.set({ signedIn: true, clientMode: false, sessionEmail: "coach@example.com", backend: fns.cloudBackend });
    maps.clients.set("r8p", { id: "r8p", name: "Jane Smith", first: "Jane", email: "jane@example.com", unit: "lb" });
    maps.clients.set("r8m", { id: "r8m", name: "Lia Smith", first: "Lia", last: "Smith", unit: "lb", birthday: (Y - 13) + "-01-01", dobAt: (Y - 1) + "-11-01T10:00:00.000Z", parent: { id: "r8p" }, choices: { log: [{ kind: "child", answer: "made", at: (Y - 4) + "-05-01T10:00:00.000Z", by: "coach" }, { kind: "child", answer: "made", at: (Y - 1) + "-11-01T10:00:00.000Z", by: "coach" }] } });   // made a child at 9, given the app at a wrong 13, made a child again last November (12 by the date put right), 13 since Jan 1
    maps.trainings.set("r8u", { id: "r8u", clientId: "r8m", title: "Her own", date: (Y - 1) + "-06-01", createdAt: (Y - 1) + "-06-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "r1", label: "1", name: "Squat", sets: 3, setsDone: 1, weights: [30], repsDone: [8], logSeq: 1 }] });
    const c = maps.clients.get("r8m");
    assert.deepStrictEqual([fns.childOf(c), fns.canPlan(c), fns.childWords(c).state], [false, false, "closed"], "logged at 12, before she was made a child again: shut");
  } finally { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); app.reset(); }
});
