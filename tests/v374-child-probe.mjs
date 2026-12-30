// v374, clients under 13 (his asks of 11 Dec 2026 and the approved pictures .claude/mockups/clients-top/Child-*.jpg): the real page in headless Chrome,
// made-up people. New Client with a date under 13 (a parent who is a client; someone else), the child's page waiting for a parent (no planning), the card's
// rows, Personal Details, Privacy, Agree on This Phone, a parent's Don't Allow, turning 13, a date entered later (asked first; Cancel; Choose), and the
// question in the parent's own app. The server is a stand-in that records the rules called (no Supabase library in this page).
import { runScene } from "./chrome-page.js";
await runScene(async (p) => p.evalJs(`(async () => {
  const i = window.__i, { fns, maps } = i, $ = (id) => document.getElementById(id), out = {}, T = (el) => (el ? el.textContent.replace(/\\s+/g, " ").trim() : null);
  const Y = new Date().getFullYear(), yearCol = (host) => host.querySelectorAll(".hd-wheel-li .hd-col")[2], key = async (col, k, n) => { for (let j = 0; j < n; j++) { col.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })); await __wait(25); } await __wait(350); };
  const ty = (el, t) => { el.value = t; el.dispatchEvent(new Event("input", { bubbles: true })); }, liShown = (id) => { const li = $(id).closest("li"); return !!li && !li.hidden && !!li.getClientRects().length; }, shown = (id) => !$(id).hidden && !!$(id).getClientRects().length;
  const calls = [], answers = {}, stub = { rpc: (name, args) => { calls.push({ name, args: JSON.parse(JSON.stringify(args)) }); const a = answers[name]; return Promise.resolve(typeof a === "function" ? a(args) : a || { data: null, error: null }); }, from: () => ({ select() { return this; }, eq() { return this; }, gt() { return this; }, in() { return this; }, order() { return this; }, range() { return this; }, limit() { return this; }, maybeSingle() { return this; }, update() { return this; }, upsert() { return this; }, insert() { return this; }, delete() { return this; }, then: (r) => r({ data: null, error: { message: "stand-in: no table here" } }) }), auth: { getSession: async () => ({ data: { session: null } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }, channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, storage: { from: () => ({ remove: async () => ({ data: [], error: null }), list: async () => ({ data: [], error: null }) }) } };
  const people = () => { maps.clients.set("c2", { id: "c2", name: "Alex Moreno", first: "Alex", last: "Moreno", email: "alex@example.com", phone: "+1 555 0101", unit: "lb", notes: { log: [] } }); maps.clients.set("c7", { id: "c7", name: "Teen Ten", first: "Teen", last: "Ten", email: "teen@example.com", unit: "lb", birthday: (Y - 15) + "-01-01", dobAt: "2026-12-10T10:00:00.000Z", notes: { log: [] } }); maps.clients.get("c1").first = "Jane"; maps.clients.get("c1").last = "Smith"; };   /* (round 1, A-14: a client under 18, never offered as a parent) */
  const closeAlerts = async () => { for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector(".pa-btns button:last-child"); if (b) b.click(); } await __wait(200); };
  /* A. New Client: Mia (9), Jane her parent, one of his clients */
  __seed({ view: "clients" }); people(); fns.render(); await __wait(150); fns.ncOpen(); await __wait(450);
  ty($("ncFirst"), "Mia"); ty($("ncLast"), "Smith"); $("ncDobRow").querySelector("button").click(); await __wait(200);
  await key(yearCol($("ncDobRow").parentElement), "ArrowDown", 21);
  $("ncDobRow").querySelector("button").click(); await __wait(200);   /* the wheel closed, as in the picture (since check round 15, O-1, Email and Phone go once it closes) */
  out.a1 = { phone: liShown("ncPhone"), email: liShown("ncEmail"), parent: shown("ncParentList"), val: T($("ncParentVal")), ok: !$("ncOk").disabled, foot: T($("ncFoot")), err: $("ncErr").hidden ? null : T($("ncErr")), dob: T($("ncDobRow").querySelector(".hd-val")) };
  $("ncParentRow").click(); await __wait(500);
  { const rows = [...$("pickList").querySelectorAll("button[data-id]")], r = $("pickList").getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + 10); out.a2 = { open: !$("pickSheet").hidden, title: T($("pickTitle")), rows: rows.map((b) => T(b.firstChild)), subs: rows.map((b) => T(b.querySelector(".sub"))), brand: rows[0] ? rows[0].classList.contains("brand-row") && getComputedStyle(rows[0].firstChild).color === __color("var(--brand-text)") : false, onTop: !!top && $("pickSheet").contains(top) }; }
  $("pickList").querySelector('button[data-id="c1"]').click(); await __wait(400);
  out.a3 = { val: T($("ncParentVal")), phone: liShown("ncPPhoneLi") ? T($("ncPPhoneVal")) : null, email: liShown("ncPEmailLi") ? T($("ncPEmailVal")) : null, typed: liShown("ncPNameLi"), ok: !$("ncOk").disabled, foot: T($("ncFoot")) };
  $("ncOk").click(); await __wait(500);
  const mia = [...maps.clients.values()].find((c) => c.name === "Mia Smith");
  out.a4 = mia ? { birthday: mia.birthday, dobAt: !!mia.dobAt, parent: mia.parent, email: mia.email === undefined, phone: mia.phone === undefined, kids: maps.clients.get("c1").kids, onPage: i.get().view.name === "client" && i.get().view.id === mia.id, dirty: maps.dirty.has("clients/" + mia.id) && maps.dirty.has("clients/c1") } : null;
  out.a5 = { card: shown("childCard"), title: T($("childCardTitle")), text: T($("childCardText")), btn: T($("childCardBtn")), gym: shown("gymBtn"), notesTab: !$("tabbar").querySelector('button[data-tab="notes"]').hidden, plusOff: $("addBtn").classList.contains("kid-off"), sub: T($("cSub")), dot: $("meDisc").classList.contains("needs"), chips: $("vClient").querySelectorAll(".day-ev").length };
  { const before = maps.trainings.size; $("newTraining").click(); await __wait(300); out.a6 = { made: maps.trainings.size - before, alert: T(document.querySelector(".pa-title")), text: T(document.querySelector(".pa-text")), view: i.get().view.name }; await closeAlerts(); }
  fns.openDatePicker({ clientId: mia.id, title: "Add Upper to Mia Smith", onPick: () => {} }); await __wait(300); out.a6b = { days: !$("datePick").hidden, alert: T(document.querySelector(".pa-title")) }; await closeAlerts();   /* (round 1, A-1) */
  $("meDisc").click(); await __wait(250);
  out.a7 = { health: liShown("cardHealth"), safety: liShown("cardSafety"), goals: liShown("cardGoals"), units: liShown("unitSeg"),   /* (v374, the match list: Weights in on the card in place of Units of Measure) */ plan: liShown("cardPlanAccess"), privacy: liShown("cardPrivacy"), personal: liShown("cardPersonal"), del: shown("delClient"), addPhoto: shown("cardPhotoEdit"), line: T($("cardEmailLine")) };
  $("cardPersonal").click(); await __wait(250);
  out.a8 = { email: liShown("cEmail"), phone: liShown("cPhone"), dob: liShown("cDobRow"), parent: shown("cParentList"), val: T($("cParentVal")), pphone: liShown("cPPhoneLi") ? T($("cPPhoneVal")) : null, pemail: liShown("cPEmailLi") ? T($("cPEmailVal")) : null, typed: liShown("cPNameLi"), foot: T($("cParentFoot")), teen: shown("cTeenFoot"), change: liShown("cParentChange") };
  ty($("cFirst"), "Mya"); $("cFirst").dispatchEvent(new Event("change", { bubbles: true })); await __wait(100); out.a8b = { first: ((maps.clients.get("c1").kids || [])[0] || {}).first || null }; ty($("cFirst"), "Mia"); $("cFirst").dispatchEvent(new Event("change", { bubbles: true })); await __wait(100);   /* a child renamed: the parent's app asks with the new name */
  $("cParentRow").click(); await __wait(400); { const onJane = i.get().view.name === "client" && i.get().view.id === "c1"; await fns.goBackNow(); await __wait(400); out.a8c = { onJane, back: i.get().view.id === mia.id && !$("vPersonal").hidden }; }   /* (round 1, A-9) */
  await fns.goBackNow(); await __wait(200); $("cardPrivacy").click(); await __wait(250);
  out.a9 = { list: shown("childPrivList"), val: T($("childPrivVal")), agree: liShown("childAgreeBtn"), choose: liShown("childChooseBtn"), del: shown("childDelBtn"), foot: T($("childPrivFoot")), consent: shown("cardPrivList"), intro: shown("privacyIntro") };
  /* B. Agree on This Phone: the same question, her name, Agree */
  i.set({ sb: stub }); answers.coach_child_agree = (a) => ({ data: { choices: { child: { state: a.p_answer === "agree" ? "agreed" : "declined", at: new Date().toISOString(), by: "parent", name: a.p_name, via: "coach" }, log: [] }, minor: null, minorUntil: null }, error: null });
  $("childAgreeBtn").click(); await __wait(500);
  { const s = document.querySelector(".hq-ask"), q = (sel) => (s ? T(s.querySelector(sel)) : null); out.b1 = s ? { title: q(".hq-title"), sub: q(".hq-sub"), kinds: [...s.querySelectorAll(".hq-kinds li")].map(T), texts: [...s.querySelectorAll(".hq-p")].map(T), policy: q(".hq-policy a"), href: s.querySelector(".hq-policy a").getAttribute("href"), field: s.querySelector(".hq-field") ? s.querySelector(".hq-field").placeholder : null, btns: [...s.querySelectorAll(".hq-btns button")].map(T), agreeOff: s.querySelectorAll(".hq-btns button")[1].disabled } : null;
    if (s) { ty(s.querySelector(".hq-field"), "Jane  Smith"); await __wait(400); s.querySelectorAll(".hq-btns button")[1].click(); await __wait(500); } }
  out.b2 = { call: calls.filter((c) => c.name === "coach_child_agree").map((c) => c.args), state: (mia && mia.choices && mia.choices.child && mia.choices.child.state) || null, val: T($("childPrivVal")), agree: liShown("childAgreeBtn"), foot: T($("childPrivFoot")) };
  await fns.goBackNow(); await __wait(200); await fns.goBackNow(); await __wait(250);
  out.b3 = { view: i.get().view.name, card: shown("childCard"), plusOff: $("addBtn").classList.contains("kid-off"), canPlan: fns.canPlan(mia) };
  { const before = maps.trainings.size; $("newTraining").click(); await __wait(300); out.b4 = { made: maps.trainings.size - before, view: i.get().view.name }; }
  { const t = maps.trainings.get(i.get().view.id); if (t) { t.rows = [{ id: "x1", label: "1", name: "Squat", sets: 3, reps: "10", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [] }]; fns.render(); await __wait(200); } $("tMore").click(); await __wait(300); out.b6 = { items: [...document.querySelectorAll("#whenPop .wopt")].map(T) }; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(200); }   /* (round 1, A-19) */
  i.set({ sb: null });
  /* after a waiting child's page, the Templates page's own + is never left dimmed */
  { const kid = [...maps.clients.values()].find((c) => c.name === "Mia Smith"); kid.choices = {}; i.set({ view: { name: "client", id: kid.id } }); fns.render(); await __wait(200); const off0 = $("addBtn").classList.contains("kid-off"); const TID = "00000000-0000-4000-8000-0000000000f1"; if (!maps.clients.has(TID)) maps.clients.set(TID, { id: TID, name: "Templates", kind: "templates", unit: "lb", notes: "", email: "" }); i.set({ view: { name: "client", id: TID } }); fns.render(); await __wait(200); out.b5 = { childOff: off0, tplOff: $("addBtn").classList.contains("kid-off"), card: !$("childCard").hidden }; }
  /* C. someone else: Leo (8), his dad Chris, who isn't a client */
  __seed({ view: "clients" }); people(); fns.render(); await __wait(150); fns.ncOpen(); await __wait(450);
  ty($("ncFirst"), "Leo"); ty($("ncLast"), "Lee"); $("ncDobRow").querySelector("button").click(); await __wait(200); await key(yearCol($("ncDobRow").parentElement), "ArrowDown", 22); $("ncDobRow").querySelector("button").click(); await __wait(200);
  $("ncParentRow").click(); await __wait(500); $("pickList").querySelector("button[data-id]").click(); await __wait(400);
  out.c1 = { val: T($("ncParentVal")), typed: ["ncPNameLi", "ncPPhoneIn", "ncPEmailIn"].map(liShown), clientRows: liShown("ncPPhoneLi"), ok: !$("ncOk").disabled, focus: document.activeElement === $("ncPName") };
  ty($("ncPName"), "Chris Lee"); ty($("ncPPhone"), "+1 555 0142"); ty($("ncPEmail"), "chris@"); await __wait(100);
  out.c2 = { ok: !$("ncOk").disabled, foot: T($("ncFoot")) }; $("ncOk").click(); await __wait(300);
  out.c3 = { err: $("ncErr").hidden ? null : T($("ncErr")), open: !$("ncSheet").hidden };
  ty($("ncPEmail"), "Chris@Example.com"); await __wait(100); $("ncOk").click(); await __wait(500);
  const leo = [...maps.clients.values()].find((c) => c.name === "Leo Lee");
  out.c4 = leo ? { parent: leo.parent, email: leo.email === undefined, phone: leo.phone === undefined } : null;
  out.c5 = { title: T($("childCardTitle")), text: T($("childCardText")), msg: $("barMsg").hidden ? null : $("barMsg").getAttribute("href"), label: T($("barMsgText")) };
  $("meDisc").click(); await __wait(250); $("cardPersonal").click(); await __wait(250);
  out.c6 = { val: T($("cParentVal")), name: $("cPName").value, phone: $("cPPhone").value, email: $("cPEmail").value, typed: ["cPNameLi", "cPPhoneIn", "cPEmailIn"].map(liShown), foot: T($("cParentFoot")) };
  ty($("cPPhone"), "+1 555 0199"); ty($("cPName"), ""); await __wait(100);
  out.c7 = { parent: leo && maps.clients.get(leo.id).parent, dirty: !!leo && maps.dirty.has("clients/" + leo.id) };
  await fns.goBackNow(); await __wait(150); await fns.goBackNow(); await __wait(150);
  /* D. a parent's Don't Allow: Delete Client */
  __seed({ view: "client", c: { name: "Ava Smith", first: "Ava", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 6) + "-05-02", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c2" }, choices: { child: { state: "declined", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Alex Moreno", via: "app" } } } }); people(); fns.render(); await __wait(250);
  out.d1 = { card: shown("childCard"), title: T($("childCardTitle")), text: T($("childCardText")), btn: T($("childCardBtn")), red: $("childCardBtn").classList.contains("danger"), val: fns.childWords(maps.clients.get("c1")).val };
  $("childCardBtn").click(); await __wait(400);
  out.d2 = { card: !$("vClientCard").hidden, up: shown("askSheet"), title: T($("askTitle")), yes: T($("askYes")) }; $("askNo").click();
  await __wait(200); i.set({ view: { name: "client", id: "c2" } }); fns.render(); await __wait(200); $("meDisc").click(); await __wait(300); $("delClient").click(); await __wait(200); out.d3 = { words: T($("askText")) }; $("askNo").click(); await __wait(100); await fns.goBackNow(); await __wait(200);   /* (round 1, A-17) */
  /* E. turning 13: the normal card, her own sign-in email offered */
  __seed({ view: "client", c: { name: "Mia Smith", first: "Mia", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 13) + "-01-01", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c2" }, choices: { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Alex Moreno", via: "app" } } } }); people(); fns.render(); await __wait(250);
  out.e1 = { card: shown("childCard"), gym: shown("gymBtn"), notesTab: !$("tabbar").querySelector('button[data-tab="notes"]').hidden };
  $("meDisc").click(); await __wait(250); out.e2 = { health: liShown("cardHealth"), goals: liShown("cardGoals") }; $("cardPersonal").click(); await __wait(250);
  out.e3 = { email: liShown("cEmail"), phone: liShown("cPhone"), teen: shown("cTeenFoot") ? T($("cTeenFoot")) : null, parent: shown("cParentList"), val: T($("cParentVal")), foot: shown("cParentFoot"), change: liShown("cParentChange") };
  await fns.goBackNow(); await __wait(150); await fns.goBackNow(); await __wait(150);
  /* F. a date entered later says under 13: asked first; Cancel keeps the date; Choose makes her a child on the server (coach_make_child) */
  __seed({ view: "client", rows: [{ id: "a", label: "1", name: "Squat", logSeq: 3, setsDone: 2, weights: [50, 50], repsDone: [10, 10] }], t: { date: "2026-11-30", completedAt: "2026-11-30T18:00:00.000Z", completedBy: "client" }, c: { name: "Lia Smith", first: "Lia", last: "Smith", birthday: "1990-12-10", dobAt: "2026-12-10T10:00:00.000Z", photo: "v1" } }); people(); fns.render(); await __wait(200);
  $("meDisc").click(); await __wait(250); $("cardPersonal").click(); await __wait(250); $("cDobRow").querySelector("button").click(); await __wait(250);
  await key(yearCol($("vPersonal")), "ArrowDown", Y - 1990 - 9);
  out.f1 = { title: T(document.querySelector("#askSheet:not([hidden]) h3")) || T($("askTitle")), yes: T($("askYes")), shown: !$("askSheet").hidden, birthday: maps.clients.get("c1").birthday, wheel: !!$("vPersonal").querySelector(".hd-wheel-li"), row: T($("cDobRow").querySelector(".hd-val")), text: T($("askText")) };   /* (the wheel stays open under the question: a stop reported twice asked twice, and the first's Cancel shut it) */
  $("askNo").click(); await __wait(400);
  out.f2 = { birthday: maps.clients.get("c1").birthday, wheel: !!$("vPersonal").querySelector(".hd-wheel-li"), row: T($("cDobRow").querySelector(".hd-val")), email: maps.clients.get("c1").email };
  i.set({ sb: stub }); answers.coach_make_child = (a) => ({ data: { data: { id: "c1", name: "Lia Smith", first: "Lia", last: "Smith", birthday: a.p_birthday, dobAt: "2026-12-11T12:00:00.000Z", parent: a.p_parent, unit: "lb", notes: { log: [] }, choices: { log: [] } }, signIn: "deleted" }, error: null });
  $("cDobRow").querySelector("button").click(); await __wait(250); await key(yearCol($("vPersonal")), "ArrowDown", Y - 1990 - 9);
  $("askYes").click(); await __wait(500);
  out.f3 = { pick: !$("pickSheet").hidden, rows: [...$("pickList").querySelectorAll("button[data-id]")].map((b) => T(b.firstChild)) };
  $("pickList").querySelector('button[data-id="c2"]').click(); await __wait(700);
  const lia = maps.clients.get("c1");
  out.f4 = { call: calls.filter((c) => c.name === "coach_make_child").map((c) => c.args), email: lia.email === undefined, photo: lia.photo === undefined, parent: lia.parent, kids: maps.clients.get("c2").kids, wheel: !!$("vPersonal").querySelector(".hd-wheel-li"), parentList: shown("cParentList"), val: T($("cParentVal")), emailRow: liShown("cEmail") };
  /* his pick B: what she logged in her own app is kept (her set, her finish), and the question names it: in Alex's app (kids[].logged) and on the coach's phone */
  { const t = maps.trainings.get("t1"); out.f5 = { set: t.rows[0].setsDone, finished: !!t.completedAt, logged: fns.kidLogged(lia), kid: (maps.clients.get("c2").kids || [])[0] || null }; }
  await fns.goBackNow(); await __wait(200); $("cardPrivacy").click(); await __wait(300); answers.coach_child_agree = null; $("childAgreeBtn").click(); await __wait(600);
  { const s = document.querySelector(".hq-ask"); out.f6 = s ? { sub: T(s.querySelector(".hq-sub")), kinds: [...s.querySelectorAll(".hq-kinds li")].map(T) } : null; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); await __wait(300); }
  i.set({ sb: null }); await fns.goBackNow(); await __wait(150); await fns.goBackNow(); await __wait(150);
  /* G. a waiting child's workout stays shut (the Today circles, Notifications, History open it with go) */
  __seed({ view: "client", c: { name: "Kim Smith", first: "Kim", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 10) + "-01-01", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "c2" } } }); people(); fns.render(); await __wait(200);
  out.g1 = { chips: $("vClient").querySelectorAll(".day-ev").length, canPlan: fns.canPlan(maps.clients.get("c1")) }; fns.go({ name: "training", id: "t1" }); await __wait(300);
  out.g2 = { view: i.get().view.name, alert: T(document.querySelector(".pa-title")) }; await closeAlerts();
  await __wait(1600); out.g3 = { opened: fns.openPreview("t1"), sheet: !$("pvSheet").hidden, alert: T(document.querySelector(".pa-title")) }; await closeAlerts();
  await __wait(1600); { const kim = maps.clients.get("c1"); out.g4 = { today: fns.todayOf(kim, fns.today()), news: fns.clientNews(kim) }; }
  { const kim = maps.clients.get("c1"); kim.plan = { id: "pk1", kind: "sessions", name: "10 sessions", size: 10, startedOn: fns.today() }; fns.render(); await __wait(200); out.g7 = { planCard: !$("planCard").hidden }; kim.choices = { child: { state: "agreed", at: "2026-12-11T10:00:00.000Z", by: "parent", name: "Alex Moreno", via: "app" } }; fns.render(); await __wait(200); out.g7.agreed = !$("planCard").hidden; delete kim.choices; delete kim.plan; fns.render(); await __wait(150); }   /* the sessions card: only once a parent agrees */
  $("tabbar").querySelector('button[data-tab="profile"]').click(); await __wait(300); out.g5 = { overview: !$("overview").hidden, tab: i.get().tab };
  fns.openReport(); await __wait(300); out.g6 = { report: !$("repSheet").hidden, alert: T(document.querySelector(".pa-title")) }; await closeAlerts(); $("tabbar").querySelector('button[data-tab="workouts"]').click(); await __wait(200);   /* (the preview sheet too: the Today circles and the calendar's chips open it) */
  /* (round 1, A-17) a child whose parent's record was deleted: no conversion question as the page opens; the card asks to choose another */
  __seed({ view: "client", c: { name: "Zed Smith", first: "Zed", last: "Smith", email: undefined, phone: undefined, birthday: (Y - 8) + "-01-01", dobAt: "2026-12-11T10:00:00.000Z", parent: { id: "nobody" } } }); people(); fns.render(); await __wait(1200);
  out.g8 = { ask: !$("askSheet").hidden, title: T($("childCardTitle")), btn: T($("childCardBtn")) };
  /* H. the parent's own app: once per child, her name, Agree (client_set_child, queued as her answers) */
  __seed({ client: true, view: "client", c: { first: "Jane", last: "Smith", kids: [{ id: "k9", first: "Mia" }], choices: { zone: { state: "deny", at: "2026-11-25T10:00:00.000Z", by: "client" }, health: { state: "declined", at: "2026-11-25T10:00:00.000Z", by: "client" } } } }); await __wait(150);
  fns.resetAsked(); i.set({ sb: stub }); answers.client_set_child = { data: "ok", error: null }; fns.render(); await __wait(200); fns.maybeAsk(); await __wait(1600);
  { const s = document.querySelector(".hq-ask"), q = (sel) => (s ? T(s.querySelector(sel)) : null); out.h1 = s ? { title: q(".hq-title"), sub: q(".hq-sub"), kinds: [...s.querySelectorAll(".hq-kinds li")].map(T), policy: q(".hq-policy a"), href: s.querySelector(".hq-policy a").getAttribute("href"), field: s.querySelector(".hq-field").value } : null;
    if (s) { ty(s.querySelector(".hq-field"), "Jane Smith"); await __wait(400); s.querySelectorAll(".hq-btns button")[1].click(); await __wait(1500); } }
  { const c = maps.clients.get("c1"), q = maps.pendingChoices.get("c1"); out.h2 = { kid: (c.choices && c.choices.kids && c.choices.kids.k9) || null, sent: calls.filter((x) => x.name === "client_set_child").map((x) => ({ ...x.args, p_id: typeof x.args.p_id, p_age: typeof x.args.p_age })), queued: !!q && q.has("kid:k9") }; }
  fns.maybeAsk(); await __wait(1500); out.h3 = { again: !!document.querySelector(".hq-ask") };
  /* her Not now: nothing kept, asked again at the next open */
  __seed({ client: true, view: "client", c: { first: "Jane", last: "Smith", kids: [{ id: "k8", first: "Ava" }], choices: { zone: { state: "deny", at: "2026-11-25T10:00:00.000Z", by: "client" }, health: { state: "declined", at: "2026-11-25T10:00:00.000Z", by: "client" } } } }); await __wait(150);
  fns.resetAsked(); i.set({ sb: stub }); fns.render(); await __wait(200); fns.maybeAsk(); await __wait(1600);
  { const s = document.querySelector(".hq-ask"); out.h4 = { asked: !!s && T(s.querySelector(".hq-title")) }; if (s) { s.querySelector(".hq-x").click(); await __wait(400); } }
  { const c = maps.clients.get("c1"), q = maps.pendingChoices.get("c1"); out.h5 = { kid: (c.choices && c.choices.kids) || null, queued: !!q && q.size > 0 }; }
  fns.maybeAsk(); await __wait(1500); out.h6 = { again: !!document.querySelector(".hq-ask") };
  fns.resetAsked(); fns.maybeAsk(); await __wait(1600); out.h7 = { nextOpen: !!document.querySelector(".hq-ask") }; for (const s of document.querySelectorAll(".hq-ask")) { const x = s.querySelector(".hq-x"); if (x) x.click(); } await __wait(300);
  __seed({ client: true, view: "client", c: { first: "Jane", last: "Smith", paused: true, kids: [{ id: "k7", first: "Kit" }], choices: { zone: { state: "deny", at: "2026-11-25T10:00:00.000Z", by: "client" }, health: { state: "declined", at: "2026-11-25T10:00:00.000Z", by: "client" } } } }); await __wait(150);
  fns.resetAsked(); i.set({ sb: stub }); fns.render(); await __wait(200); fns.maybeAsk(); await __wait(1600); { const s = document.querySelector(".hq-ask"); out.h8 = { asked: !!s && T(s.querySelector(".hq-title")) }; if (s) { s.querySelector(".hq-x").click(); await __wait(300); } }   /* (round 1, A-16) */
  i.set({ sb: null });
  out.errors = window.__errs || [];
  return out;
})()`), { width: 402, height: 874 });
