// v303 (the audit of 15 Nov 2026), two of its fixes that only integrity.test.js's source-text lines stood for:
// #7: Sign out ends this device's session only. A bare sign-out ends the account's sessions everywhere (his iPad, her other phone), with work
//     still waiting there. The real Sign out button's handler in its own process (signout-probe.mjs), what the library is asked recorded.
// #14: the calendar preview's Delete workout asks first, and a workout finished, skipped or filed as missed while the question is up stays.
//     Here the change reaches this device alone (as a sync brings it), so v329's read of the server (keptOnTap) cannot be what keeps it.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { byId, el } from "./env.js";
import { today } from "../app/util.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const S7 = JSON.parse(execFileSync(process.execPath, [path.join(here, "signout-probe.mjs")], { encoding: "utf8", timeout: 60000 }).trim().split("\n").pop());
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const stop = () => { for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear(); };
const C = "4d2c1b0a-9e8f-4a7b-8c6d-5e4f3a2b1c0d", W = "7e6d5c4b-3a2f-4e1d-9c0b-8a7f6e5d4c3b";
const row = (id, label, name) => ({ id, label, name, sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const legs = () => ({ id: W, clientId: C, title: "Legs", date: today(), createdAt: "2026-11-18T08:00:00.000Z", completedAt: null, skippedAt: null, rows: [row("r1", "1", "Back squat"), row("r2", "2", "Leg curl")] });
const buttons = () => {   // the question's two buttons, their listeners kept (keep-workout-r29.test.js's)
  const H = {};
  for (const id of ["askYes", "askNo"]) { const b = el("button"); b.addEventListener = (t, fn) => { (H[id] ||= []).push(fn); }; b.removeEventListener = (t, fn) => { H[id] = (H[id] || []).filter((f) => f !== fn); }; byId.set(id, b); }
  return { answer: (id) => { for (const fn of [...(H[id] || [])]) fn({}); }, drop: () => { byId.delete("askYes"); byId.delete("askNo"); } };
};
const coachOn = async (sb) => {
  stop(); app.reset(); localStorage.clear(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@example.com", view: { name: "client", id: C }, tab: "workouts" });
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb" }); sb.seed("ft_trainings", W, legs(), { client_id: C });
  await fns.syncDownNow(); await settle();
};

test("v303 (#7): Sign out, the coach's and a client's, asks the library to end this device's session only (scope local), and signs this page out", () => {
  assert.deepStrictEqual(S7.coach, { calls: [{ scope: "local" }], signedIn: false });
  assert.deepStrictEqual(S7.client, { calls: [{ scope: "local" }], signedIn: false });
});

test("v303 (#14): the preview's Delete workout: a workout finished, skipped or filed as missed while its question is up stays, here and on the server; one unchanged goes", async () => {
  for (const change of ["finished", "skipped", "missed", "unchanged"]) {
    const sb = makeSupabase(); await coachOn(sb); const q = buttons();
    try {
      app.set({ view: { name: "client", id: C }, tab: "workouts", renderedTraining: null }); fns.render();
      assert.strictEqual(fns.openPreview(W), true, change + ": the preview opens");
      const del = fns.previewItemsRaw(W).find((it) => it.label === "Delete workout"); assert.ok(del, change + ": Delete workout in its menu");
      const p = Promise.resolve(del.onPick()); await tick(400);
      const t = maps.trainings.get(W), now = new Date().toISOString();   // a sync brings the change in while the question is up (a new record object, as mergeDown's)
      if (change === "finished") maps.trainings.set(W, { ...t, completedAt: now, completedBy: "client" });
      if (change === "skipped") maps.trainings.set(W, { ...t, skippedAt: now, skipReason: "Sick" });
      if (change === "missed") maps.trainings.set(W, { ...t, missed: true });
      q.answer("askYes"); await p; await settle();
      const stays = change !== "unchanged";
      assert.deepStrictEqual([maps.trainings.has(W), sb.tables.ft_trainings.has(W)], [stays, stays], change + (stays ? ": it stays" : ": his Delete goes"));
    } finally { q.drop(); try { fns.closePreview(); } catch (_) {} stop(); app.reset(); localStorage.clear(); }
  }
});
