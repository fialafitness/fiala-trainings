// Run by alerts.test.js, each part in its own process: what a tap on one of the coach's alerts opens, on the real page (index.html, its CSS, the
// real app code) in headless Chrome at his iPhone's home-screen size (402 x 812), made-up people only. The tap itself is the worker's (sw.js, run
// on its own in alerts.test.js); here the page gets what the worker gives it: its message, or its note in the pointer cache.
//   alerts-probe.mjs kinds    each kind of alert from the Clients page, and Back
//   alerts-probe.mjs states   from wherever he was: a sheet, words half typed, a template with unsaved changes, the client's app, a tap told twice
//   alerts-probe.mjs more     from his exercise's page with a change, while choosing a template for someone, in a window that lost Fiala, and what the
//                             server has still to bring (a client, a note, a workout that never comes, him gone on to something else meanwhile)
//   alerts-probe.mjs places   what a tap leaves behind it: where each page was scrolled, the steps Back takes, the Inbox's and a template's own ways back
//   alerts-probe.mjs asks     what is asked first (a list to choose from over New Client, a template with unsaved changes) and what waits: a name half
//                             typed, a sign-out, a sync begun before the tap, him busy when the rest comes
//   alerts-probe.mjs closed   Fiala closed or away: the real sign-in library, a stand-in for the server, the page started by the tap
// Prints one JSON line.
import { runScene } from "./chrome-page.js";
const PART = process.argv[2] || "kinds";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HELPERS = `window.__wait = (ms) => new Promise((r) => setTimeout(r, ms)); window.__ago = (min) => new Date(Date.now() - min * 60e3).toISOString();
  window.__day = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return window.__i.fns.localIso(d); };
  window.__row = (id, label, name, x) => ({ id, label, name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...x });
  window.__open = (id, title, day, rows, x) => ({ id, clientId: "c1", title, date: day, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows, ...x });
  window.__people = () => { const C = (id, name, x) => ({ id, name, email: id + "@example.com", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] }, ...x }), cs = [C("c1", "Jane Smith", { health: { injuries: "Left shoulder" } }), C("c2", "Tom Brown")];
    for (let n = 3; n < 16; n++) cs.push(C("c" + n, "Client " + String(n).padStart(2, "0"))); return cs; };
  window.__works = () => [__open("t1", "Upper Body", __day(0), [__row("a1", "1", "Bench Press", { done: true, setsDone: 3, repsDone: ["8", "8", "8"] }), __row("a2", "2", "Row")], { completedAt: __ago(3), completedBy: "client" }),
    __open("t2", "Conditioning", __day(0), [__row("b1", "1", "Bike")], { skippedAt: __ago(5), skipReason: "Knee is sore" }),
    __open("t3", "Full Body", __day(3), [__row("c1", "1", "Squat")], { time: "17:30", movedAt: __ago(7), movedBy: "client", movedFrom: { date: __day(1), time: "", to: __day(3) + " 17:30" } }),
    __open("t4", "Lower Body", __day(1), [__row("d1", "1", "Back Squat", { posts: [{ id: "p1", at: __ago(9), by: "client", text: "Left knee felt off" }] }), __row("d2", "2", "Leg Press", { clientNote: "Too heavy today", clientNoteBy: "client", clientNoteAt: __ago(11) })]),
    { ...__open("u1", "Pull", __day(0), [__row("e1", "1", "Deadlift")]), clientId: "c2" }];
  window.__fresh = (view, more) => { const i = window.__i, { fns, maps } = i; try { fns.leaveSettings(); } catch (_) {} __seed({ view: "clients" }); maps.clients.clear(); maps.trainings.clear();
    for (const c of __people()) maps.clients.set(c.id, c); for (const t of [...__works(), ...(more || [])]) maps.trainings.set(t.id, t);
    i.set({ view: view || { name: "clients" }, renderedTraining: null, tab: "profile" }); fns.render(); window.scrollTo(0, 0); return true; };
  window.__here = () => { const i = window.__i, $ = (id) => document.getElementById(id), g = i.get(), s = i.fns.settingsPage(), shown = (id) => { const e = $(id); return !!e && !e.hidden && e.getClientRects().length > 0; };
    return { view: g.view.name + (g.view.id ? "/" + g.view.id : ""), tab: g.tab, page: s.open || "", sheet: [...document.querySelectorAll(".sheet-bg:not([hidden])")].map((x) => x.id).join(), y: Math.round(scrollY), asking: !!g.asking,
      up: [...document.querySelectorAll("section[id^=v]")].filter((x) => shown(x.id)).map((x) => x.id).join("+"), chat: shown("vPost") ? $("btSub").textContent + " | " + $("postThread").textContent.trim().replace(/^Today \\d+:\\d\\d [AP]M/, "") : "", title: shown("vTraining") ? $("tTitle").value || $("tTitle").textContent : "" }; };
  window.__n = 0; window.__tap = (open, back = 0) => window.__i.fns.alertIn({ open, at: Date.now() + (++window.__n) - back }); true`;
