// Check round 2 on v337 (lens r2data): round 1's kept-notes fixes (CD-2: at his tap a workout's kept notes become exactly those on its cards)
// where they meet Restore. Made-up people only (Ava Example, the coach).
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { keptOf, noteEntries } from "../app/notes.js";
const noteText = (n) => noteEntries({ notes: n }).map((x) => x.text);
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const C = "7b2e4d6f-5555-4a3c-9e5b-2d4f6a8c0e1b", W = "7b2e4d6f-6666-4a3c-9e5b-2d4f6a8c0e1b";
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
let n = 0; const bump = (s) => { s.updated_at = "2026-12-03T21:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const server = () => {
  const sb = makeSupabase();
  sb.seed("ft_clients", C, { id: C, name: "Ava Example", unit: "lb", email: "ava@x.com" });
  sb.seed("ft_trainings", W, { id: W, clientId: C, title: "Legs", date: day(-3), createdAt: "2026-12-01T16:00:00.000Z", completedAt: "2026-12-01T18:00:00.000Z", completedBy: "client", skippedAt: null, rows: [ex("sq", "1", "Back squat", { setsDone: 3, done: true, weights: ["100", "100", "100"], repsDone: ["8", "8", "8"], posts: [{ id: "avpost00001", at: "2026-12-02T17:40:00.000Z", by: "client", text: "Old one" }] })] });
  return sb;
};
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const asCoach = async (sb) => { quiet(); app.reset(); fns.leaveSettings(); localStorage.clear(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, tab: "workouts", offline: false, templateDraft: null }); await fns.syncDownNow(); await settle(); };
const keptSrv = (sb) => keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text);
const shown = () => { const c = maps.clients.get(C), t = maps.trainings.get(W); const onCards = t ? t.rows.flatMap((r) => [...(r.posts || []).map((p) => p.text), ...(r.clientNote ? [r.clientNote] : [])]) : []; return [...onCards, ...(fns.keptShownOf ? fns.keptShownOf(C) : keptOf(c && c.notes).filter((k) => !maps.trainings.has(k.workout.id)).map((k) => k.text))]; };   // what his Notes page shows (keptShown), beside the cards

test("K1 a backup from before her new post; he deletes the workout (her words kept), restores the backup (the workout comes back older), deletes it again: her words stay kept", async () => {
  const sb = server(); await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData()));                       // his backup: the workout with her first post only
  const s = sb.tables.ft_trainings.get(W); s.data.rows[0].posts.push({ id: "avpost00002", at: "2026-12-03T18:00:00.000Z", by: "client", text: "Is my knee caving in here?" }); bump(s);
  await fns.syncDownNow(); await settle();
  fns.deleteRec("trainings", W, "asked"); await settle();
  console.log("    after his Delete: kept on server:", JSON.stringify(keptSrv(sb)), "| shown to him:", JSON.stringify(shown()));
  const plan = fns.planRestore(file); fns.applyRestore(plan); await settle(); await fns.syncDownNow(); await settle();
  console.log("    after Restore: workout back:", maps.trainings.has(W), "| on its card:", JSON.stringify(maps.trainings.get(W) && maps.trainings.get(W).rows[0].posts.map((p) => p.text)), "| kept on server:", JSON.stringify(keptSrv(sb)), "| shown to him anywhere:", JSON.stringify(shown()));
  fns.deleteRec("trainings", W, "asked"); await settle();
  console.log("    after his second Delete: kept on server:", JSON.stringify(keptSrv(sb)), "| shown to him:", JSON.stringify(shown()));
  assert.ok(keptSrv(sb).includes("Is my knee caving in here?"), "her words sent after the backup are still kept");
  quiet(); app.reset(); localStorage.clear();
});

test("K1b (R2D-5) after that Restore, before any second Delete: her words the backup lacks are shown to him (Notes page), never hidden everywhere", async () => {
  const sb = server(); await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData()));
  const s = sb.tables.ft_trainings.get(W); s.data.rows[0].posts.push({ id: "avpost00002", at: "2026-12-03T18:00:00.000Z", by: "client", text: "Is my knee caving in here?" }); bump(s);
  await fns.syncDownNow(); await settle();
  fns.deleteRec("trainings", W, "asked"); await settle();
  fns.applyRestore(fns.planRestore(file)); await settle(); await fns.syncDownNow(); await settle();
  console.log("    after Restore: shown to him:", JSON.stringify(shown()), "| on the Notes page as kept:", JSON.stringify(fns.keptShownOf ? fns.keptShownOf(C) : null), "| kept on server:", JSON.stringify(keptSrv(sb)));
  assert.deepStrictEqual(shown().sort(), ["Is my knee caving in here?", "Old one"], "both her notes are in front of him: one on the card, one kept");
  assert.deepStrictEqual(keptSrv(sb), ["Is my knee caving in here?"], "the kept copy the restored card holds (same words) goes; the one it lacks stays");
  quiet(); app.reset(); localStorage.clear();
});

