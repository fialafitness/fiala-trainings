// Run by workout-time-v390.test.js in its own process (v390, check round 1, A-1): a client's time waiting on a shared iPad, her session ends
// elsewhere and the coach signs in there; his iPad must take the server's copies of her workout as any other (the waiting time went with her
// other queues only after the fix). Made-up people. Prints one JSON line.
const W = "./";
const { test, runAll, assert, tick } = await import(W + "assert.js");
const { makeSupabase } = await import(W + "fake-supabase.js");
const { load } = await import(W + "load.js");
const { cmpLabel } = await import("../app/model.js");
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const JC = "5e7a9c1b-1111-4d3f-8a5b-7c9e1a3b5d7f", JW = "5e7a9c1b-3333-4d3f-8a5b-7c9e1a3b5d7f";
const AT = "2026-11-10T16:00:00.000Z", QUEUE = "fiala.pending.v1";
const COACH = "coach@x.com", JANE = "jane@x.com";
let n = 0; const bump = (s) => { s.updated_at = "2026-11-24T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const legsOf = (id, clientId, title) => ({ id, clientId, title, date: day(1), createdAt: AT, completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("lp", "2", "Leg press")] });
const said = (t) => (t ? [t.title, t.time || "no time", ...[...(t.rows || [])].sort((a, b) => cmpLabel(a.label, b.label)).map((r) => r.label + " " + r.name)] : null);
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" } }); app.reset(); fns.leaveSettings(); localStorage.clear(); };
const server = () => {
  const sb = makeSupabase(); sb.tables.trainers = new Map(); let told = null;
  sb.as = (email) => { sb.auth.getSession = async () => ({ data: { session: email ? { user: { email } } : null }, error: null }); sb.tables.trainers.clear(); if (email === COACH) sb.tables.trainers.set("t1", { id: "t1", email }); };
  sb.auth.onAuthStateChange = (cb) => { told = cb; return { data: { subscription: { unsubscribe() {} } } }; };
  sb.tell = (event) => { if (told) told(event, null); };
  sb.auth.signOut = async () => { sb.as(null); sb.tell("SIGNED_OUT"); return { error: null }; };
  sb.myData = async () => ({ clients: [{ id: JC, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(JC).data))) }], trainings: [...sb.tables.ft_trainings.values()].filter((t) => t.client_id === JC).map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_my_data = () => sb.myData();
  sb.rpcs.client_set_time = async ({ p_training, p_time }) => { const s = sb.tables.ft_trainings.get(p_training); if (!s) throw Object.assign(new Error("not allowed"), { code: "P0001" }); if (p_time) s.data.time = p_time; else delete s.data.time; bump(s); return null; };
  sb.seed("ft_clients", JC, { id: JC, name: "Jane Example", unit: "lb", email: JANE, phone: "3105550100", choices: { zone: { state: "deny", at: AT } } });
  sb.seed("ft_trainings", JW, legsOf(JW, JC, "Jane Legs"), { client_id: JC });
  return sb;
};
const openApp = async (sb, email, { session } = {}) => { if (session) sb.auth.getSession = session; else sb.as(email); globalThis.supabase = { createClient: () => sb }; try { await fns.boot(); await settle(); } finally { delete globalThis.supabase; } };
const closeApp = () => { const keep = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)]); quiet(); app.reset(); fns.leaveSettings(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v); app.set({ sb: null, signedIn: false, clientMode: false, myClientId: null, backend: null, offline: false, offlineEntry: null, sessionEmail: "" }); };
const noSignalAtAll = (sb) => { const real = sb.rpc; sb.rpc = async (rpc, args) => { sb.log.push({ rpc, args, offline: true }); return { data: null, error: { message: "Failed to fetch", code: "" } }; }; sb.setFail({ times: 1e6, message: "Failed to fetch" }); return () => { sb.rpc = real; sb.setFail(null); app.set({ offline: false }); }; };
const queued = () => { const q = JSON.parse(localStorage.getItem(QUEUE) || "{}"); return { owner: q.owner || null, waiting: q.dirty || [], time: q.time || [] }; };

const logs = [];
for (const how of ["on that page", "after the app was closed and opened again"]) test("Jane's time waits on the shared iPad, her session ends elsewhere, the coach signs in " + how, async () => {
  const sb = server(), log = {};
  try {
    await openApp(sb, JANE);
    const back = noSignalAtAll(sb);
    log.set = fns.setTime(JW, "18:00"); await settle();                 // Jane's Add Time / wheel, no signal
    log.waits = { client: app.get().clientMode, time: [...maps.pendingTime], queue: queued() };
    sb.as(null); sb.tell("SIGNED_OUT"); await settle(); back();
    if (how.startsWith("after")) closeApp();
    await openApp(sb, COACH);
    log.coachIn = { client: app.get().clientMode, pendingTime: [...maps.pendingTime], queue: queued(), here: said(maps.trainings.get(JW)) };
    { const s = sb.tables.ft_trainings.get(JW); s.data.title = "Legs (from the Mac)"; s.data.rows.push(ex("le", "3", "Leg extension")); s.data.rows[0].weights = ["135"]; s.data.rows[0].repsDone = ["8"]; s.data.rows[0].setsDone = 1; bump(s); }   // his Mac renames it; another client set logged (made-up)
    await fns.syncDownNow(); await settle();
    log.synced = { here: said(maps.trainings.get(JW)), server: said(sb.tables.ft_trainings.get(JW).data) };
    closeApp(); await openApp(sb, COACH);
    log.relaunched = { here: said(maps.trainings.get(JW)), server: said(sb.tables.ft_trainings.get(JW).data), pendingTime: [...maps.pendingTime], queue: queued() };
    { const s = sb.tables.ft_trainings.get(JW); s.data.title = "Legs v2 (from the Mac)"; s.data.rows.push(ex("ca", "4", "Calf raise")); bump(s); }   // his Mac edits it again
    closeApp(); await openApp(sb, COACH);
    log.again = { here: said(maps.trainings.get(JW)), server: said(sb.tables.ft_trainings.get(JW).data) };
  } finally { done(); }
  logs.push(log);
  assert.deepStrictEqual(log.synced.here, log.synced.server, "the coach's iPad never takes the server's copy of Jane's Legs");
  assert.deepStrictEqual(log.relaunched.here, log.relaunched.server, "after a relaunch either");
});
const { pass, fail } = await runAll(); console.log(JSON.stringify({ pass, fail, logs })); process.exit(0);