const KINDS = { done: { k: "done", c: "c1", t: "t1" }, skip: { k: "skip", c: "c1", t: "t2" }, move: { k: "move", c: "c1", t: "t3" }, note: { k: "note", c: "c1", t: "t4", r: "d1", p: "p1" }, typed: { k: "note", c: "c1", t: "t4", r: "d2" }, health: { k: "health", c: "c1" }, several: { k: "client", c: "c1" } };
const tools = (p) => {
  const ev = (s) => p.evalJs(`(async () => { const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id); ${s} })()`);
  const tapAt = async (pt) => { await p.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: pt.x, y: pt.y, id: 1 }] }); await sleep(40); await p.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await sleep(450); };
  const mid = (sel) => ev(`const el = document.querySelector(${JSON.stringify(sel)}); if (!el || !el.getClientRects().length) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
  const tap = async (sel) => { const pt = await mid(sel); if (pt) await tapAt(pt); return !!pt; };
  const here = () => ev(`return __here();`), fresh = (view, more = "[]") => ev(`return __fresh(${JSON.stringify(view || null)}, ${more});`);
  const alert = async (open, ms = 450) => { await ev(`__tap(${JSON.stringify(open)}); return true;`); await sleep(ms); return here(); };
  return { ev, tap, here, fresh, alert, back: async () => { await tap("#back"); return here(); } };
};

if (PART === "kinds") await runScene(async (p) => {
  const { ev, here, fresh, alert, back } = tools(p); await p.evalJs(HELPERS); void here;
  const out = {};
  for (const [n, o] of Object.entries(KINDS)) {                     // from the Clients page, scrolled: the thing, one Back that client's tab (from a note their Notes page first), one more the Clients page where it was
    await fresh(); await ev(`window.scrollTo(0, 180); return true;`); await sleep(120);
    out[n] = [await alert(o)]; for (let k = { note: 3, typed: 3, several: 1 }[n] || 2; k; k--) out[n].push(await back());
  }
  const news = () => ev(`return fns.inboxItems().map((it) => it.k + ":" + it.t.id);`);
  await fresh(); out.newsBefore = await news(); await alert(KINDS.done); await alert(KINDS.note); out.newsAfter = await news();   // what an alert opened is read, as from the Inbox
  return out;
}, { height: 812 });

if (PART === "states") await runScene(async (p) => {
  const { ev, tap, here, fresh, alert, back } = tools(p); await p.evalJs(HELPERS);
  const out = {}, type = (id, v) => ev(`$("${id}").value = ${JSON.stringify(v)}; $("${id}").dispatchEvent(new Event("input", { bubbles: true })); return true;`);
  // on that very workout already, or in that very conversation: left as it is
  await fresh({ name: "training", id: "t1" }); await ev(`window.scrollTo(0, 90); return true;`); out.already = [await alert(KINDS.done), await back()];
  await alert(KINDS.note); await type("pcText", "Half an ans"); out.alreadyChat = [await alert(KINDS.note), await ev(`return $("pcText").value;`)];
  out.answerKept = [await alert(KINDS.health), await back(), await alert(KINDS.note), await ev(`return $("pcText").value;`)];   // off to another page and back: the answer half typed is still there
  // a sheet with nothing in it, the Inbox, the day picker: closed
  await fresh(); await ev(`fns.openInbox(); return true;`); await sleep(400); out.overInbox = [await here(), await alert(KINDS.skip)];
  await fresh({ name: "training", id: "u1" }); await ev(`$("tDate").click(); return true;`); await sleep(400); out.overDay = [await here(), await alert(KINDS.move)];
  await fresh(); await ev(`fns.ncOpen(); return true;`); await sleep(400); out.overEmptyNc = [await here(), await alert(KINDS.done)];
  // New Client half filled: its own question first; Discard Changes goes on, a tap beside it keeps the sheet and what was typed
  const half = async () => { await fresh(); await ev(`fns.ncOpen(); return true;`); await sleep(400); await type("ncFirst", "Ann"); };
  await half(); out.ncAsked = [await alert(KINDS.done), await ev(`return fns.dqAsked();`)];
  await ev(`fns.dqAnswer(true); return true;`); await sleep(500); out.ncDiscard = await here();
  await half(); await alert(KINDS.done); await ev(`fns.dqAnswer(false); return true;`); await sleep(700); out.ncKept = [await here(), await ev(`return $("ncFirst").value;`)]; await ev(`fns.dqAnswer(true); fns.ncClose && fns.ncClose(); return true;`);
  // a note of his half typed on its page: kept; a set's weight half typed: saved; an answer half typed in a message's bubble: that conversation's draft
  await fresh({ name: "client", id: "c1" }); await ev(`i.set({ tab: "notes" }); fns.render(); $("tileNotes").click(); return true;`); await sleep(300); await ev(`$("coachOwn").click(); return true;`); await sleep(200); await ev(`$("addBtn").click(); return true;`); await sleep(300);
  out.ownNote = [(await here()).page]; await type("cNotes", "Try a wider grip"); out.ownNote.push(await alert(KINDS.done), await ev(`return (maps.clients.get("c1").notes.log || []).map((n) => n.text);`));
  await fresh({ name: "training", id: "u1" }); await ev(`const x = document.querySelector("#rows input.w"); x.focus(); x.value = "135"; x.dispatchEvent(new Event("input", { bubbles: true })); return true;`); await sleep(100);
  out.weight = [await ev(`return document.activeElement.className;`), await alert(KINDS.done), await ev(`return maps.trainings.get("u1").rows[0].weights.map(String);`)];
  const bubble = (id) => ev(`i.set({ syncedOnce: true }); fns.bnNews(); maps.trainings.get("t4").rows[0].posts.push({ id: "${id}", at: new Date().toISOString(), by: "client", text: "And the right one" }); fns.bnNews(); await __wait(500); return fns.bnState().cur || null;`);
  await fresh({ name: "client", id: "c2" }); out.bubble = [!!(await bubble("p2"))]; await ev(`fns.bnExpand(); await __wait(200); return true;`); await type("mbText", "Half a rep"); out.bubble.push(await alert(KINDS.done), await ev(`return { cur: fns.bnState().cur || null, up: !$("msgBanner").hidden && !$("msgBanner").classList.contains("out"), draft: fns.chatDraft("t4/d1") };`));
  // a template with unsaved changes: its bar asks; Discard goes on to the workout, and Back from there is her Workouts tab
  const T = "00000000-0000-4000-8000-0000000000f1", tpl = `[{ id: "tp1", clientId: "${T}", title: "My template", date: "", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [__row("z1", "1", "Bench Press")] }]`;
  const draft = async () => { await ev(`__fresh(null, ${tpl}); maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", notes: "", email: "", unit: "lb" }); i.set({ view: { name: "training", id: "tp1" }, renderedTraining: null }); fns.render(); const t = maps.trainings.get("tp1"); fns.draftFor(t); t.title = "My template 2"; i.get().templateDraft.dirty = true; fns.render(); return true;`); await sleep(200); };
  const bar = () => ev(`return { bar: !$("draftBar").hidden, title: (maps.trainings.get("tp1") || {}).title };`);
  await draft(); out.draft = [await bar(), await alert(KINDS.done), await bar()]; await ev(`fns.discardDraft(); return true;`); await sleep(500); out.draftGone = [await here(), await bar(), await back()];
  await draft(); await bubble("p3"); await ev(`await fns.bnGo(); return true;`); await sleep(400); out.draftTwice = [await bar(), await alert(KINDS.done), await bar()]; await ev(`fns.discardDraft(); return true;`); await sleep(400); out.draftTwice.push(await here());   // the bar already asking for a message's conversation: the alert tapped after it is where he goes
  // told twice (the worker's message, then its note), an older one after a newer, one too old, one of a kind this version does not know, a client gone
  await fresh(); await ev(`const m = { open: ${JSON.stringify(KINDS.done)}, at: Date.now() + 50 }; fns.alertIn(m); return true;`); await sleep(300); await back(); await ev(`fns.alertIn({ open: ${JSON.stringify(KINDS.done)}, at: fns.alertIs().at }); fns.alertIn({ open: ${JSON.stringify(KINDS.skip)}, at: fns.alertIs().at - 1000 }); return true;`); await sleep(300); out.twice = await here();
  await fresh(); out.old = [await alert(KINDS.done, 300), null]; await fresh(); await ev(`fns.alertIn({ open: ${JSON.stringify(KINDS.done)}, at: Date.now() - 121000 }); return true;`); await sleep(300); out.old[1] = await here();
  await fresh(); out.unknown = await alert({ k: "birthday", c: "c1" }); await fresh(); out.noClient = await alert({ k: "done", c: "gone", t: "t1" }); await fresh(); out.noWorkout = await alert({ k: "done", c: "c1", t: "gone" }); await fresh(); out.noNote = await alert({ k: "note", c: "c1", t: "t4", r: "d1", p: "gone" });
  // the client's own app: his alerts never move it
  await fresh(); await ev(`i.set({ clientMode: true, myClientId: "c1", view: { name: "client", id: "c1" }, tab: "workouts" }); fns.render(); return true;`); out.hers = await alert(KINDS.done);
  return out;
}, { height: 812 });