test("K2 after that Restore, she deletes her old post on the restored workout (deleted for both), he deletes it again: not kept", async () => {
  const sb = server(); await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData()));
  fns.deleteRec("trainings", W, "asked"); await settle();
  fns.applyRestore(fns.planRestore(file)); await settle(); await fns.syncDownNow(); await settle();
  const s = sb.tables.ft_trainings.get(W); s.data.rows[0].posts = []; s.data.rows[0].postsGone = ["avpost00001"]; bump(s);   // client_row_post_del
  await fns.syncDownNow(); await settle();
  fns.deleteRec("trainings", W, "asked"); await settle();
  console.log("    after his second Delete: kept on server:", JSON.stringify(keptSrv(sb)));
  assert.ok(!keptSrv(sb).includes("Old one"), "the post she deleted is not kept");
  quiet(); app.reset(); localStorage.clear();
});

test("K3 her card note on the restored workout, she clears it ('deleted for you and your coach'), he deletes the workout again: not kept", async () => {
  const sb = server(); const s0 = sb.tables.ft_trainings.get(W); s0.data.rows[0].clientNote = "Knees hurt on the way down."; s0.data.rows[0].clientNoteBy = "client"; s0.data.rows[0].clientNoteAt = "2026-12-02T17:00:00.000Z"; await asCoach(sb);
  const file = JSON.parse(JSON.stringify(fns.backupData()));
  fns.deleteRec("trainings", W, "asked"); await settle();
  fns.applyRestore(fns.planRestore(file)); await settle(); await fns.syncDownNow(); await settle();
  const s = sb.tables.ft_trainings.get(W); delete s.data.rows[0].clientNote; delete s.data.rows[0].clientNoteBy; delete s.data.rows[0].clientNoteAt; bump(s);
  await fns.syncDownNow(); await settle();
  console.log("    restored, she cleared her note: shown to him:", JSON.stringify(shown()));
  fns.deleteRec("trainings", W, "asked"); await settle();
  console.log("    after his second Delete: kept on server:", JSON.stringify(keptSrv(sb)));
  assert.ok(!shown().includes("Knees hurt on the way down.") && !keptSrv(sb).includes("Knees hurt on the way down."), "the card note she cleared is not kept");
  quiet(); app.reset(); localStorage.clear();
});

test("K4 his Delete refused (her sets since): the workout is back and its kept copies go at once, on the server too", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  sb.setFail({ table: "ft_trainings", times: 1000, message: "Failed to fetch" });
  fns.deleteRec("trainings", W, "asked"); await settle(); await tick(50);
  s.data.rows.push(ex("lp", "2", "Leg press", { setsDone: 1, weights: ["200"], repsDone: ["10"] })); bump(s);
  sb.setFail(null); quiet(); await fns.flushOne("trainings", W); await settle();
  console.log("    refused: workout back:", maps.trainings.has(W), "| kept on server:", JSON.stringify(keptSrv(sb)), "| shown:", JSON.stringify(shown()));
  assert.deepStrictEqual([maps.trainings.has(W), keptSrv(sb), shown()], [true, [], ["Old one"]]);
  quiet(); app.reset(); localStorage.clear();
});

test("K5 her post lands after his last read, and she deletes it while his guarded delete retries (the server changed between its read and its delete): not kept", async () => {
  const sb = server(); await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  s.data.rows[0].posts.push({ id: "avpost00009", at: "2026-12-03T18:00:00.000Z", by: "client", text: "Ignore this" }); bump(s);   // after his last read
  let dels = 0; const from0 = sb.from; sb.from = (table) => { const b = from0(table), d0 = b.delete; b.delete = () => { if (table === "ft_trainings" && ++dels === 2) { s.data.rows[0].posts = s.data.rows[0].posts.filter((p) => p.id !== "avpost00009"); s.data.rows[0].postsGone = ["avpost00009"]; bump(s); } return d0(); }; return b; };   // her Delete (client_row_post_del) lands between his read and his second delete
  fns.deleteRec("trainings", W, "asked"); await settle();
  sb.from = from0;
  console.log("    guarded deletes sent:", dels, "| workout on server:", sb.tables.ft_trainings.has(W), "| kept on server:", JSON.stringify(keptSrv(sb)));
  assert.ok(!keptSrv(sb).includes("Ignore this"), "the post she deleted is not kept");
  quiet(); app.reset(); localStorage.clear();
});

