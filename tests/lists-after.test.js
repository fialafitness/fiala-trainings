// v384 (step 7 of the outside review's program, "workouts before the optional lists"). A full read asked for the clients and workouts together with the
// four exercise lists (names, hidden, videos, subtitles), but took the workouts in only once all four lists were in or past their deadline (8 s each):
// one slow list held a first launch's workouts off the screen for up to 8 s (measured in the Browser pane on a stand-in network: 24.4 s from the tap
// with one list stalled, 17.7 s with none, a weak signal). The workouts are now taken in and drawn the moment they come; the lists are awaited after
// the drawing (sync.js listsAfter), the read's fingerprint is still kept only when all four came in, and a list that lands after the drawing and
// changes what the pages show draws them again (S.catalogVer). A list's change no longer forgets which workout is on screen (catalogBump set
// S.renderedTraining to null): a workout's cards are built again by their picture (paintSigOf), so never while a box on them is typed in; before,
// the cards were rebuilt under the typing finger (the keyboard went), which v384's order would have made likelier on a first launch.
// The first two and the fourth fail on v382 (the workouts waited for the stalled list), and so does the last (lists-typing-probe.mjs, headless Chrome);
// the third and the fifth guard what stays as it was (the fingerprint, a sign-out) and pass on both. The sixth: a send while a client's full read was
// out cancelled its fingerprint only until the read ended (older, since v378; v384's read stays open longer, after her workouts show): fails on v382.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { ui } from "../app/state.js";
import { forgetStamp } from "../app/sync.js";
const app = await load();
const { fns, maps } = app;
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const soon = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 2); return fns.localIso(d); };   // a workout still to come (local dates, never UTC)
const W = (id, title) => ({ id, clientId: "c1", title: title || "Legs", date: soon(), createdAt: "2026-11-10T16:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "sq", label: "1", name: "Back squat", sets: 4, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }] });
const CATS = ["ft_exercises", "ft_exercise_videos", "ft_exercise_hidden", "ft_exercise_subtitles"];
const DEADLINE = 5000;                                                  // the lists' deadline in these tests: long enough that any wait on a list shows
function stallOne(sb, table, rows) {                                    // one list answers only when let go (or never)
  const from = sb.from; let go = null;
  sb.from = (t) => t === table ? { select: () => new Promise((r) => { go = () => r({ data: rows || [], error: null }); }) } : from(t);
  return { go: () => { if (go) go(); }, undo: () => { sb.from = from; } };
}
function countRenders() { const r0 = ui.render; const c = { n: 0, undo: () => { ui.render = r0; } }; ui.render = (...a) => { c.n++; return r0(...a); }; return c; }
const coach = () => {
  quiet(); app.reset(); const sb = makeSupabase(); sb.counts = true;
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, catalogWait: DEADLINE });
  sb.seed("ft_clients", "c1", { id: "c1", name: "Jane Testperson", unit: "lb", email: "jane@x.com" });
  sb.seed("ft_trainings", "w1", W("w1"), { client_id: "c1" });
  return sb;
};
const client = () => {
  quiet(); app.reset(); const sb = makeSupabase();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: null, backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "clients" }, catalogWait: DEADLINE });
  const srv = { stamp: "fp-1", read: 0, asked: 0, data: { clients: [{ id: "c1", data: { name: "Jane Testperson", unit: "lb", email: "jane@x.com" } }], trainings: [{ id: "w1", data: W("w1") }] } };
  sb.rpcs.client_my_data = async () => { srv.read++; return JSON.parse(JSON.stringify(srv.data)); };
  sb.rpcs.client_my_stamp = async () => { srv.asked++; return srv.stamp; };
  return { sb, srv };
};
const until = async (cond, ms = 1000) => { const t0 = Date.now(); while (!cond() && Date.now() - t0 < ms) await tick(2); return Date.now() - t0; };