if (PART === "more") await runScene(async (p) => {
  const { ev, tap, here, fresh, alert, back } = tools(p); await p.evalJs(HELPERS); const out = {};
  // one of his exercises, its cue changed: asked as Back asks it; kept, he stays with what he typed; Discard goes on
  const page = async () => { await fresh(); await ev(`fns.showExercise("Back Squat", "backsquat"); return true;`); await sleep(300); await ev(`$("exSub").value = "High bar"; $("exSub").dispatchEvent(new Event("input", { bubbles: true })); return true;`); };
  const asked = () => ev(`return { up: !$("askSheet").hidden, title: $("askTitle").textContent };`);
  await page(); out.exAsked = [await alert(KINDS.done), await asked()]; await tap("#askNo"); await sleep(300); out.exKept = [await here(), await ev(`return $("exSub").value;`)];
  await alert(KINDS.skip); await tap("#askYes"); await sleep(400); out.exDiscard = [await here(), await back()];
  // choosing a template for Tom's new workout: the choosing ends, and the empty workout made for it goes, as Cancel does
  const T = "00000000-0000-4000-8000-0000000000f1";
  await fresh(); await ev(`maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", notes: "", email: "", unit: "lb" }); i.set({ view: { name: "client", id: "c2" } }); fns.render(); fns.addTraining("c2"); await __wait(400); return true;`); const made = await ev(`return i.get().view.id;`);
  await tap("#tplFill"); await sleep(300); out.choosing = [await here(), await ev(`return !$("pickNote").hidden;`)];
  out.chosenAway = [await alert(KINDS.done), await ev(`return { note: !$("pickNote").hidden && $("pickNote").getClientRects().length > 0, left: maps.trainings.has("${made}") };`), await back(), await back()];
  // what is still to come from the server: `sync(change)` plays the end of one begun after the tap
  const sync = (change = "") => ev(`${change} i.set({ syncedAt: Date.now() + 1000, syncedOnce: true }); fns.alertMore(); await __wait(400); return true;`), owed = () => ev(`return !!fns.alertIs().owed;`);
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); out.newClient = [await alert({ k: "health", c: "c99" }), await owed()]; await sync(`maps.clients.set("c99", { id: "c99", name: "Ann New", email: "c99@example.com", unit: "lb", createdAt: __ago(1), seenFinished: [], seenNotes: [], seenOther: [], notes: { log: [] }, health: { injuries: "None" } });`); out.newClient.push(await here(), await owed(), await back());
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); out.newNote = [await alert({ k: "note", c: "c1", t: "t4", r: "d1", p: "p9" }), await owed()]; await sync(`maps.trainings.get("t4").rows[0].posts.push({ id: "p9", at: __ago(0), by: "client", text: "Just now" });`); out.newNote.push(await here(), await owed(), await back(), await back());
  // a workout that never comes: her page, and nothing asked for or opened later
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); out.never = [await alert({ k: "done", c: "c1", t: "gone" }), await owed()]; await sync(); out.never.push(await here(), await owed());
  // he has gone on meanwhile, to another page or into a box he types in: what comes later moves nothing
  await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); await alert({ k: "done", c: "c1", t: "t9" }); await ev(`fns.go({ name: "client", id: "c2" }); return true;`); await sleep(200); await sync(`maps.trainings.set("t9", __open("t9", "New one", __day(0), [__row("n1", "1", "Bike")], { completedAt: __ago(1), completedBy: "client" }));`); out.goneOn = [await here(), await owed()];
  // a window that lost Fiala to another one: nothing moves there
  await fresh(); await ev(`localStorage.setItem("fiala.window", JSON.stringify({ tab: "another", at: Date.now(), vis: "visible" })); (await import("/app/win.js")).winLost(); return true;`); out.lost = [await alert(KINDS.done), await ev(`return fns.alertIs().kept;`)];
  return out;
}, { height: 812 });

