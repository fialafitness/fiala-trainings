// The app's pages, cards and menus with made-up people, each opened as a person opens it, in his view and in the clients' app: what names-shown-probe.mjs
// goes through (v415: an exercise reads with its capitals everywhere, and so does every button). A NEW PAGE, CARD OR MENU GOES IN HERE.
// What the workouts keep is as his clients' workouts have held it for months: the exercises' names, a package's and a skip's reason in small letters.
export const KEPT = ["Dumbbell bench press", "Back squat", "Cable face pull with rotation, to forehead", "Zebra walk with band", "Incline push-up", "Barbell bench press"];
export const OWN = "4-week plan";   // the app's own name for a package, as it is kept
const [DB, SQ, FP, ZW, IP, BB] = KEPT.map((n) => JSON.stringify(n));
// The world: today a workout not begun and one in progress, one planned, one missed, one skipped, two finished; a chat, a card note, a note of his own, a note kept
// from a deleted workout, two packages, two templates, a folder; an exercise of his own. His typed words (titles, notes) have their capitals, so a small letter on a button is the app's.
export const SEED = (client) => `
  const __wait = (ms) => window.__wait(ms * ((window.__tour && window.__tour.slow) || 1));   /* slow: a second look on a busy Mac waits longer */
  const i = window.__i, { fns, maps } = i, T0 = "00000000-0000-4000-8000-0000000000f1", TAP = { detail: 0, preventDefault() {}, stopPropagation() {} };
  const day = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return fns.localIso(d); }, at = (k, h = 10) => { const d = new Date(); d.setHours(h, 0, 0, 0); d.setDate(d.getDate() + k); return d.toISOString(); };
  const yes = (state) => ({ state, at: "2026-11-30T18:00:00.000Z", by: "client" });
  __seed({ client: ${client}, view: "client", c: { first: "Jane", last: "Smith", birthday: "1982-04-18", goalWeek: 3, goals: "Ski all day in March.", choices: { zone: yes("allow"), health: yes("agreed"), share: yes("allow") },
    health: { limits: "Left knee: no deep lunges.", emergency: "Sam Smith (310) 555-0137", doctor: "Dr. Priya Shah (310) 555-0110" }, plan: { id: "pa", name: "10 sessions", kind: "sessions", size: 10, startedOn: day(-40), adjust: 0, inPerson: true } } });
  maps.clients.set(T0, { id: T0, name: "Templates", kind: "templates", packages: [{ id: "pa", name: "10 sessions", kind: "sessions", size: 10, inPerson: true }, { id: "pb", name: "4-week plan", kind: "monthly", length: 4, unit: "weeks" }],
    folders: [{ id: "fa", name: "Strength", parent: null, kind: "folder", at: "2026-11-01T10:00:00.000Z" }, { id: "fb", name: "Week 1", parent: "fa", kind: "slide", at: "2026-11-01T10:01:00.000Z" }] });
  maps.clients.set("c2", { id: "c2", name: "Alex Moreno", first: "Alex", last: "Moreno", email: "alex@example.com", unit: "lb", notes: { log: [] }, plan: { id: "pb", name: "4-week plan", kind: "monthly", length: 4, unit: "weeks", startedOn: day(-26), until: day(2), adjust: 0 } });   /* two days left: a package reminder */
  maps.customNames.set("zebrawalkwithband", ${ZW}); fns.refreshNames();
  const R = (id, label, name, more = {}) => ({ id, label, name, sets: 3, reps: "8", rest: "90 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], ...more }), full = (w) => ({ weights: [w, w, w], repsDone: ["8", "8", "8"], setsDone: 3, done: true });
  const four = (m = {}) => [R("a", "1", ${DB}, { alts: [${IP}, "dumbbell bench press", ${BB}], note: "Elbows in, slow down.", ...(m.a || m.all || {}) }), R("b", "2a", ${SQ}, m.b || m.all || {}), R("c", "2b", ${FP}, m.c || m.all || {}), R("d", "3", ${ZW}, m.d || m.all || {})];
  const W = (id, title, date, rows, more = {}) => maps.trainings.set(id, { id, clientId: "c1", title, date, createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, inPerson: false, rows, ...more });
  W("t1", "Upper Body", day(0), four({ b: { tempo: "3010" }, c: { tempo: "slow and controlled" } }));
  W("going", "Full Body", day(0), four({ a: full("45"), b: { weights: ["95", "", ""], repsDone: ["8", "", ""], setsDone: 1 }, c: { weights: ["20", "", ""], repsDone: ["12", "", ""], setsDone: 1, done: true, earlyReason: "Short on time" } }), { startedAt: at(0, 8), touchedAt: at(0, 8) });
  W("plan", "Lower Body", day(2), four()); W("miss", "Pull Day", day(-3), four()); W("skip", "Push Day", day(-2), four(), { skippedAt: at(-2), skipReason: "No time" });
  W("late", "Leg Day", day(-4), four(), { skippedAt: at(-4), lateCancel: at(-4), skipReason: "Rest day", inPerson: true }); W("filed", "Core Day", day(-5), four(), { skippedAt: at(-3), missed: true, skipReason: "Short on time" });
  W("done", "Upper Body", day(-1), four({ a: { ...full("50"), posts: [{ id: "herpost0001", at: at(-1, 11), by: "client", text: "Felt my lower back round. Can you check?" }], answers: [{ id: "ans0000001", text: "Brace first.", at: at(-1, 12) }] }, b: { ...full("135"), clientNote: "Left knee sore.", clientNoteAt: at(-1, 11) }, c: { weights: ["20", "20", ""], repsDone: ["12", "12", ""], setsDone: 2, done: true, earlyReason: "Short on time" }, d: { done: true, earlyReason: "No time" } }), { completedAt: at(-1, 12), inPerson: true });
  W("first", "Upper Body", day(-9), four({ all: full("35") }), { completedAt: at(-9, 12) });
  const T = (id, title, more = {}) => maps.trainings.set(id, { id, clientId: T0, title, date: "", createdAt: "2026-11-02T10:00:00.000Z", rows: four(), ...more }); T("tp", "Upper Body A"); T("tq", "Lower Body A");
  maps.clients.set("c1", { ...maps.clients.get("c1"), notes: { log: [{ id: "note000001", at: at(-1, 13), text: "Loves mornings.", workout: { id: "done", title: "Upper Body", date: day(-1) }, ex: { id: "b", name: ${SQ} } }], kept: [{ id: "row/gone1/r1", at: at(-20, 11), by: "client", text: "Shoulder clicked.", exercise: ${FP}, workout: { id: "gone1", title: "Old Day", date: day(-20) } }] } });
  for (const id of ["settingsBtn", "catalogBtn", "dataBtn", "myExercises", "packagesBtn"]) document.getElementById(id).hidden = false;   /* a signed-in coach's */
  i.set({ renderedTraining: null, syncedOnce: true }); fns.render(); await __wait(350); for (const s of document.querySelectorAll(".pa-ask")) { const b = s.querySelector("button"); if (b) b.click(); } await __wait(200);
  const goTab = async (tab) => { i.set({ view: { name: "client", id: "c1" }, tab, renderedTraining: null }); fns.render(); window.scrollTo(0, 0); await __wait(200); };
  const goHome = async () => { i.set({ view: { name: "clients" }, renderedTraining: null }); fns.render(); await __wait(200); };
  const goWork = async (id) => { i.set({ view: { name: "training", id }, renderedTraining: null }); fns.render(); window.scrollTo(0, 0); await __wait(250); };
  const shut = async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(60); if (document.querySelector(".ro-block")) { document.getElementById("navDone").click(); await __wait(150); } for (let k = 0; k < 6; k++) { const up = [...document.querySelectorAll(".sheet-bg:not([hidden])")].filter((b) => b.getClientRects().length).at(-1); if (!up) break; document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await __wait(60); await __cardHome(); } if (fns.leaveSettings) { try { fns.leaveSettings(); } catch (_) {} } };
  const seen = (b) => b.getClientRects().length > 0, words = (b) => b.textContent.replace(/\\s+/g, " ").trim();
  const tap = async (what, ms = 250) => { const b = typeof what === "string" ? [...document.querySelectorAll(what)].find(seen) || document.querySelector(what) : what; if (!b) throw new Error("nothing to tap: " + what); b.click(); await __wait(ms); await __cardHome(); };
  const tapWords = async (sel, text, ms) => { const b = [...document.querySelectorAll(sel)].find((x) => seen(x) && words(x).toLowerCase().includes(text.toLowerCase())); if (!b) throw new Error("no “" + text + "” among " + sel); await tap(b, ms); };
  const type = async (sel, v) => { const f = [...document.querySelectorAll(sel)].find(seen); if (!f) throw new Error("no box " + sel); f.focus(); f.value = v; f.dispatchEvent(new Event("input", { bubbles: true })); await __wait(250); };
  const menuRow = async (id, label) => { const it = fns.moreItems(maps.trainings.get(id)).find((x) => x.label.toLowerCase() === label.toLowerCase()); if (!it) throw new Error("no menu row " + label); it.onPick({ isTrusted: true, detail: 1 }); await __wait(400); await __cardHome(); };
  window.__tour = { i, fns, maps, T0, TAP, day, at, goTab, goHome, goWork, shut, tap, tapWords, type, menuRow };`;
