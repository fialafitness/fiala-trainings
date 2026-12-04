// Check round 4 on v337 (lens r4): R3-2 (her deletion takes her words out of what the coach kept) meets round 29's lost answer.
// The coach deletes her workout (his app keeps her note in her record, notes.kept); his save of her record reaches the server but its answer is
// lost (a 504 after the write, as v29-lost-answer-probe.mjs); before his app tries again, her deletion lands (client_row_post_del on the
// workout he deleted: the server takes "post/<workout>/<exercise>/<post>" out of notes.kept, as client-videos.sql does: SP/rev/r4/pg/r4-sql.out).
// Does his retry put her words back? In-process, the stand-in server; made-up people (Ava Example, the coach).
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { keptOf } from "../app/notes.js";
const app = await load(); const { fns, maps } = app;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const lose = (sb, table, n = 1) => { const from = sb.from; let left = n; sb.from = (t) => { const b = from(t); if (t !== table) return b; const upd = b.update; b.update = (row) => { upd(row); const then = b.then; b.then = (res, rej) => { if (left > 0) { left--; return then(() => ({ data: null, error: { message: "upstream request timeout", code: "" } })).then(res, rej); } return then(res, rej); }; return b; }; return b; }; };
const C = "c1", W = "t1", PID = "avpost000k1", KID = "post/" + W + "/lp/" + PID;
const TOMB = process.env.R4_TOMB === "1";                                       // the stand-in follows my fixed client-videos.sql: her deletion on a workout gone also notes the id in notes.keptGone (her record's notes an object, or none)
const herDeletion = (sb) => { const s = sb.tables.ft_clients.get(C), n = s.data.notes; const had = n && typeof n === "object" && !Array.isArray(n) && Array.isArray(n.kept) && n.kept.some((k) => k.id === KID); if (!had && !TOMB) return false; if (n != null && (typeof n !== "object" || Array.isArray(n))) return false; const o = n ? { ...n } : {}; if (Array.isArray(o.kept)) o.kept = o.kept.filter((k) => k.id !== KID); if (TOMB) o.keptGone = [...(Array.isArray(o.keptGone) ? o.keptGone.filter((x) => x !== KID) : []), KID].slice(-100); s.data.notes = o; s.updated_at = "2026-10-13T00:00:9" + (++bumps) + "Z"; return true; };
let bumps = 0;
const out = {};
for (const her of [false, true, "window"]) {
  const sb = makeSupabase(); app.reset(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@test", offline: false, view: { name: "clients" }, tab: "workouts", templateDraft: null });
  const rec = { id: C, name: "Ava Example", email: "ava@x.com", notes: { log: [{ id: "n1", at: "2026-12-01T10:00:00.000Z", text: "Knee history" }] } };
  const t = { id: W, clientId: C, title: "Legs", date: "2026-12-02", rows: [{ id: "lp", label: "1", name: "Leg press", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0, posts: [{ id: PID, at: "2026-12-02T18:00:00.000Z", by: "client", text: "Ignore my last message, personal stuff" }] }] };
  const sc = sb.seed("ft_clients", C, rec), stt = sb.seed("ft_trainings", W, t, { client_id: C });
  maps.clients.set(C, JSON.parse(JSON.stringify(rec))); maps.seenAt.set("clients/" + C, sc); maps.seenDoc.set("clients/" + C, JSON.stringify(rec));
  maps.trainings.set(W, JSON.parse(JSON.stringify(t))); maps.seenAt.set("trainings/" + W, stt); maps.seenDoc.set("trainings/" + W, JSON.stringify(t));
  fns.deleteRec("trainings", W, "asked"); quiet();                                // his Delete workout (asked): her note kept in her record
  await fns.flushOne("trainings", W); quiet();                                     // the workout's deletion lands
  let mid = null, wrote = null;
  if (her === "window") { wrote = herDeletion(sb); await fns.flushOne("clients", C); quiet(); }   // CLAUDE.md's known limit: her deletion lands between his workout's deletion and his save of her record
  else {
    lose(sb, "ft_clients");                                                        // his save of her record lands, its answer is lost
    const run = fns.flushOne("clients", C); await wait(30);
    mid = keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text);
    if (her) wrote = herDeletion(sb);                                              // her deletion lands (client_row_post_del, the workout gone): her words out of what he kept, the stamp moved
    await run; quiet();
  }
  if (maps.dirty.has("clients/" + C)) { await fns.flushOne("clients", C); quiet(); }
  out[her === "window" ? "window" : her ? "herDeletionBetween" : "control"] = { herWrite: wrote, keptAfterHisWrite: mid, onServer: keptOf(sb.tables.ft_clients.get(C).data.notes).map((k) => k.text), here: keptOf(maps.clients.get(C).notes).map((k) => k.text), waiting: maps.dirty.has("clients/" + C), log: noteLog(sb) };
}
function noteLog(sb) { return (sb.tables.ft_clients.get(C).data.notes.log || []).map((x) => x.text); }
console.log(JSON.stringify(out));
