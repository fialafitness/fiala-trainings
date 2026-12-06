// v346's check round 10, F2 (privacy): "A half-typed chat message outlives the wipe when the session ends elsewhere while the sheet is open":
// the coach's words in the note sheet's chat box went back into the chat's draft after the wipe emptied it (closePosts kept the box's words), and
// the next person signing in on that device saw them in her chat box. zz-r4b.test.js covers the private-note box only, and a mutation of the fix
// left every sign-out test passing. Here, in process: main.js's own boot and sign-in on one shared gym iPad, the stand-in server's session ended
// elsewhere (SIGNED_OUT), then a client signs in. Made-up people only.
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const JC = "6f8b1d2c-1111-4e5a-9b6c-8d0f2a4c6e8a", JW = "6f8b1d2c-3333-4e5a-9b6c-8d0f2a4c6e8a";   // Jane Example and her Legs
const AT = "2026-12-04T16:00:00.000Z", COACH = "coach@example.com", JANE = "jane@example.com";
const HALF = "Jane is slacking, half typed";                                    // his words in the chat's box, never sent
let n = 0; const bump = (s) => { s.updated_at = "2026-12-05T18:" + String(10 + Math.floor(n / 50) % 50).padStart(2, "0") + ":" + String(10 + (n++ % 50)).padStart(2, "0") + ".000Z"; };
const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); };
const ex = (id, label, name, extra = {}) => ({ id, label, name, sets: 3, reps: "8", rest: "", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", ...extra });
const quiet = () => { for (const tm of maps.timers.values()) clearTimeout(tm); maps.timers.clear(); clearTimeout(app.get().syncTimer); };
const done = () => { quiet(); app.set({ templateDraft: null, view: { name: "clients" } }); app.reset(); fns.leaveSettings(); localStorage.clear(); };
const server = () => {                                                          // the server behind one shared gym iPad (zz-r4b.test.js's)
  const sb = makeSupabase(); sb.tables.trainers = new Map(); let told = null;
  sb.as = (email) => { sb.auth.getSession = async () => ({ data: { session: email ? { user: { email } } : null }, error: null }); sb.tables.trainers.clear(); if (email === COACH) sb.tables.trainers.set("t1", { id: "t1", email }); };
  sb.auth.onAuthStateChange = (cb) => { told = cb; return { data: { subscription: { unsubscribe() {} } } }; };
  sb.tell = (event) => { if (told) told(event, null); };                        // the library to the page: SIGNED_OUT (a session ended elsewhere)
  sb.auth.signOut = async () => { sb.as(null); sb.tell("SIGNED_OUT"); return { error: null }; };
  sb.myData = async () => ({ clients: [{ id: JC, data: (({ notes, ...rest }) => rest)(JSON.parse(JSON.stringify(sb.tables.ft_clients.get(JC).data))) }], trainings: [...sb.tables.ft_trainings.values()].filter((t) => t.client_id === JC).map((t) => ({ id: t.id, data: JSON.parse(JSON.stringify(t.data)), updated_at: t.updated_at })) });
  sb.rpcs.client_my_data = () => sb.myData();
  sb.rpcs.client_row_post = async ({ p_training, p_row, p_post }) => { const s = sb.tables.ft_trainings.get(p_training), r = s && s.data.rows.find((x) => x.id === p_row); if (!r) throw Object.assign(new Error("row not found"), { code: "P0001" }); r.posts = r.posts || []; const p = { id: p_post.id, at: new Date().toISOString(), by: "client", ...(p_post.text ? { text: p_post.text } : {}) }; r.posts.push(p); bump(s); return p; };
  sb.seed("ft_clients", JC, { id: JC, name: "Jane Example", unit: "lb", email: JANE, phone: "3105550100", choices: { zone: { state: "deny", at: AT } } });   // (her time-zone question answered: none comes up over her page)
  sb.seed("ft_trainings", JW, { id: JW, clientId: JC, title: "Legs", date: day(1), createdAt: AT, completedAt: null, skippedAt: null,
    rows: [ex("sq", "1", "Back squat", { posts: [{ id: "janepost001", at: AT, by: "client", text: "Felt my lower back round. Can you check?" }] }), ex("lp", "2", "Leg press")] }, { client_id: JC });
  return sb;
};
const openApp = async (sb, email) => { sb.as(email); globalThis.supabase = { createClient: () => sb }; try { await fns.boot(); await settle(); } finally { delete globalThis.supabase; } };   // main.js's own boot, the library holding this session

test("v346 (check round 10, F2): his half-typed words in the note sheet's chat never reach the next person on the device: his session ends elsewhere with the chat open, she signs in, and her chat box on that exercise is empty", async () => {
  const sb = server(), log = {};
  try {
    await openApp(sb, COACH);
    const t = maps.trainings.get(JW), r = t.rows.find((x) => x.id === "sq"); fns.openPosts(t, { rows: [r] });
    const ps = fns.postSheetNow(); log.his = { chat: !!(ps && ps.chat), own: !!(ps && ps.own) };
    await settle();                                                           // (his read of her note saved: nothing of his waits)
    document.getElementById("psChatText").value = HALF;                       // typed, not sent, the sheet still open
    sb.as(null); sb.tell("SIGNED_OUT"); await settle();                       // his session ends elsewhere (his password changed on his Mac); nothing of his waits: the device is wiped
    const copy = JSON.parse(localStorage.getItem("fiala.trainings.v1") || "{}");
    log.wiped = { signedIn: app.get().signedIn, sheet: !!fns.postSheetNow(), owner: app.get().pendingOwner || "", copy: Object.keys(copy.trainings || {}).length };
    await openApp(sb, JANE);
    const t2 = maps.trainings.get(JW), r2 = t2 && t2.rows.find((x) => x.id === "sq"); if (r2) fns.openPosts(t2, { rows: [r2] });
    const ps2 = fns.postSheetNow();
    log.her = { client: app.get().clientMode, chat: !!(ps2 && ps2.chat), box: document.getElementById("psChatText").value, draft: fns.chatDraft ? fns.chatDraft(JW + "/sq") : null };
  } finally { fns.closePosts(); delete globalThis.supabase; done(); }
  assert.deepStrictEqual(log.his, { chat: true, own: false }, "(the setup) his sheet opened as the chat with Jane: " + JSON.stringify(log));
  assert.deepStrictEqual(log.wiped, { signedIn: false, sheet: false, owner: "", copy: 0 }, "(the setup) the device wiped (no copy, no owner kept), the sheet closed: " + JSON.stringify(log));
  assert.deepStrictEqual([log.her.client, log.her.chat], [true, true], "Jane signed in, her Back squat chat open: " + JSON.stringify(log));
  assert.deepStrictEqual([log.her.box, log.her.draft], ["", ""], "her chat box and its draft hold nothing of his: " + JSON.stringify(log));
});
