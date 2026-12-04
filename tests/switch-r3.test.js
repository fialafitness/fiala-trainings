// Check round 3 on v337 (lens r3): R2D-2's waiting post (paused, outside the save queue) when her session ends elsewhere; built on account-switch.test.js's
// stand-in server and main.js's own boot. Made-up people only (Jane Example, the coach).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { TEMPLATES_ID, cmpLabel } from "../app/model.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const until = async (ok, what) => { for (let i = 0; i < 4000 && !ok(); i++) await tick(2); assert.ok(ok(), "(the setup) this never happened: " + what); };   // waits for a step of the app, never for a fixed time
const JC = "5e7a9c1b-1111-4d3f-8a5b-7c9e1a3b5d7f", JW = "5e7a9c1b-3333-4d3f-8a5b-7c9e1a3b5d7f";   // Jane Example and her Legs
const OC = "5e7a9c1b-2222-4d3f-8a5b-7c9e1a3b5d7f", OW = "5e7a9c1b-4444-4d3f-8a5b-7c9e1a3b5d7f";   // Omar Sample and his Legs
const TP = "5e7a9c1b-5555-4d3f-8a5b-7c9e1a3b5d7f";                                                // the coach's template Upper A
const AT = "2026-11-10T16:00:00.000Z", COPY = "fiala.trainings.v1", QUEUE = "fiala.pending.v1", DRAFT = "fiala.trainings.draft";
const COACH = "coach@x.com", JANE = "jane@x.com";
const HIS_NOTE = "Private: going through a divorce, go easy";                   // the coach's own note on Jane's record (the server never sends it to her)
const OMAR_HEALTH = "Atrial fibrillation", OMAR_NOTE = "Tight chest walking up stairs";   // Omar's health details, and his own note on his Back squat
const TYPED = "Upper A, his new 6-week block";                                  // the coach's unsaved typing in his template's name
let n = 0; const bump = (s) => { s.updated_at = "2026-11-24T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };   // another device's write
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };   // the app's local day (never UTC)
const ex = (id, label, name) => ({ id, label, name, sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "" });
const legsOf = (id, clientId, title) => ({ id, clientId, title, date: day(1), createdAt: AT, completedAt: null, skippedAt: null, rows: [ex("sq", "1", "Back squat"), ex("lp", "2", "Leg press")] });
const said = (t) => (t ? [t.title, ...[...(t.rows || [])].sort((a, b) => cmpLabel(a.label, b.label)).map((r) => r.label + " " + r.name)] : null);
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" } }); app.reset(); fns.leaveSettings(); localStorage.clear(); };
const server = ({ template = false } = {}) => {                           // the server behind one shared gym iPad
  const sb = makeSupabase(); sb.tables.trainers = new Map(); let told = null;   // trainers: the coach's row is all row-level security shows him; a client sees none
  sb.as = (email) => { sb.auth.getSession = async () => ({ data: { session: email ? { user: { email } } : null }, error: null }); sb.tables.trainers.clear(); if (email === COACH) sb.tables.trainers.set("t1", { id: "t1", email }); };   // whose session the library holds
  sb.auth.onAuthStateChange = (cb) => { told = cb; return { data: { subscription: { unsubscribe() {} } } }; };
  sb.tell = (event) => { if (told) told(event, null); };              // the library to the page: SIGNED_OUT (a session ended elsewhere)
  sb.auth.signOut = async () => { sb.as(null); sb.tell("SIGNED_OUT"); return { error: null }; };   // as supabase-js does: the session gone, then SIGNED_OUT
  sb.myData = async () => ({ clients: [{ id: JC, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(JC).data))) }], trainings: [...sb.tables.ft_trainings.values()].filter((t) => t.client_id === JC).map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });   // client_my_data: her record without his notes, and her workouts
  sb.rpcs.client_my_data = () => sb.myData();
  sb.rpcs.client_row_note = async ({ p_training, p_row, p_note }) => { const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw Object.assign(new Error("no such exercise"), { code: "P0001" }); if (p_note) Object.assign(r, { clientNote: p_note, clientNoteBy: "client" }); else { delete r.clientNote; delete r.clientNoteBy; } bump(s); return null; };
  sb.seed("ft_clients", JC, { id: JC, name: "Jane Example", unit: "lb", email: JANE, phone: "3105550100", notes: { log: [{ id: "n1", at: AT, text: HIS_NOTE }] }, choices: { zone: { state: "deny", at: AT } } });   // (her time-zone question answered: none comes up over her page)
  sb.seed("ft_clients", OC, { id: OC, name: "Omar Sample", unit: "lb", email: "omar@x.com", phone: "3105550101", notes: { log: [{ id: "n9", at: AT, text: "Cardiologist letter on file" }] }, health: { conditions: OMAR_HEALTH } });
  sb.seed("ft_trainings", JW, legsOf(JW, JC, "Jane Legs"), { client_id: JC });
  const om = legsOf(OW, OC, "Omar Legs"); Object.assign(om.rows[0], { clientNote: OMAR_NOTE, clientNoteBy: "client", weights: ["135", "135"], repsDone: ["8", "6"], setsDone: 2 });
  sb.seed("ft_trainings", OW, om, { client_id: OC });
  if (template) {
    sb.seed("ft_clients", TEMPLATES_ID, { id: TEMPLATES_ID, name: "Templates", kind: "templates", templatesVersion: 3, builtinsAdopted: 1, folders: [{ id: "f1", name: "Strength", parent: null, kind: "folder", at: AT }] });
    sb.seed("ft_trainings", TP, { id: TP, clientId: TEMPLATES_ID, title: "Upper A", date: "2026-01-01", createdAt: AT, completedAt: null, skippedAt: null, template: { program: "My templates", phase: 0, stage: 0, n: 1, folder: "f1" }, rows: [ex("t1", "1", "Bench press")] });
  }
  return sb;
};
const openApp = async (sb, email, { session } = {}) => { if (session) sb.auth.getSession = session; else sb.as(email); globalThis.supabase = { createClient: () => sb }; try { await fns.boot(); await settle(); } finally { delete globalThis.supabase; } };   // main.js's own boot, the library holding this session: a sign-in on that page, or as the app opens
const closeApp = () => { const keep = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).map((k) => [k, localStorage.getItem(k)]); quiet(); app.reset(); fns.leaveSettings(); for (const [k, v] of keep) if (v != null) localStorage.setItem(k, v); app.set({ sb: null, signedIn: false, clientMode: false, myClientId: null, backend: null, offline: false, offlineEntry: null, sessionEmail: "", pendingOwner: "", view: { name: "clients" }, templateDraft: null }); };   // closed: only what the device keeps is left
const noSignal = async () => ({ data: { session: null }, error: { message: "Failed to fetch" } });   // the library cannot reach the server for the session
const slowRead = (sb) => { let open = null; sb.rpcs.client_my_data = () => new Promise((r) => { open = () => r(sb.myData()); }); return { asked: () => !!open, open: () => { sb.rpcs.client_my_data = () => sb.myData(); if (open) open(); } }; };   // her first read on its way until opened (it lands then)
const boot = (sb, email) => { sb.as(email); globalThis.supabase = { createClient: () => sb }; return fns.boot(); };   // a sign-in whose end the test waits for itself
const goTo = (view) => { app.set({ view }); localStorage.setItem("fiala.trainings.view", JSON.stringify(view)); };   // a page opened, as go() sets and stores it (Node's stand-ins cannot draw a workout's page)
const hisChangeWaits = async (sb) => { sb.setFail({ times: 1e6, message: "Failed to fetch" }); maps.trainings.get(JW).title = "Jane Legs B"; fns.scheduleSave("trainings", JW); await settle(); sb.setFail(null); app.set({ offline: false }); };   // his rename of Jane's Legs, waiting for the signal
const queued = () => { const q = JSON.parse(localStorage.getItem(QUEUE) || "{}"); return { owner: q.owner || null, waiting: q.dirty || [], notes: (q.rownotes || []).map((e) => e[0]) }; };