const relaunch = async (sb) => {   // as relaunch-merge.test.js: only what the device keeps is left, main.js's own boot takes it back; signed in, no sync yet
  const keep = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)]);
  quiet(); app.reset(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v);
  localStorage.setItem("fiala.trainings.role", JSON.stringify({ email: "coach@x.com", role: "trainer" }));
  const lib = globalThis.supabase; delete globalThis.supabase;
  try { await fns.boot(); } finally { if (lib !== undefined) globalThis.supabase = lib; }
  app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@x.com", view: { name: "clients" }, offline: false, offlineEntry: null });
};
test("K6 his Delete waits offline across a relaunch; meanwhile she clears her card note and sends a new post: her cleared note is not kept, her new post is", async () => {
  const sb = server(); const s0 = sb.tables.ft_trainings.get(W); s0.data.rows[0].clientNote = "Sharp pain left knee."; s0.data.rows[0].clientNoteBy = "client"; await asCoach(sb); const s = sb.tables.ft_trainings.get(W);
  sb.setFail({ times: 100000, message: "Failed to fetch" });
  fns.deleteRec("trainings", W, "asked"); await settle(); await tick(50);
  await relaunch(sb);
  console.log("    relaunched: Delete still waiting:", maps.deleting.has("trainings/" + W), "| the copy last read kept:", maps.seenDoc && maps.seenDoc.has ? maps.seenDoc.has("trainings/" + W) : "?");
  delete s.data.rows[0].clientNote; delete s.data.rows[0].clientNoteBy; s.data.rows[0].posts.push({ id: "avpost00010", at: "2026-12-03T18:30:00.000Z", by: "client", text: "Heels lifting?" }); bump(s);
  sb.setFail(null); for (const k of [...maps.dirty.keys()]) { const [kind, id] = k.split("/"); fns.flushOne(kind, id); } await settle(); await settle();
  console.log("    workout on server:", sb.tables.ft_trainings.has(W), "| kept on server:", JSON.stringify(keptSrv(sb)));
  assert.deepStrictEqual([sb.tables.ft_trainings.has(W), keptSrv(sb).includes("Sharp pain left knee."), keptSrv(sb).includes("Heels lifting?")], [false, false, true]);
  quiet(); app.reset(); localStorage.clear();
});

test("K7 Restore and kept notes: a file from before v337 (no kept; and one whose notes are the old single text) keeps the app's kept notes; a client not in the app comes with the file's", async () => {
  const KN = (id, text) => ({ id, at: "2026-11-09T17:05:00.000Z", text, by: "client", exercise: "Back squat", workout: { id: "w9", title: "Lower body", date: "2026-11-09" } });
  const sb = server(); sb.tables.ft_clients.get(C).data.notes = { log: [{ id: "n1", at: "2026-11-01T10:00:00.000Z", text: "Coach note" }], kept: [KN("post/w9/sq/avpost00011", "Her kept words")] };
  await asCoach(sb);
  const base = JSON.parse(JSON.stringify(fns.backupData()));
  const old1 = JSON.parse(JSON.stringify(base)); old1.clients[C].notes = { log: [{ id: "n1", at: "2026-11-01T10:00:00.000Z", text: "Coach note (older)" }] };
  fns.applyRestore(fns.planRestore(old1)); await settle();
  const a = sb.tables.ft_clients.get(C).data.notes;
  const old2 = JSON.parse(JSON.stringify(base)); old2.clients[C].notes = "Old single note";
  fns.applyRestore(fns.planRestore(old2)); await settle();
  const b = sb.tables.ft_clients.get(C).data.notes;
  const N = "7b2e4d6f-7777-4a3c-9e5b-2d4f6a8c0e1b", other = JSON.parse(JSON.stringify(base)); other.clients = { [N]: { id: N, name: "Mia Sample", unit: "lb", notes: { log: [], kept: [KN("post/w8/sq/avpost00012", "Mia's kept words")] } } }; other.trainings = {};
  fns.applyRestore(fns.planRestore(other)); await settle();
  const m = sb.tables.ft_clients.get(N) && sb.tables.ft_clients.get(N).data.notes;
  console.log("    no kept in the file:", JSON.stringify([noteText(a), keptOf(a).map((k) => k.text)]), "| old single text:", JSON.stringify([noteText(b), keptOf(b).map((k) => k.text)]), "| client not here:", JSON.stringify(m && keptOf(m).map((k) => k.text)));
  assert.deepStrictEqual([keptOf(a).map((k) => k.text), keptOf(b).map((k) => k.text), m && keptOf(m).map((k) => k.text)], [["Her kept words"], ["Her kept words"], ["Mia's kept words"]]);
  assert.deepStrictEqual([noteText(a), noteText(b)], [["Coach note (older)"], ["Old single note"]], "the file's own notes go in, as the sheet says");
  quiet(); app.reset(); localStorage.clear();
});
