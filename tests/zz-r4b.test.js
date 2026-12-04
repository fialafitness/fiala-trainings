import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { byId } from "./env.js";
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
const NAMES = { [JC]: "Jane", [OC]: "Omar", [TEMPLATES_ID]: "Templates", [JW]: "Jane's Legs", [OW]: "Omar's Legs", [TP]: "Upper A" };
const name = (id) => NAMES[id] || id;
const allStored = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) + "=" + (localStorage.getItem(localStorage.key(i)) || "")).join("\n");
const holds = (text, ids) => ({ clients: ids.clients.map(name).sort(), trainings: ids.trainings.map(name).sort(), hisNote: text.includes(HIS_NOTE), omar: text.includes(OMAR_HEALTH) || text.includes(OMAR_NOTE) });
const inPage = () => holds(JSON.stringify([...maps.clients.values(), ...maps.trainings.values()]), { clients: [...maps.clients.keys()], trainings: [...maps.trainings.keys()] });   // what her page holds
const inCopy = () => { const t = localStorage.getItem(COPY) || "", c = JSON.parse(t || "{}"); return holds(t, { clients: Object.keys(c.clients || {}), trainings: Object.keys(c.trainings || {}) }); };   // what her device copy holds
const HERS = { clients: ["Jane"], trainings: ["Jane's Legs"], hisNote: false, omar: false };
const onScreen = () => { const g = app.get(), v = g.view; return { client: g.clientMode, me: name(g.myClientId), view: v.name === "training" ? "the workout " + name(v.id) : v.name === "client" ? "the page of " + name(v.id) : v.name, drawn: g.renderedTraining ? name(g.renderedTraining) : null, workoutPage: !byId.get("vTraining").hidden }; };
const HER_PAGE = { client: true, me: "Jane", view: "the page of Jane", drawn: null, workoutPage: false };


// rev4 (check round 4 on v338): the shared gym iPad. The coach's half-typed note in his sheet (Only you), the sheet open, his session ends elsewhere
// with nothing waiting (the device is wiped), then Jane signs in on that page. Made-up people only. Scratch copy.
const SECRET = "Private: going through a divorce, go easy";
test("R4-3: the coach's unsent words in his open note sheet never reach the next account's sheet on that page (a session ended elsewhere wiped the device)", async () => {
  const sb = server(), log = {};
  try {
    await openApp(sb, COACH);
    const t = maps.trainings.get(JW); fns.openPosts(t, { rows: [t.rows[0]] }); let ps = fns.postSheetNow(); ps.own = true; ps.ta.value = SECRET;
    sb.as(null); sb.tell("SIGNED_OUT"); await settle();                 // his session ends elsewhere (his password changed on his Mac); nothing of his waits: the device is wiped
    log.wiped = { signedIn: app.get().signedIn, copy: inCopy().trainings };
    await openApp(sb, JANE);
    const t2 = maps.trainings.get(JW); fns.openPosts(t2, { rows: [t2.rows[0]] }); ps = fns.postSheetNow();
    log.herBox = ps && ps.ta ? ps.ta.value : null; log.client = app.get().clientMode;
  } finally { fns.closePosts(); delete globalThis.supabase; done(); }
  assert.deepStrictEqual(log.wiped, { signedIn: false, copy: [] }, "(the setup) the device wiped: " + JSON.stringify(log));
  assert.deepStrictEqual([log.client, log.herBox], [true, ""], "Jane's sheet on Back squat shows the coach's words: " + JSON.stringify(log));
});