const name = (id) => ({ [JC]: "Jane", [JW]: "Jane's Legs", [OW]: "Omar's Legs" }[id] || id);
const P0001 = (m) => Object.assign(new Error(m), { code: "P0001" }), NET = () => Object.assign(new Error("Failed to fetch"), { code: "NET" });
const withPosts = (sb) => {
  const paused = () => !!sb.tables.ft_clients.get(JC).data.paused;
  sb.myData = async () => { const me = (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(JC).data))); return { clients: [{ id: JC, data: me }], trainings: me.paused ? [] : [...sb.tables.ft_trainings.values()].filter((t) => t.client_id === JC).map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) }; };
  sb.rpcs.client_my_data = () => sb.myData();
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => {   // as client-videos.sql (base337r3): not allowed, row, already here, paused (new only), postsGone, store
    if (sb.noSignal) throw NET();
    const s = sb.tables.ft_trainings.get(p_training); if (!s || s.client_id !== JC) throw P0001("not allowed");
    const r = s.data.rows.find((x) => x.id === p_row); if (!r) throw P0001("row not found");
    r.posts = r.posts || []; const had = r.posts.find((p) => p.id === p_post.id); if (had) return had;
    if (paused()) throw P0001("paused");
    const p = { id: p_post.id, at: new Date().toISOString(), by: "client", text: String(p_post.text || "").trim() }; r.posts.push(p); bump(s); return p;
  };
  return sb;
};
test("R3-6 paused, her note waiting (outside the save queue), her session ends elsewhere (her password changed on her laptop): is her note still there when she signs in again and her access is back?", async () => {
  const sb = withPosts(server()), log = {};
  const { addPost } = await import("../app/videos.js");
  try {
    await openApp(sb, JANE);
    log.opened = { trainings: [...maps.trainings.keys()].map(name), client: app.get().clientMode, me: app.get().myClientId === JC };
    sb.noSignal = true; const pid = addPost(JW, "sq", { text: "Lower back tight on the last set" }); log.sync0 = { posts: (((maps.trainings.get(JW) || { rows: [] }).rows.find((r) => r.id === "sq")) || {}).posts || null, dirty: maps.dirty.size, sameObj: true };
    await settle();
    log.rpcs = sb.log.filter((x) => x.rpc).map((x) => x.rpc + (x.rpc === "client_row_post" ? ":" + JSON.stringify(x.args.p_post) : ""));
    log.added = { pid: !!pid, posts: ((maps.trainings.get(JW) || { rows: [] }).rows.find((r) => r.id === "sq") || {}).posts || null, dirty: [...maps.dirty.keys()].map((k) => name(k.split("/")[1])) };
    sb.tables.ft_clients.get(JC).data.paused = true; bump(sb.tables.ft_clients.get(JC));            // the coach pauses her
    sb.noSignal = false; app.set({ offline: false }); await fns.syncDownNow(); await settle();      // her signal is back: 'paused', the note waits
    log.waits = { dirty: maps.dirty.size, rows: [...(maps.pendingPostRows.get(JW) || [])], q: (((maps.trainings.get(JW) || { rows: [] }).rows.find((r) => r.id === "sq") || {}).posts || []).map((p) => p.q) };
    sb.as(null); sb.tell("SIGNED_OUT"); await settle();                                                 // her session ends elsewhere
    log.after = { trainings: maps.trainings.size, queue: JSON.parse(localStorage.getItem(QUEUE) || "{}").posts || null };
    closeApp(); sb.tables.ft_clients.get(JC).data.paused = false; bump(sb.tables.ft_clients.get(JC));   // access back; she signs in again
    await openApp(sb, JANE); await fns.syncDownNow(); await settle(); await fns.syncDownNow(); await settle();
    const st = sb.tables.ft_trainings.get(JW); log.serverRows = st ? st.data.rows.map((r) => r.id) : null;
    log.server = st ? st.data.rows.flatMap((r) => (r.posts || []).map((p) => (p.id === pid ? p.text : "?"))) : null;
  } finally { done(); }
  console.log("    " + JSON.stringify(log));
  assert.deepStrictEqual(log.waits, { dirty: 0, rows: ["sq"], q: ["send"] }, "(the setup) her note waits outside the save queue: " + JSON.stringify(log));
  assert.deepStrictEqual(log.server, ["Lower back tight on the last set"], "her note never reaches the coach: the session's end wiped it as if nothing waited: " + JSON.stringify(log));
});
test("R3-7 paused, her note waiting outside the save queue; the app is closed and opened again twice while paused: the note is still there and goes once her access is back (once)", async () => {
  const sb = withPosts(server()), log = {};
  const { addPost } = await import("../app/videos.js");
  try {
    await openApp(sb, JANE);
    sb.noSignal = true; const pid = addPost(JW, "sq", { text: "Knee clicked on the way up" }); await settle();
    sb.tables.ft_clients.get(JC).data.paused = true; bump(sb.tables.ft_clients.get(JC));
    sb.noSignal = false; app.set({ offline: false }); await fns.syncDownNow(); await settle();
    const mineQ = () => (((maps.trainings.get(JW) || { rows: [] }).rows.find((r) => r.id === "sq") || {}).posts || []).map((p) => p.q || "sent");
    log.waits = { dirty: maps.dirty.size, q: mineQ() };
    closeApp(); await openApp(sb, JANE); log.relaunch1 = { workout: maps.trainings.has(JW), q: mineQ(), rows: [...(maps.pendingPostRows.get(JW) || [])], dirty: maps.dirty.size };
    closeApp(); await openApp(sb, JANE); log.relaunch2 = { workout: maps.trainings.has(JW), q: mineQ(), rows: [...(maps.pendingPostRows.get(JW) || [])], dirty: maps.dirty.size };
    sb.tables.ft_clients.get(JC).data.paused = false; bump(sb.tables.ft_clients.get(JC));
    await fns.syncDownNow(); await settle(); await fns.syncDownNow(); await settle();
    const st = sb.tables.ft_trainings.get(JW); log.server = st.data.rows.flatMap((r) => (r.posts || []).map((p) => (p.id === pid ? p.text : "?"))); log.mine = mineQ();
  } finally { done(); }
  console.log("    " + JSON.stringify(log));
  assert.deepStrictEqual([log.relaunch1.q, log.relaunch2.q, log.server, log.mine], [["send"], ["send"], ["Knee clicked on the way up"], ["sent"]], JSON.stringify(log));
});