if (PART === "places") await runScene(async (p) => {
  const { ev, here, fresh, alert, back } = tools(p); await p.evalJs(HELPERS); const out = {}, T = "00000000-0000-4000-8000-0000000000f1";
  const nav = () => ev(`const s = fns.navState(); return [s.depth, s.key.split("|").slice(0, 2).join("|")];`), home = () => ev(`return !$("barHome").hidden;`);
  // Settings opened over the Clients page scrolled: Back from the alert's page twice, the Clients page where it stood
  await fresh(); await ev(`window.scrollTo(0, 180); await __wait(80); $("settingsBtn").click(); await __wait(200); return true;`); out.settings = [await here(), await alert(KINDS.done), await nav(), await back(), await nav(), await back(), await nav()];
  // Health & Safety from there: Back is the top of her Coaching tab, not as far down as the Clients page was; there already, with a tap for it: left as it is
  const long = `[{ ...__open("t8", "Long day", __day(2), Array.from({ length: 12 }, (_, n) => __row("l" + n, String(n + 1), "Exercise " + (n + 1), { posts: [{ id: "lp" + n, at: __ago(20 + n), by: "client", text: "Note " + (n + 1) }] }))) }]`;
  await fresh(null, long); await ev(`window.scrollTo(0, 180); await __wait(80); $("settingsBtn").click(); await __wait(200); return true;`); out.health = [await alert(KINDS.health), await back(), await ev(`window.scrollTo(0, 180); return Math.round(scrollY);`)];
  await fresh(null, long); await alert(KINDS.health); await ev(`window.scrollTo(0, 120); await __wait(80); return true;`); out.healthThere = [(await here()).y, await alert(KINDS.health)];
  // the Inbox's round home button is for what the Inbox opened: an alert about the same client ends that trip; and the way back a template's Show had made
  await fresh(); await ev(`fns.openInbox(); await __wait(400); const row = [...document.querySelectorAll("#inboxList li")].find((x) => /felt off/.test(x.textContent)); (row.querySelector("button") || row).click(); await __wait(400); return true;`); out.trail = [await here(), await home(), await alert(KINDS.done), await home(), await back(), await back()];
  await fresh(); await ev(`maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", notes: "", email: "", unit: "lb" }); fns.go({ name: "client", id: "${T}" }); await __wait(300); fns.addedOn({ cid: "c1", line: "Arms", tail: " \u00b7 today", day: fns.today() }); await __wait(100); fns.addedGo(); await __wait(300); return true;`); out.show = [await here(), await ev(`return $("backLabel").textContent;`), await alert(KINDS.done), await back(), await ev(`return $("backLabel").textContent;`), await back()];
  // a set's weight half typed: left (so saved) while its own page is still up
  await fresh({ name: "training", id: "u1" }); await ev(`const x = document.querySelector("#rows input.w"); x.focus(); x.value = "135"; x.dispatchEvent(new Event("input", { bubbles: true })); x.addEventListener("blur", () => { window.__left = [i.get().view.id, !$("vTraining").hidden]; }, { once: true }); return true;`); await alert(KINDS.done); out.left = await ev(`return window.__left || null;`);
  return out;
}, { height: 600 });

