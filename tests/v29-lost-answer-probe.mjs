// Round 29 verifier (lens "saving", F4): the coach's save reaches the server and is applied, but its answer is lost (a gateway's 504 after the write,
// or the deadline passed while the server applied it). In-process, the stand-in server; made-up people. Each case prints what the server and the device hold.
// Cases (argv or all): put  - a field changed then put back during the retry's wait (504 after the write)
//                      del  - an exercise added then deleted again (504 after the write)
//                      late - the reviewer's kind: the deadline passes, the server applies it later; a put-back before the next run
//                      herset - the answer lost, then the client logs a set before the retry (the server's copy is no longer the one sent): her set must stay
//                      tpl  - a template's exercise added then deleted again (504 after the write)
//                      file - a restore's verbatim write whose answer is lost: unchanged behaviour
//                      twodev - the answer lost, then the coach's iPad changes another field: the iPad's change must stay
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const app = await load(); const { fns, maps } = app;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const coach = (sb) => { app.reset(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend, sessionEmail: "coach@test", offline: false }); };
// the server applies the next guarded update, then its answer is lost (a 504 from the gateway, not a network error: the app retries in the same run)
const lose = (sb, n = 1, op = "update") => { const from = sb.from; let left = n; sb.from = (t) => { const b = from(t), upd = b[op]; b[op] = (row) => { upd(row); const then = b.then; b.then = (res, rej) => { if (left > 0) { left--; return then((out) => ({ data: null, error: { message: "upstream request timeout", code: "" } })).then(res, rej); } return then(res, rej); }; return b; }; return b; }; };
const settle = async (ms = 2600) => { await wait(ms); quiet(); };
const want = (process.argv[2] || "put,del,late,herset,tpl,file,twodev,new").split(",");
const out = {};
if (want.includes("put")) {
  const sb = makeSupabase(); coach(sb); const rec = { id: "c1", name: "Ava Example", phone: "555-0101", email: "ava@x.com" };
  const st = sb.seed("ft_clients", "c1", rec); maps.clients.set("c1", { ...rec }); maps.seenAt.set("clients/c1", st); maps.seenDoc.set("clients/c1", JSON.stringify(rec));
  maps.clients.get("c1").phone = "555-0199"; fns.markDirty("clients", "c1"); lose(sb);
  const run = fns.flushOne("clients", "c1"); await wait(30);
  const mid = sb.tables.ft_clients.get("c1").data.phone;
  maps.clients.get("c1").phone = "555-0101"; fns.markDirty("clients", "c1");          // he puts it back while the save waits to try again
  await run; await fns.flushOne("clients", "c1"); await settle(200);
  out.put = { mid, server: sb.tables.ft_clients.get("c1").data.phone, here: maps.clients.get("c1").phone, waiting: maps.dirty.has("clients/c1") };
}
if (want.includes("del")) {
  const sb = makeSupabase(); coach(sb);
  const t = { id: "t1", clientId: "c1", title: "Legs", date: "2026-12-01", rows: [{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0 }] };
  const st = sb.seed("ft_trainings", "t1", t, { client_id: "c1" }); maps.trainings.set("t1", JSON.parse(JSON.stringify(t))); maps.seenAt.set("trainings/t1", st); maps.seenDoc.set("trainings/t1", JSON.stringify(t));
  maps.trainings.get("t1").rows.push({ id: "x", label: "2", name: "Calf raise", sets: 3, reps: "12", weights: [], repsDone: [], setsDone: 0 }); fns.markDirty("trainings", "t1"); lose(sb);
  const run = fns.flushOne("trainings", "t1"); await wait(30);
  const mid = sb.tables.ft_trainings.get("t1").data.rows.map((r) => r.name);
  maps.trainings.get("t1").rows = maps.trainings.get("t1").rows.filter((r) => r.id !== "x"); fns.markDirty("trainings", "t1");   // Delete exercise while the save waits to try again
  await run; await fns.flushOne("trainings", "t1"); await settle(200);
  out.del = { mid, server: sb.tables.ft_trainings.get("t1").data.rows.map((r) => r.name), here: maps.trainings.get("t1").rows.map((r) => r.name), waiting: maps.dirty.has("trainings/t1") };
}
if (want.includes("late")) {
  const sb = makeSupabase(); coach(sb); app.set({ saveWait: 20 }); const rec = { id: "c1", name: "Ava Example", phone: "1" };
  const st = sb.seed("ft_clients", "c1", rec); maps.clients.set("c1", { ...rec }); maps.seenAt.set("clients/c1", st); maps.seenDoc.set("clients/c1", JSON.stringify(rec));
  maps.clients.get("c1").phone = "2"; fns.markDirty("clients", "c1"); sb.delayMs = 60;
  await fns.flushOne("clients", "c1"); quiet(); await wait(90); sb.delayMs = 0;
  maps.clients.get("c1").phone = "1"; fns.markDirty("clients", "c1"); app.set({ offline: false });
  await fns.flushOne("clients", "c1"); await settle(20);
  out.late = { server: sb.tables.ft_clients.get("c1").data.phone, here: maps.clients.get("c1").phone };
}
if (want.includes("herset")) {
  const sb = makeSupabase(); coach(sb);
  const t = { id: "t1", clientId: "c1", title: "Legs", date: "2026-12-01", rows: [{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0 }] };
  const st = sb.seed("ft_trainings", "t1", t, { client_id: "c1" }); maps.trainings.set("t1", JSON.parse(JSON.stringify(t))); maps.seenAt.set("trainings/t1", st); maps.seenDoc.set("trainings/t1", JSON.stringify(t));
  maps.trainings.get("t1").title = "Legs A"; fns.markDirty("trainings", "t1"); lose(sb);
  const run = fns.flushOne("trainings", "t1"); await wait(30);
  { const r = sb.tables.ft_trainings.get("t1"); r.data.rows[0].weights = ["100"]; r.data.rows[0].repsDone = ["8"]; r.data.rows[0].setsDone = 1; r.data.rows[0].logSeq = 1; r.updated_at = "2026-10-13T00:00:59Z"; }   // her set, logged on her phone
  maps.trainings.get("t1").title = "Legs"; fns.markDirty("trainings", "t1");          // he puts the title back
  await run; await fns.flushOne("trainings", "t1"); await settle(200);
  const r = sb.tables.ft_trainings.get("t1").data;
  out.herset = { title: r.title, herWeights: r.rows[0].weights, setsDone: r.rows[0].setsDone, hereWeights: maps.trainings.get("t1").rows[0].weights };
}
if (want.includes("tpl")) {
  const sb = makeSupabase(); coach(sb);
  const t = { id: "p1", clientId: "__templates__", title: "Push day", rows: [{ id: "a", label: "1", name: "Bench press", sets: 3, reps: "8" }] };
  const st = sb.seed("ft_trainings", "p1", t, { client_id: "__templates__" }); maps.trainings.set("p1", JSON.parse(JSON.stringify(t))); maps.seenAt.set("trainings/p1", st); maps.seenDoc.set("trainings/p1", JSON.stringify(t));
  maps.trainings.get("p1").rows.push({ id: "x", label: "2", name: "Dips", sets: 3, reps: "10" }); fns.markDirty("trainings", "p1"); lose(sb);
  const run = fns.flushOne("trainings", "p1"); await wait(30);
  maps.trainings.get("p1").rows = maps.trainings.get("p1").rows.filter((r) => r.id !== "x"); fns.markDirty("trainings", "p1");
  await run; await fns.flushOne("trainings", "p1"); await settle(200);
  out.tpl = { server: sb.tables.ft_trainings.get("p1").data.rows.map((r) => r.name), here: maps.trainings.get("p1").rows.map((r) => r.name) };
}
if (want.includes("file")) {
  const sb = makeSupabase(); coach(sb); const rec = { id: "c1", name: "Ava Example", phone: "1" };
  const st = sb.seed("ft_clients", "c1", { ...rec, phone: "9" }); maps.clients.set("c1", { ...rec }); maps.seenAt.set("clients/c1", st); maps.seenDoc.set("clients/c1", JSON.stringify({ ...rec, phone: "9" }));
  fns.markDirty("clients", "c1"); maps.fromFile.set("clients/c1", 1); lose(sb);
  await fns.flushOne("clients", "c1"); await settle(200);
  out.file = { server: sb.tables.ft_clients.get("c1").data.phone, here: maps.clients.get("c1").phone, waiting: maps.dirty.has("clients/c1"), fromFile: maps.fromFile.has("clients/c1") };
}
if (want.includes("twodev")) {
  const sb = makeSupabase(); coach(sb); const rec = { id: "c1", name: "Ava Example", phone: "1", email: "ava@x.com" };
  const st = sb.seed("ft_clients", "c1", rec); maps.clients.set("c1", { ...rec }); maps.seenAt.set("clients/c1", st); maps.seenDoc.set("clients/c1", JSON.stringify(rec));
  maps.clients.get("c1").phone = "2"; fns.markDirty("clients", "c1"); lose(sb);
  const run = fns.flushOne("clients", "c1"); await wait(30);
  { const r = sb.tables.ft_clients.get("c1"); r.data = { ...r.data, email: "ava.new@x.com" }; r.updated_at = "2026-10-13T00:00:58Z"; }   // the iPad changes her email
  maps.clients.get("c1").phone = "1"; fns.markDirty("clients", "c1");
  await run; await fns.flushOne("clients", "c1"); await settle(200);
  const r = sb.tables.ft_clients.get("c1").data;
  out.twodev = { phone: r.phone, email: r.email, herePhone: maps.clients.get("c1").phone, hereEmail: maps.clients.get("c1").email };
}
if (want.includes("new")) {   // a workout made here (its first write: read first, none there, then the whole record), that write's answer lost, then an exercise deleted
  const sb = makeSupabase(); coach(sb);
  const t = { id: "t9", clientId: "c1", title: "New", date: "2026-12-02", rows: [{ id: "a", label: "1", name: "Back squat", sets: 3, reps: "8", weights: [], repsDone: [], setsDone: 0 }, { id: "x", label: "2", name: "Calf raise", sets: 3, reps: "12", weights: [], repsDone: [], setsDone: 0 }] };
  maps.trainings.set("t9", JSON.parse(JSON.stringify(t))); fns.markDirty("trainings", "t9"); lose(sb, 1, "upsert");
  const run = fns.flushOne("trainings", "t9"); await wait(30);
  const mid = (sb.tables.ft_trainings.get("t9") || { data: { rows: [] } }).data.rows.map((r) => r.name);
  maps.trainings.get("t9").rows = maps.trainings.get("t9").rows.filter((r) => r.id !== "x"); fns.markDirty("trainings", "t9");
  await run; await fns.flushOne("trainings", "t9"); await settle(200);
  out.new = { mid, server: sb.tables.ft_trainings.get("t9").data.rows.map((r) => r.name), here: maps.trainings.get("t9").rows.map((r) => r.name) };
}
console.log(JSON.stringify(out));
process.exit(0);