test("(v384) the coach's first read: a stalled exercise list delays the workouts by nothing; they are taken in and drawn at once, the read ends once the list is in", async () => {
  const sb = coach(), st = stallOne(sb, "ft_exercise_hidden"), renders = countRenders(); let done = false;
  try {
    const t0 = Date.now(), p = fns.syncDownNow().then((x) => { done = x; return x; });
    const waited = await until(() => maps.trainings.has("w1") && renders.n > 0);
    assert.ok(maps.trainings.has("w1") && maps.clients.has("c1"), "the workouts and clients are in although a list has not answered");
    assert.ok(renders.n >= 1, "and drawn"); assert.ok(waited < 300, "with no wait on the list (" + waited + " ms; the list's deadline is " + DEADLINE + " ms)");
    assert.strictEqual(app.get().syncedOnce, true, "the read counts as a sync already");
    assert.strictEqual(done, false, "the read itself still waits for the list");
    st.go(); assert.strictEqual(await p, true, "and ends well once it answers"); assert.ok(Date.now() - t0 < DEADLINE, "before its deadline");
  } finally { st.undo(); renders.undo(); app.set({ catalogWait: 0 }); quiet(); }
});
test("(v384) a client's first read: the same; her workouts show while a list is stalled", async () => {
  const { sb } = client(), st = stallOne(sb, "ft_exercise_subtitles"), renders = countRenders();
  try {
    const p = fns.syncDownNow();
    const waited = await until(() => maps.trainings.has("w1") && renders.n > 0);
    assert.ok(maps.trainings.has("w1"), "her workout is in"); assert.strictEqual(app.get().myClientId, "c1", "her page is hers");
    assert.ok(renders.n >= 1 && waited < 300, "drawn at once (" + waited + " ms)");
    st.go(); assert.strictEqual(await p, true);
  } finally { st.undo(); renders.undo(); app.set({ catalogWait: 0 }); quiet(); }
});
test("(v384) the fingerprint still waits for all four lists: a list that runs past its deadline leaves none (the next tick reads everything); one that came in late but in time leaves one (the next tick is small)", async () => {
  const sb = coach(); app.set({ catalogWait: 60 });
  const st = stallOne(sb, "ft_exercise_videos");
  try {
    assert.strictEqual(await fns.syncDownNow(), true); assert.ok(maps.trainings.has("w1"));
    st.undo(); await settle();
    const at = sb.log.length; await fns.syncDownNow(true); await settle();
    const reads = sb.log.slice(at).filter((l) => l.op === "select");
    assert.strictEqual(reads.filter((l) => CATS.includes(l.table)).length, 4, "the list that ran out of time is read again at the next tick, as before v384");
  } finally { st.undo(); app.set({ catalogWait: 0 }); quiet(); }
  const sb2 = coach(), st2 = stallOne(sb2, "ft_exercise_videos");
  try {
    const p = fns.syncDownNow(); await until(() => maps.trainings.has("w1")); await tick(20); st2.go(); assert.strictEqual(await p, true);
    st2.undo(); await settle();
    const at = sb2.log.length; await fns.syncDownNow(true); await settle();
    assert.strictEqual(sb2.log.slice(at).filter((l) => l.op === "select" && CATS.includes(l.table)).length, 0, "all four came in: the tick asks the two small questions only");
  } finally { st2.undo(); app.set({ catalogWait: 0 }); quiet(); }
});
test("(v384) a list that lands after the drawing and changes what the pages show draws them again; one that changes nothing draws nothing more", async () => {
  const sb = coach(), st = stallOne(sb, "ft_exercise_subtitles", [{ name_key: "backsquat", subtitle: "" }]), renders = countRenders();
  try {
    const v0 = app.get().catalogVer, p = fns.syncDownNow(); await until(() => renders.n > 0); const n0 = renders.n;
    st.go(); assert.strictEqual(await p, true);
    assert.ok(app.get().catalogVer > v0, "the subtitles changed what a card shows"); assert.strictEqual(renders.n, n0 + 1, "the pages were drawn once more");
  } finally { st.undo(); renders.undo(); app.set({ catalogWait: 0 }); quiet(); }
  const sb2 = coach(); app.set({ catalogWait: DEADLINE }); assert.strictEqual(await fns.syncDownNow(), true);   // the lists as they are, once
  const st2 = stallOne(sb2, "ft_exercise_hidden"), renders2 = countRenders();
  try {
    const p = fns.syncDownNow(); await until(() => renders2.n > 0); const n0 = renders2.n;
    st2.go(); assert.strictEqual(await p, true); assert.strictEqual(renders2.n, n0, "the same list again: no second drawing");
  } finally { st2.undo(); renders2.undo(); app.set({ catalogWait: 0 }); quiet(); }
});
test("(v384) signed out while a list is still out: the read ends false and keeps no fingerprint", async () => {
  const sb = coach(), st = stallOne(sb, "ft_exercise_hidden");
  try {
    const p = fns.syncDownNow(); await until(() => maps.trainings.has("w1"));
    app.set({ signedIn: false }); st.go(); assert.strictEqual(await p, false, "the account left: the read is not this page's any more");
    st.undo(); app.set({ signedIn: true }); await settle();
    const at = sb.log.length; await fns.syncDownNow(true); await settle();
    assert.strictEqual(sb.log.slice(at).filter((l) => l.op === "select" && CATS.includes(l.table)).length, 4, "no fingerprint was kept: the next tick reads everything");
  } finally { st.undo(); app.set({ catalogWait: 0 }); quiet(); }
});
test("(v384) a client's send while her full read is out (a set, her photo) cancels that read's fingerprint: the next tick downloads, so a change the server refused is replaced by its copy (v378's rule; the read's end had put the fingerprint back)", async () => {
  const c = client(); assert.strictEqual(await fns.syncDownNow(), true); await settle();   // the launch: a read asked for by name keeps no fingerprint
  const tickRead = async (during) => {                                  // one minute's tick whose full read waits on a list, and what the tick after it downloads
    const st = stallOne(c.sb, "ft_exercise_hidden"), r0 = c.srv.read;
    try { const p = fns.syncDownNow(true); await until(() => c.srv.read > r0); if (during) during(); st.go(); assert.strictEqual(await p, true); } finally { st.undo(); }
    await settle(); const r1 = c.srv.read; await fns.syncDownNow(true); await settle(); return c.srv.read - r1;
  };
  try {
    assert.strictEqual(await tickRead(null), 0, "nothing sent meanwhile: the tick after asks the fingerprint alone");
    c.srv.stamp = "fp-2"; assert.strictEqual(await tickRead(() => forgetStamp()), 1, "something sent while the read was out: the tick after downloads everything");
  } finally { app.set({ catalogWait: 0 }); quiet(); }
});
test("(v384) a list that lands while a box on a workout's card is being typed in: the box stays, focused, with its words; the cards are built again once it is let go, the list's change shown (her app and his Coach view)", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const who of ["her", "coach"]) {
    const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "lists-typing-probe.mjs"), who], { encoding: "utf8", timeout: 150000 }).trim().split("\n").pop()), at = who + ": ";
    assert.strictEqual(r.error, undefined, at + r.error);
    assert.deepStrictEqual([r.typed, r.landed.loaded], ["95", true], at + "typed, and the subtitles list came in");
    assert.deepStrictEqual([r.landed.same, r.landed.focused, r.landed.value], [true, true, "95"], at + "the box being typed in is still the one on screen, focused (v382 built the cards again under it)");
    assert.strictEqual(r.landed.bumped, true, at + "the list's change was counted");
    assert.deepStrictEqual([r.later.rebuilt, r.later.box], [true, true], at + "let go, the cards are built again");
    if (who === "her") assert.deepStrictEqual([r.title0, r.title1], ["", "bench press"], at + "with the list's subtitle");
  }
});