if (PART === "asks") await runScene(async (p) => {
  const { ev, tap, here, fresh, alert, back } = tools(p); await p.evalJs(HELPERS); const out = {}, T = "00000000-0000-4000-8000-0000000000f1";
  const asked = () => ev(`return { q: fns.dqAsked(), list: !$("pickSheet").hidden };`), answer = async (yes) => { await ev(`fns.dqAnswer(${yes}); return true;`); await sleep(600); };
  // New Client for a child, its Parent or Guardian list open over it: the list goes first, so the question is in front
  await fresh(); await ev(`fns.ncOpen(); await __wait(450); const ty = (el, v) => { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }; ty($("ncFirst"), "Mia"); ty($("ncLast"), "Smith"); $("ncDobRow").querySelector("button").click(); await __wait(200);
    const col = [...$("ncDobRow").parentElement.querySelectorAll("[role=spinbutton], .wh-col, .wheel-col")].pop(); col.focus(); for (let k = 0; k < 21; k++) { col.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })); await __wait(20); } $("ncDobRow").querySelector("button").click(); await __wait(200); $("ncParentRow").click(); await __wait(500); return true;`);
  out.parent = [await asked(), await alert(KINDS.done, 700), await asked()]; await answer(true); out.parent.push(await here());
  // two alerts tapped while New Client asks: the one tapped last is where he goes
  await fresh(); await ev(`fns.ncOpen(); await __wait(400); $("ncFirst").value = "Ann"; $("ncFirst").dispatchEvent(new Event("input", { bubbles: true })); return true;`); await alert(KINDS.done); await alert(KINDS.skip); out.two = [await asked()]; await answer(true); out.two.push(await here(), await back());
  // a folder's name half typed: closed as Cancel closes it (no folder made), and there again the next time
  await fresh(); await ev(`maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", notes: "", email: "", unit: "lb" }); fns.go({ name: "client", id: "${T}" }); await __wait(300); fns.newFolder(null); await __wait(400); const f = document.querySelector("#askSheet input:not([hidden])"); f.value = "Knee friendly"; f.dispatchEvent(new Event("input", { bubbles: true })); return true;`);
  out.folder = [(await here()).sheet, await alert(KINDS.done), await ev(`return (maps.clients.get("${T}").folders || []).length;`)]; await ev(`fns.go({ name: "client", id: "${T}" }); await __wait(300); fns.newFolder(null); await __wait(400); return true;`); out.folder.push(await ev(`return document.querySelector("#askSheet input:not([hidden])").value;`)); await tap("#askNo"); await sleep(300);
  // the name of a child's parent half typed: kept for that child, never in another child's box
  const parentBox = (id) => ev(`fns.changeParent("${id}"); await __wait(400); document.querySelector("#pickList .brand-row").click(); await __wait(450); return document.querySelector("#askSheet input:not([hidden])").value;`);
  await fresh(); await ev(`for (const id of ["c2", "c3"]) Object.assign(maps.clients.get(id), { birthday: __day(-3000), email: "", parent: { name: "Ann" } }); return true;`); await parentBox("c2"); await ev(`const f = document.querySelector("#askSheet input:not([hidden])"); f.value = "Mary Bro"; f.dispatchEvent(new Event("input", { bubbles: true })); return true;`);
  out.child = [(await here()).sheet]; { const h = await alert(KINDS.done); out.child.push([h.view, h.sheet]); } out.child.push(await parentBox("c3")); await tap("#askNo"); await sleep(400); out.child.push(await parentBox("c2")); await tap("#askNo"); await sleep(400);
  // a template with unsaved changes under a note, a typed note, Health & Safety, a workout not here yet: its bar asks; Discard opens the thing itself
  const tpl = `[{ id: "tp1", clientId: "${T}", title: "My template", date: "", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [__row("z1", "1", "Bench Press")] }]`;
  const draft = async () => { await ev(`__fresh(null, ${tpl}); maps.clients.set("${T}", { id: "${T}", name: "Templates", kind: "templates", notes: "", email: "", unit: "lb" }); i.set({ view: { name: "training", id: "tp1" }, renderedTraining: null, syncedAt: 0 }); fns.render(); const t = maps.trainings.get("tp1"); fns.draftFor(t); t.title = "My template 2"; i.get().templateDraft.dirty = true; fns.render(); return true;`); await sleep(200); };
  const sync = (change = "", at = "Date.now() + 1000") => ev(`${change} i.set({ syncedAt: ${at}, syncedOnce: true }); fns.alertMore(); await __wait(400); return true;`), owed = () => ev(`return !!fns.alertIs().owed;`), t9 = `maps.trainings.set("t9", __open("t9", "New one", __day(0), [__row("n1", "1", "Bike")], { completedAt: __ago(1), completedBy: "client" }));`;
  out.draft = {}; for (const k of ["note", "typed", "health"]) { await draft(); const a = await alert(KINDS[k]); await ev(`fns.discardDraft(); return true;`); await sleep(500); out.draft[k] = [a, await here(), await back()]; if (k !== "health") out.draft[k].push(await back()); }
  await draft(); out.saved = [await alert(KINDS.note)]; await ev(`fns.saveDraft(); return true;`); await sleep(500); out.saved.push(await here(), await ev(`return maps.trainings.get("tp1").title;`), await back(), await back());
  await draft(); await alert({ k: "done", c: "c1", t: "t9" }); await ev(`fns.discardDraft(); return true;`); await sleep(500); out.draftLater = [await here(), await owed()]; await sync(t9); out.draftLater.push(await here());
  // what is still to come: a sync begun before the tap changes nothing, the next one does; him typing an answer in a message's bubble, or with a sheet up, when it comes: left
  const wait9 = async () => { await fresh(); await ev(`i.set({ syncedAt: 0 }); return true;`); return alert({ k: "done", c: "c1", t: "t9" }); };
  await wait9(); await sync(t9, "fns.alertIs().owed.at - 1"); out.oldSync = [await here(), await owed()]; await sync(); out.oldSync.push(await here(), await owed());
  await wait9(); await ev(`i.set({ syncedOnce: true }); fns.bnNews(); maps.trainings.get("t4").rows[0].posts.push({ id: "p5", at: new Date().toISOString(), by: "client", text: "And the right one" }); fns.bnNews(); await __wait(500); fns.bnExpand(); await __wait(300); $("mbText").focus(); return true;`); out.typing = [await ev(`return document.activeElement.id;`)]; await sync(t9); out.typing.push(await here(), await owed());
  await wait9(); await ev(`fns.openPreview("t3"); await __wait(500); return true;`); out.sheet = [(await here()).sheet]; await sync(t9); out.sheet.push(await here(), await owed());
  // a sign-out under way, or a new password being set: it waits; still signed in after all, he goes there
  out.busy = []; for (const k of ["signingOut", "recovering"]) { await fresh(); await ev(`i.set({ ${k}: true }); return true;`); const a = await alert(KINDS.done), kept = await ev(`return !!fns.alertIs().kept;`); await ev(`i.set({ ${k}: false }); fns.alertTry(); return true;`); await sleep(400); out.busy.push([a, kept, await here()]); }
  return out;
}, { height: 812 });