const P = [], both = (name, shows, open) => P.push({ name, who: ["coach", "client"], shows, open }), his = (name, shows, open) => P.push({ name, who: ["coach"], shows, open }), hers = (name, shows, open) => P.push({ name, who: ["client"], shows, open });
const N1 = "Dumbbell Bench Press", N2 = "Back Squat", N3 = "Cable Face Pull with Rotation", N4 = "Zebra Walk with Band";   // as each must read
// the client's three tabs and what they open
his("notifications", "Notifications", `await goHome(); fns.openInbox(); await __wait(350); await __cardHome();`);
both("workouts", "Pull Day", `await goTab("workouts");`);
both("workouts-month", "Week", `await goTab("workouts"); await tap("#calToggle");`);
both("history", "Push Day", `await goTab("workouts"); fns.showHistory(); await __wait(250);`);
both("progress", N1, `await goTab("profile");`);
both("workouts-count", "Workouts", `await goTab("profile"); await tap("#pgMonth");`);
both("look-up", N1, `await goTab("profile"); await type("#ovFind, #ovQ, #vClient .ov-pick input", "bench");`);
both("lift", N1, `await goTab("profile"); await tapWords("#vClient button[data-key]", "${N1}");`);
both("bests", N1, `await goTab("profile"); await tapWords("#vClient button", "All Bests");`);
both("bests-search", N4, `await goTab("profile"); await tapWords("#vClient button", "All Bests"); await type("#bestsFind", "zebra");`);
both("coaching", N1, `await goTab("notes");`);
both("notes", N2, `await goTab("notes"); await tap("#tileNotes"); if (!document.body.classList.contains("client")) await tap("#coachWith");`);
his("notes-own", N2, `await goTab("notes"); await tap("#tileNotes"); await tap("#coachOwn");`);
both("videos", "Videos", `await goTab("notes"); await tap("#tileVideos");`);
both("about", "Injuries and Limits", `await goTab("notes"); await tap("#tileGoals");`);
both("conversation", N1, `await goTab("notes"); await tap("#tileNotes"); if (!document.body.classList.contains("client")) await tap("#coachWith"); await tapWords("#vCoachNotes button.co-row", "${N1}", 500);`);
his("kept-note", N3, `await goTab("notes"); await tap("#tileNotes"); await tap("#coachWith"); await tapWords("#vCoachNotes button.co-row", "Shoulder clicked", 400);`);
his("own-note", N2, `await goTab("notes"); await tap("#tileNotes"); await tap("#coachOwn"); await tapWords("#vCoachNotes button.co-row", "Loves mornings", 400);`);
his("reminder", "4-Week Plan", `i.set({ view: { name: "client", id: "c2" }, tab: "notes", renderedTraining: null }); fns.render(); await __wait(250);`);
// a workout: each way it can stand, its menus, its cards
for (const [id, name] of [["t1", "workout"], ["going", "workout-going"], ["done", "workout-done"], ["miss", "workout-missed"], ["plan", "workout-planned"]]) both(name, N1, `await goWork("${id}");`);
both("workout-skipped", "Skipped · No Time", `await goWork("skip"); window.scrollTo(0, document.body.scrollHeight); await __wait(150);`);
both("workout-late", "Rest Day", `await goWork("late");`);
both("workout-filed", "Short on Time", `await goWork("filed");`);
both("resume", "Resume " + N3, `await goWork("going"); { const b = [...document.querySelectorAll("#rows .resume-one, #rows button")].find((x) => (x.getAttribute("aria-label") || "").startsWith("Resume ")); if (b) b.scrollIntoView({ block: "center" }); }`);
both("video", N1, `await goWork("t1"); await tap("#rows .vid-btn", 400);`);
both("workout-foot", N4, `await goWork("t1"); window.scrollTo(0, document.body.scrollHeight); await __wait(200);`);
both("workout-menu", "Reschedule", `await goWork("t1"); await tap("#tMore");`);
his("exercise-menu", "Edit Alternatives", `await goWork("t1"); await tap("#rows .more-btn, #rows .ex-menu, #rows [aria-label^='More']");`);
his("exercise-delete", N4, `await goWork("t1"); fns.askDelete ? 0 : 0; { const all = [...document.querySelectorAll("#rows .more-btn, #rows .ex-menu, #rows [aria-label^='More']")].filter((b) => b.getClientRects().length); await tap(all.at(-1)); await tapWords("button", "Delete Exercise", 400); }`);
both("swap-menu", "Incline Push-Up", `await goWork("t1"); { const b = [...document.querySelectorAll("#rows .alt-pop, #rows .name-pop, #rows button[aria-haspopup]")].find((x) => x.getClientRects().length && (x.classList.contains("alt-pop") || /press/i.test(x.textContent))); await tap(b); }`);
his("reorder", N1, `await goWork("t1"); await menuRow("t1", "Reorder");`);
both("preview", N1, `await goTab("workouts"); fns.openPreview("t1"); await __wait(350); await __cardHome();`);
both("preview-done", N1, `await goTab("workouts"); fns.openPreview("done"); await __wait(350); await __cardHome();`);
both("preview-missed", "Reschedule", `await goTab("workouts"); fns.openPreview("miss"); await __wait(350); await __cardHome();`);
both("preview-skipped", "Show in History", `await goTab("workouts"); fns.openPreview("skip"); await __wait(350); await __cardHome();`);
his("alternatives", "Incline Push-Up", `await goWork("t1"); fns.editAlts("t1", "a", false); await __wait(350); await __cardHome();`);
his("alternatives-add", "Zebra Walk with Band", `await goWork("t1"); fns.editAlts("t1", "b", false); await __wait(350); await __cardHome(); if (!document.querySelector("#altSheet .alt-field")) await tapWords("#altSheet button", "Add Alternative"); await type("#altSheet .alt-field", "zebra");`);
his("instructions", N1, `await goWork("t1"); fns.editNote("t1", "a", false); await __wait(350); await __cardHome();`);
both("note", N1, `await goWork("t1"); await tap("#rows .add-note", 450);`);
both("note-superset", N2, `await goWork("t1"); { const all = [...document.querySelectorAll("#rows .add-note")]; await tap(all[1], 450); }`);
both("note-chat", N1, `await goWork("done"); { const b = [...document.querySelectorAll("#rows .card-chev")][0]; if (b) await tap(b, 350); const n = [...document.querySelectorAll("#rows .add-note")].find((x) => x.getClientRects().length); await tap(n, 450); }`);
his("skip-superset", "Skip Superset", `await goWork("t1"); await tapWords("#rows .finish-early:not(.undo-set)", "Skip Superset");`);
both("finish-early", "Finish", `await goWork("going"); await tapWords("#rows .finish-early:not(.undo-set)", "Finish Early");`);
both("skip", "Skip Workout", `await goWork("t1"); fns.openSkip("t1"); await __wait(350); await __cardHome();`);
both("reschedule", "Reschedule", `await goWork("t1"); await menuRow("t1", "Reschedule");`);
his("copy-who", "This Client", `await goWork("t1"); await menuRow("t1", "Copy Workout");`);
his("copy-days", "Repeat", `await goWork("t1"); await menuRow("t1", "Copy Workout"); await tap("#pickList button", 450);`);
// what he alone has
his("clients", "Alex Moreno", `await goHome();`);
his("clients-menu", "Settings", `await goHome(); await tap("#tMore, #barMore");`);
his("new-client", "First Name", `await goHome(); fns.ncOpen(); await __wait(350); await __cardHome();`);
his("templates", "Upper Body A", `i.set({ view: { name: "client", id: T0 }, renderedTraining: null }); fns.render(); await __wait(250);`);
his("template", N1, `await goWork("tp");`);
his("template-menu", "Delete Template", `await goWork("tp"); await tap("#tMore");`);
his("template-move", "Strength", `await goWork("tp"); await menuRow("tp", "Move To");`);
his("add-exercise", "Dumbbell Bench Press", `await goWork("tq"); await tap("#addExBtn, #addRow", 500); { const f = [...document.querySelectorAll("#rows .name")].filter((x) => x.getClientRects().length).at(-1); f.focus(); f.value = "dumbbell bench press"; f.dispatchEvent(new Event("input", { bubbles: true })); await __wait(300); }`);
his("catalog", "Exercises", `await goHome(); await tap("#catalogBtn");`);
his("exercises", "Ab Wheel Rollout", `await goHome(); await tap("#catalogBtn"); await tap("#myExercises");`);
his("exercises-search", N4, `await goHome(); await tap("#catalogBtn"); await tap("#myExercises"); await type("#exSearch", "zebra");`);
his("exercise", N1, `fns.showExercise(${DB}, "dumbbellbenchpress"); await __wait(250);`);
his("exercise-own", N4, `fns.showExercise(${ZW}, "zebrawalkwithband"); await __wait(250);`);
his("packages", "10 Sessions", `await goHome(); fns.showPackages(); await __wait(250);`);
his("package", "10 Sessions", `fns.showPackages(); await __wait(150); fns.openPk("pa", TAP); await __wait(350); await __cardHome();`);
his("package-time", "4-Week Plan", `fns.showPackages(); await __wait(150); fns.openPk("pb", TAP); await __wait(350); await __cardHome();`);
his("package-delete", "10 Sessions", `fns.showPackages(); await __wait(150); fns.openPk("pa", TAP); await __wait(350); await __cardHome(); await tap("#pkDel", 400);`);
his("reminders", "Package Reminders", `fns.showPackages(); await __wait(150); fns.showRemind(); await __wait(250);`);
his("time-away", "Time Away", `maps.clients.get("c1").plan; i.set({ view: { name: "client", id: "c2" }, tab: "workouts", renderedTraining: null }); fns.render(); await __wait(200); fns.openAway("c2", TAP); await __wait(350); await __cardHome();`);
his("report", "Include Your Notes", `await goTab("profile"); fns.openReport(TAP); await __wait(350); await __cardHome();`);
his("data", "Back Up", `await goHome(); await tap("#dataBtn");`);
his("card", "Weights In", `await goTab("workouts"); fns.showClientCard(); await __wait(250);`);
for (const [id, name, shows] of [["cardPlanAccess", "card-plan", "Plan & Access"], ["cardPrivacy", "card-privacy", "Delete Health Details"], ["cardPersonal", "card-personal", "Date of Birth"], ["cardHealth", "card-health", "Health Details"], ["cardSafety", "card-safety", "Injuries and Limits"]]) his(name, shows, `await goTab("workouts"); fns.showClientCard(); await __wait(150); await tap("#${id}");`);
// the settings, the goal, what a client agrees to
both("goal", "Set Goal", `await goTab("profile"); fns.openGoal(TAP); await __wait(350); await __cardHome();`);
both("settings", "Units & Time", `await (document.body.classList.contains("client") ? goTab("workouts") : goHome()); fns.showSettings(); await __wait(250);`);
both("settings-units", "12-Hour", `fns.showSettings(); await __wait(150); fns.showUnitsTime(); await __wait(250);`);
his("settings-alerts", "Allow Notifications", `fns.showSettings(); await __wait(150); fns.showNotif(); await __wait(250);`);
hers("settings-privacy", "Share Time Zone with Coach", `await goTab("workouts"); fns.showSettings(); await __wait(150); await tap("#mePrivacy");`);
hers("settings-personal", "Date of Birth", `await goTab("workouts"); fns.showSettings(); await __wait(150); await tap("#mePersonal");`);
hers("health-question", "Agree", `await goTab("workouts"); { const c = maps.clients.get("c1"); c.choices = { zone: c.choices.zone }; } fns.showSettings(); await __wait(150); fns.askHealth(true); await __wait(450); await __cardHome();`);
// a message that comes in while the app is open: its banner
both("banner", N1, `await goTab("profile"); fns.bnNews(); { const r = maps.trainings.get("done").rows[0]; if (document.body.classList.contains("client")) r.answers = [...r.answers, { id: "ans000000" + (2 + r.answers.length), text: "One more thing.", at: new Date().toISOString() }]; else r.posts = [...r.posts, { id: "herpost00" + (10 + r.posts.length), at: new Date().toISOString(), by: "client", text: "And my wrist." }]; } fns.bnNews(); await __wait(700);`);
export const PAGES = P;
export const open = (page) => `(async () => { const __wait = (ms) => window.__wait(ms * (window.__tour.slow || 1)), { i, fns, maps, T0, TAP, day, at, goTab, goHome, goWork, shut, tap, tapWords, type, menuRow } = window.__tour; await shut(); ${page.open} return true; })()`;
// What shows on the page now: every element's own words, what its boxes hold, and what VoiceOver reads for it; controls: the words on what can be tapped, and the headings
export const LOOK = `(() => { const texts = [], controls = []; const shown = (e) => { if (!e.getClientRects().length) return false; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const s = getComputedStyle(n); if (s.visibility === "hidden" || s.opacity === "0" || n.inert) return false; } return true; };
  const where = (e) => { const s = []; for (let n = e; n && n !== document.body && s.length < 4; n = n.parentElement) s.unshift(n.tagName.toLowerCase() + (n.id ? "#" + n.id : typeof n.className === "string" && n.className.trim() ? "." + n.className.trim().split(/\\s+/)[0] : "")); return s.join(">"); }, tidy = (t) => String(t || "").replace(/\\s+/g, " ").trim();
  for (const e of document.body.querySelectorAll("*")) { if (e.closest("svg, script, style, template, datalist") || !shown(e)) continue; const own = tidy([...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join(" ")), box = /^(INPUT|TEXTAREA)$/.test(e.tagName) && !/^(checkbox|radio|file|password)$/.test(e.type) ? tidy(e.value) : "", pick = e.tagName === "SELECT" && e.selectedOptions[0] ? tidy(e.selectedOptions[0].textContent) : "";
    for (const t of [own, box, pick, tidy(e.getAttribute("aria-label")), tidy(e.getAttribute("title")), tidy(e.getAttribute("alt")), box ? "" : tidy(e.getAttribute("placeholder"))]) if (t) texts.push([where(e), t]);
    if (own && !e.closest(".ps-text") && e.closest("button, a, label, [role=button], [role^=menuitem], [role=tab], h1, h2, h3, legend, summary, .srow")) controls.push([where(e), own]); }
  return { texts, controls, page: tidy(document.body.innerText) }; })()`;