// ---- Fiala closed, or away: the sign-in library itself, the server a stand-in inside the page (its rows kept across reloads) ----
const SERVER = `(() => {
  const REF = "sb-umurkxqswcjmubeucrzw-auth-token", email = "coach@example.com", uid = "00000000-0000-4000-8000-00000000c0ac", b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\\+/g, "-").replace(/\\//g, "_"), now = Math.floor(Date.now() / 1000);
  const user = { id: uid, aud: "authenticated", role: "authenticated", email, email_confirmed_at: "2026-11-01T10:00:00Z", app_metadata: { provider: "email" }, user_metadata: {}, identities: [], created_at: "2026-11-01T10:00:00Z" };
  const session = { access_token: b64({ alg: "HS256", typ: "JWT" }) + "." + b64({ sub: uid, email, role: "authenticated", aud: "authenticated", exp: now + 3600, iat: now }) + ".c3RhbmQtaW4", token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: "made-up-refresh", user };
  const get = (k) => JSON.parse(localStorage.getItem(k) || "null"), put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  if (!get("__out")) put(REF, session);
  if (get("__nolib")) Object.defineProperty(window, "supabase", { value: undefined, writable: false, configurable: false });   /* the sign-in library not there */
  const answer = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } }), real = window.fetch.bind(window);
  window.__calls = [];
  window.fetch = async (input, init) => {
    const url = String((input && input.url) || input); if (!/\\.supabase\\.co\\//.test(url)) return real(input, init);
    const u = new URL(url), p = u.pathname, method = (init && init.method) || "GET"; window.__calls.push(method + " " + p);
    await new Promise((r) => setTimeout(r, get("__slow") || 30)); if (get("__down")) throw new TypeError("Failed to fetch"); if (get("__sick") && p.startsWith("/rest/")) return answer(500, { code: "XX000", message: "made-up trouble" });
    if (p.startsWith("/auth/v1/token")) return answer(200, session); if (p.startsWith("/auth/v1/user")) return answer(200, user); if (p.startsWith("/auth/v1/")) return answer(204);
    if (p === "/rest/v1/trainers") return answer(200, [{ email }]);
    const table = p.replace("/rest/v1/", ""), rows = get("__" + table); if (!rows) return p.startsWith("/rest/v1/rpc/") ? answer(404, { code: "PGRST202", message: "Could not find the function" }) : answer(200, []);
    const id = (u.searchParams.get("id") || "").replace(/^eq\\./, ""), hit = rows.filter((r) => !id || r.id === id);
    if (method === "PATCH") { const b = JSON.parse(init.body); for (const r of hit) { if (b.data) r.data = b.data; r.updated_at = new Date().toISOString(); } put("__" + table, rows); return answer(200, hit.map((r) => ({ updated_at: r.updated_at, data: r.data }))); }
    return answer(200, hit);
  };
  window.__seen = []; const look = () => { const v = [...document.querySelectorAll("section[id^=v]")].filter((x) => !x.hidden && x.getClientRects().length).map((x) => x.id).join("+"); if (v && window.__seen[window.__seen.length - 1] !== v) window.__seen.push(v); requestAnimationFrame(look); }; requestAnimationFrame(look);   /* what was on screen, frame by frame */
})();`;
if (PART === "closed") await runScene(async (p) => {
  const { ev, here, back } = tools(p); await p.evalJs(HELPERS);
  const until = async (js, ms = 8000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await p.evalJs(js)) return true; } catch (_) {} await sleep(60); } return false; };
  const start = async () => { await p.evalJs(`window.__old = 1; true`); await p.send("Page.reload"); await sleep(150); await until(`!window.__old && document.readyState === "complete" && !!window.__seen`, 20000); await p.evalJs(`(async () => { const m = await import("/app/main.js?v=${p.release}"); window.__i = m.internals(); return true; })()`); await p.evalJs(HELPERS); };
  const settled = () => until(`(() => { const g = window.__i.get(); return g.syncedOnce && !g.syncing; })()`);
  const note = (open, back = 0) => ev(`localStorage.setItem("fiala.push.saved", JSON.stringify({ ep: "https://web.push.apple.com/x", who: "coach@example.com", saved: true })); const c = await caches.open("fiala-meta"); await c.put("/push-open", new Response(JSON.stringify({ open: ${JSON.stringify(open)}, at: Date.now() - ${back} }))); return true;`);
  // Fiala closed, then started by the tap: the page about to go looks for no tap any more. One of its own looks (up to 4 s after its start) could come between the note and the reload and take
  // it (28 Dec 2026, a busy Mac: one red in the time zones' run; in a slowed browser the page going took it 24 ms before the new one began, which then knew of no tap); a look under way is let end first.
  const closed = async (open, back = 0) => { await ev(`fns.pushHooks.open = () => Promise.resolve(null); await (await caches.open("fiala-meta")).match("/push-open"); return true;`); await note(open, back); await start(); };
  const left = () => ev(`const c = await caches.open("fiala-meta"); return !!(await c.match("/push-open"));`), seen = () => ev(`return window.__seen.slice();`), out = {};
  // his account on the stand-in server, then a first launch: the device copy fills
  await ev(`const row = (x) => ({ id: x.id, data: x, updated_at: "2026-12-01T10:00:00.000Z" }); localStorage.setItem("__ft_clients", JSON.stringify(__people().map(row))); localStorage.setItem("__ft_trainings", JSON.stringify(__works().map(row))); return true;`);
  await start(); await settled(); out.first = await here();
  // closed on Tom's page; an alert tapped starts it: the workout is the first page he sees, Back is her Workouts tab, then the Clients page
  await ev(`fns.go({ name: "client", id: "c2" }); return true;`); await sleep(400); await closed(KINDS.done); await settled(); await sleep(150);
  out.done = [await seen(), await here(), await left(), await back(), await back()];
  // closed on a settings page: the note itself
  await ev(`$("settingsBtn").click(); return true;`); await sleep(300); out.closedOn = (await here()).page; await closed(KINDS.note); await settled(); await sleep(150); out.note = [await seen(), await here(), await back(), await back()];
  // the same page started again (he pulls it up a minute later): nothing moves him a second time
  await ev(`fns.go({ name: "clients" }); return true;`); await sleep(300); await start(); await settled(); await sleep(150); out.again = await here();
  // too old a tap (three minutes): it opens where it was closed
  await closed(KINDS.done, 180000); await settled(); await sleep(150); out.tooOld = [await here(), await left()];
  // a client's own alert, left on a phone that is the coach's now (a client's sign-in was on it before): the page it was closed on, the first drawn and the last
  await ev(`fns.go({ name: "client", id: "c2" }); return true;`); await sleep(400); out.notHis = []; for (const o of [{ k: "say", c: "c1", t: "t1", r: "a1", p: "p1" }, { k: "soon", c: "c1", t: "t1" }]) { await closed(o); await settled(); await sleep(150); out.notHis.push([await seen(), await here()]); } await ev(`fns.go({ name: "clients" }); return true;`); await sleep(300);
  // a workout this phone has not heard of yet: her page at once, the workout as the server's answer brings it
  const add = (id, x = "") => ev(`const rows = JSON.parse(localStorage.getItem("__ft_trainings")); const t = { ...__open("${id}", "New one", __day(0), [__row("n1", "1", "Bike")], { completedAt: __ago(1), completedBy: "client" }), ${x} }; rows.push({ id: "${id}", data: t, updated_at: new Date().toISOString() }); localStorage.setItem("__ft_trainings", JSON.stringify(rows)); return true;`);
  await add("t9"); await ev(`localStorage.setItem("__slow", "250"); return true;`); await closed({ k: "done", c: "c1", t: "t9" }); await settled(); await sleep(300); out.news = [await seen(), await here(), await ev(`return fns.inboxItems().some((x) => x.t.id === "t9");`)];
  // away, not closed: the note read as he comes back, also when the worker is a moment late; the server asked for what the alert is about
  const away = () => ev(`Object.defineProperty(document, "visibilityState", { configurable: true, get: () => window.__vis || "visible" }); window.__vis = "hidden"; document.dispatchEvent(new Event("visibilitychange")); return true;`), returns = () => ev(`window.__vis = "visible"; document.dispatchEvent(new Event("visibilitychange")); return true;`);
  await ev(`localStorage.removeItem("__slow"); fns.go({ name: "clients" }); return true;`); await sleep(300); await away(); await sleep(200); await note(KINDS.skip); await returns(); await sleep(500); out.away = [await here(), await left()];
  await ev(`fns.go({ name: "clients" }); return true;`); await sleep(300); await away(); await add("t10"); await returns(); await sleep(600); await note({ k: "done", c: "c1", t: "t10" }); await until(`window.__i.get().view.id === "t10"`, 5000); out.late = await here();
  // away, and the server in trouble for the first requests after the return (a lost line's the library asks again by itself, this it does not): asked again two seconds on
  await ev(`fns.go({ name: "clients" }); return true;`); await sleep(300); await away(); await add("t12"); await ev(`localStorage.setItem("__sick", "1"); return true;`); await note({ k: "done", c: "c1", t: "t12" }); await returns(); await sleep(900); out.lostFirst = [await here()]; await ev(`localStorage.removeItem("__sick"); return true;`); await until(`window.__i.get().view.id === "t12"`, 6000); out.lostFirst.push(await here());
  // closed on a template with unsaved changes: that page first, its bar asking; Discard goes on
  const TP = "00000000-0000-4000-8000-0000000000f1"; await ev(`const C = JSON.parse(localStorage.getItem("__ft_clients")), W = JSON.parse(localStorage.getItem("__ft_trainings")), row = (x) => ({ id: x.id, data: x, updated_at: new Date().toISOString() }); C.push(row({ id: "${TP}", name: "Templates", kind: "templates", notes: "", email: "", unit: "lb", createdAt: "2026-11-01T10:00:00.000Z" })); W.push(row({ id: "tp1", clientId: "${TP}", title: "My template", date: "", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [__row("z1", "1", "Bench Press")] })); localStorage.setItem("__ft_clients", JSON.stringify(C)); localStorage.setItem("__ft_trainings", JSON.stringify(W)); await fns.syncDownNow(); return true;`);
  await ev(`fns.go({ name: "training", id: "tp1" }); await __wait(400); const x = $("tTitle"); x.focus(); x.value = "My template 2"; x.dispatchEvent(new Event("input", { bubbles: true })); x.dispatchEvent(new Event("change", { bubbles: true })); x.blur(); await __wait(500); return true;`); out.overDraft = [await ev(`return !$("draftBar").hidden;`)]; await closed(KINDS.done); await settled(); await sleep(300);
  out.overDraft.push(await seen(), await here(), await ev(`return !$("draftBar").hidden;`)); await ev(`fns.discardDraft(); return true;`); await sleep(500); out.overDraft.push(await here()); await ev(`fns.go({ name: "clients" }); return true;`); await sleep(200);
  // no signal at the start: her page and what the phone holds; the new workout once the signal is back
  await add("t11"); await ev(`localStorage.setItem("__down", "1"); return true;`); await closed({ k: "done", c: "c1", t: "t11" }); await sleep(1200); out.noSignal = [await here()]; await ev(`localStorage.removeItem("__down"); return true;`); await until(`window.__i.get().view.id === "t11"`, 9000); out.noSignal.push(await here());
  // the sign-in library not there at all: what the phone holds
  await ev(`fns.go({ name: "clients" }); localStorage.setItem("__nolib", "1"); return true;`); await sleep(300); await closed(KINDS.skip); await sleep(900); out.noLib = [await here(), await back()]; await ev(`localStorage.removeItem("__nolib"); return true;`);
  // signed out: the sign-in page, and once he is in, what he tapped
  await ev(`localStorage.setItem("__out", "1"); localStorage.removeItem("sb-umurkxqswcjmubeucrzw-auth-token"); return true;`); await closed(KINDS.move); await until(`document.getElementById("vLogin").getClientRects().length > 0`); await sleep(300); out.login = [await here()];
  await ev(`$("loginEmail").value = "coach@example.com"; $("loginPassword").value = "made-up-pass-1"; $("loginBtn").click(); return true;`); await until(`window.__i.get().view.id === "t3"`); await sleep(300); out.login.push(await here());
  return out;
}, { height: 812, lib: true, init: SERVER });
