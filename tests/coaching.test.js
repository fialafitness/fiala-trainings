// v335, the owner's picks (2 Dec 2026, after the pictures Mockups-1, With-Alex-Only-you, Client-card-Apple-style, Goals-page, Goals-shared-Coaching-tidy,
// Coaching-one-switch, Coaching-filter, Filter-right-of-message): the Notes tab is called Coaching, with one switch at its top, "With <first> | Only you" (his
// pick A). Goals are shared (his words: "the clients should see the goals as well ... and should be able to change the goals"): workouts a week and goals in
// words, one page reached from the client's card, from Coaching and from the client's own Settings; the client's phone sends them through client_set_goal
// (client-goals.sql). The lists are Apple's Notes, a note of his own opens on a page of its own (the + writes one), Photos' filter sits in the bar right of
// the message button on the client's side, and the client's card is laid out as Fitness's Account ("personal details -> that opens name email etc").
// The tab plays in coaching-probe.mjs (the real app/main.js, card-sets-probe.mjs's stand-ins); the send path with the fake server, in this process.
import path from "node:path";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { packNotes, mergeNotes, noteEntries } from "../app/notes.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const r = JSON.parse(execFileSync(process.execPath, [path.join(here, "coaching-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
const html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8");
const sql = fs.readFileSync(path.join(here, "..", "supabase", "client-goals.sql"), "utf8");
const access = fs.readFileSync(path.join(here, "..", "supabase", "client-access.sql"), "utf8");

test("the client's side: Goals first (shared), then the notes on the cards as Notes' rows with whose words; his own side: his notes alone, the + writes one", () => {
  assert.deepStrictEqual([r.withSide.side, r.withSide.heads, r.withSide.goals, r.withSide.filter], ["with", ["Goals", "Today"], ["Workouts a Week = 3", "Deadlift 2x bodyweight by summer", "Run a 5K"], true]);
  assert.ok(/^Back squat · Legs \| \d{1,2}:\d{2}\s?[AP]MFelt my lower back round\. \| Alex$/.test(r.withSide.rows[0]), "the exercise and the workout, the time and the words, by Alex: " + r.withSide.rows[0]);
  assert.deepStrictEqual([r.ownSide.side, r.ownSide.heads, r.ownSide.goals, r.ownSide.filter, r.ownSide.plus], ["own", ["Previous 7 Days", "Previous 30 Days"], 0, false, "New note"]);
  assert.ok(r.ownSide.rows[0].startsWith("Knee feels better | ") && r.ownSide.rows[0].endsWith("Full depth on goblet squats, no pain."), "a note's first short sentence is its title: " + r.ownSide.rows[0]);
  assert.ok(r.ownSide.rows[1].startsWith("Left knee sore on deep lunges | ") && r.ownSide.rows[1].endsWith("No additional text"), "a title alone, as Notes says it: " + r.ownSide.rows[1]);
});

test("the filter (Photos'): All Items, Notes, Videos with a tick; on, the button shows the kind and the list only it; forgotten once Coaching is left", () => {
  assert.deepStrictEqual(r.menu, { title: "Filter:", rows: ["All Items ✓", "Notes", "Videos"] });
  assert.deepStrictEqual(r.notesOnly, { on: true, label: "Filter: Notes", count: "1 Note", goals: 0, rows: 1 });
  assert.deepStrictEqual(r.videosOnly, { count: "No videos yet", rows: 0, empty: true }, "form videos come in a later step");
  assert.deepStrictEqual(r.forgotten, { on: false, goals: true });
});

test("Goals from Coaching's Edit: the words saved as typed, Fitness's goal sheet 1 to 7, Remove Goal; Back to the client's side of Coaching", () => {
  assert.deepStrictEqual(r.goalsPage, { up: ["vGoals"], intro: "Alex sees these too, on their Settings and Progress, and can change them.", week: "Not set", back: "Back" });
  assert.deepStrictEqual(r.goalsTyped, { goals: "Squat 100 kg\nRun a 5K", dirty: true });
  assert.deepStrictEqual(r.goalOpen, { up: true, num: "3", unit: "Workouts a week", off: false, intro: "How many times a week Alex wants to train. Their Progress counts toward it." });
  assert.deepStrictEqual(r.goalMax, { num: "7", plusOff: true });
  assert.deepStrictEqual(r.goalMin, { num: "1", unit: "Workout a week", minusOff: true });
  assert.deepStrictEqual(r.goalSet, { up: false, goalWeek: 3, week: "3" });
  assert.deepStrictEqual(r.goalOff, { goalWeek: null, week: "Not set" });
  assert.deepStrictEqual(r.backToCoaching, { up: [], tab: "notes", side: "with", goals: ["Workouts a Week = Not set", "Squat 100 kg", "Run a 5K"] });
});

test("the client's card as Fitness's Account: the email under the name, rows with their values, each row its own page, Back to the card", () => {
  assert.deepStrictEqual(r.card, { up: ["vClientCard"], name: "Alex Moreno", email: "alex@example.com", goals: "4 a week", units: "kg", plan: "None", line: "Waiting for Alex to agree in the app." });
  for (const [row, page] of [["cardPersonal", "vPersonal"], ["cardUnits", "vUnits"], ["cardPlanAccess", "vPlanAccess"], ["cardPrivacy", "vPrivacy"], ["cardGoals", "vGoals"]]) assert.deepStrictEqual(r.cardPages[row], { up: [page], back: "Alex Moreno", after: ["vClientCard"] }, row);
  assert.deepStrictEqual(r.privacy, { intro: "Alex\u2019s choices about health details and their time zone.", note: "Waiting for Alex to agree in the app." });
  assert.deepStrictEqual([r.planPage.foot, r.paused], ["Paused: Alex sees no workouts until you switch it back.", "Paused"]);
});

test("the client's own app: Goals in Settings, the same page, theirs to change; both fields wait on the phone for client_set_goal", () => {
  assert.strictEqual(r.meGoals, "3 a week");
  assert.deepStrictEqual(r.clientGoals, { up: ["vGoals"], intro: "Your coach sees these and can change them too.", week: "3", back: "Settings" });
  assert.strictEqual(r.clientSheet, "How many times a week you want to train. Your Progress counts toward it.");
  assert.deepStrictEqual(r.clientQueued, { goals: "Run a 5K", goalWeek: 4, queue: ["goalWeek", "goals"] });
});

test("a note of his own on its own page: the + opens it with the keyboard, Back keeps it, opened it changes as typed, emptied it goes, Delete Note asks", () => {
  assert.deepStrictEqual(r.newNote, { up: ["vNote"], focus: true, done: true, del: false });
  assert.deepStrictEqual(r.draft, { notes: 2 }, "nothing saved while it is written");
  assert.deepStrictEqual([r.kept.up, r.kept.count, r.kept.text], [[], 3, "Shoulder better.\nKeep pressing light."]);
  assert.ok(/^Shoulder better\. \| \d{1,2}:\d{2}\s?[AP]MKeep pressing light\.$/.test(r.kept.rows[0]), "the newest first, its first line its title: " + r.kept.rows[0]);
  assert.deepStrictEqual(r.opened, { up: ["vNote"], box: "Shoulder better.\nKeep pressing light.", del: true, date: true });
  assert.ok(r.edited.includes("Shoulder fine now."), "changed as he types");
  assert.deepStrictEqual(r.emptied, { count: 2, deleted: 1 }, "an empty note goes, as Notes drops one, and the merge keeps it gone");
  assert.deepStrictEqual([r.deleted.count, r.deleted.up], [1, []]);
  assert.deepStrictEqual(r.doneKeeps, { count: 2, up: ["vNote"], del: true }, "Done keeps it and the page stays");
  assert.deepStrictEqual(r.rejected, []);
  assert.deepStrictEqual(r.legacy, { typed: ["Bad left knee, no lunges"], count: 1, newId: true }, "the old single note (a string): every keystroke kept on one note (the check round's F2)");
  assert.deepStrictEqual(r.goneElsewhere, { up: [], count: 1 }, "deleted on the other device while open here: the page closes, nothing kept as a new note (F5)");
  assert.strictEqual(r.legacyDate, "", "the old single note has no date: none shown, never today's (check round 2)");
  assert.deepStrictEqual(r.delAfterSync, { count: 1, up: [] }, "Delete Note after a sync replaced the record under its question: the note still goes (check round 2)");
  assert.deepStrictEqual(r.delKeepsDraft, { texts: ["Left knee sore on deep lunges"], draft: "Old draft from the box" }, "Delete Note never makes a waiting draft a note (check round 3)");
  assert.deepStrictEqual(r.legacyFollowed, { up: ["vNote"], box: "Bad left knee - no lunges" }, "the old single note given an id on the other device: the page follows it (check round 3)");
  assert.deepStrictEqual(r.afterEmptied, ["Hip flexor tight today", "Left knee sore on deep lunges"], "a note emptied and gone on Done: the words typed next are a note of their own (check round 4)");
  assert.deepStrictEqual(r.focusedTakesNewer, { box: "Knee feels better. Full depth on goblet squats, no pain. Add box jumps.", stored: "Knee feels better. Full depth on goblet squats, no pain. Add box jumps.!" }, "the cursor in the box, nothing typed: the other device's newer words come in, never written back over (check round 4)");
});

test("Progress counts toward the weekly goal, for the coach and in the client's app; without one, as before", () => {
  assert.deepStrictEqual([r.progress.n, r.progress.unit, r.progress.foot], ["1 of 3", "workouts", "Goal: <b>3 a week</b>. 2 more to go."]);
  assert.ok(r.progress.label.startsWith("This week, 1 of 3 workouts.") && r.progress.label.endsWith("Goal: 3 a week"), "VoiceOver hears the goal: " + r.progress.label);
  assert.strictEqual(r.reached, "Goal: <b>2 a week</b>. Reached.");
  assert.deepStrictEqual(r.clientProgress, { n: "1 of 3", foot: "Goal: <b>3 a week</b>. 2 more to go." });
  assert.deepStrictEqual(r.noGoal, { n: "1 of 2" }, "no goal: the workouts planned this week, as before");
});

test("a note changed on one device and not the other: the change stands; one changed on both keeps this device's", () => {
  const base = packNotes([{ id: "a", at: "2026-12-01T10:00:00Z", text: "x" }, { id: "b", at: "2026-12-01T11:00:00Z", text: "y" }]);
  const mine = packNotes([{ id: "a", at: "2026-12-01T10:00:00Z", text: "x" }, { id: "b", at: "2026-12-01T11:00:00Z", text: "y mine" }]);
  const theirs = packNotes([{ id: "a", at: "2026-12-01T10:00:00Z", text: "x theirs" }, { id: "b", at: "2026-12-01T11:00:00Z", text: "y theirs" }]);
  assert.deepStrictEqual(noteEntries({ notes: mergeNotes(mine, theirs, new Set(), base) }).map((n) => n.text), ["x theirs", "y mine"]);
  assert.strictEqual(mergeNotes(mine, mine, new Set(), base), mine, "nothing new: the same object");
  assert.deepStrictEqual(noteEntries({ notes: mergeNotes(mine, theirs, new Set(), null) }).map((n) => n.text), ["x", "y mine"], "no copy read: ours stand, as before");
  const old1 = "Bad left knee", theirs1 = { log: [{ id: "X1", at: null, text: "Bad left knee - no lunges" }] };
  assert.deepStrictEqual(noteEntries({ notes: mergeNotes(old1, theirs1, new Set(), old1) }).map((n) => n.text), ["Bad left knee - no lunges"], "the old single note given an id (and words) on the other device: theirs stands, never a second note (check round 3)");
  assert.deepStrictEqual(noteEntries({ notes: mergeNotes("Bad left knee, sore", theirs1, new Set(), old1) }).map((n) => n.text), ["Bad left knee, sore", "Bad left knee - no lunges"], "changed on both: both kept, as before");
});

// the send path, with the fake server
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const clientOn = (sb, extra) => { app.reset(); fns.leaveSettings(); app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "client", id: "c1" } }); maps.clients.set("c1", { id: "c1", name: "Jane Doe", unit: "lb", ...(extra || {}) }); };

test("the client's goals go through client_set_goal, one field per call, with no health agreement needed; the rest still through client_set_profile", async () => {
  const sb = makeSupabase(); const got = []; sb.rpcs.client_set_goal = async (a) => { got.push(a); return null; }; sb.rpcs.client_set_profile = async () => null; clientOn(sb);
  fns.setProfile("c1", "goalWeek", 4); fns.setProfile("c1", "goals", "Run a 5K"); fns.setProfile("c1", "unit", "kg"); await settle();
  assert.deepStrictEqual(got, [{ p_client: "c1", p_key: "goalWeek", p_value: 4 }, { p_client: "c1", p_key: "goals", p_value: "Run a 5K" }], "no agreement on record: the goals go anyway");
  assert.deepStrictEqual(sb.log.filter((l) => l.rpc === "client_set_profile").map((l) => l.args.p_key), ["unit"]);
  assert.strictEqual(maps.pendingProfile.has("c1"), false, "nothing left waiting");
  fns.setProfile("c1", "goals", null); await settle(); assert.deepStrictEqual(got.at(-1), { p_client: "c1", p_key: "goals", p_value: null }, "cleared: null takes it away");
});

test("before client-goals.sql is run: the goals wait on the phone (the profile's fields still go); once it is there they go", async () => {
  const sb = makeSupabase(); sb.rpcs.client_set_profile = async () => null; clientOn(sb);
  fns.setProfile("c1", "goals", "Deadlift"); fns.setProfile("c1", "unit", "kg"); await settle();
  assert.deepStrictEqual([app.get().goalMissing, app.get().profileMissing], [true, false]);
  assert.deepStrictEqual([...maps.pendingProfile.get("c1")], ["goals"], "kept; Weights in went");
  const got = []; sb.rpcs.client_set_goal = async (a) => { got.push(a.p_key + "=" + JSON.stringify(a.p_value)); return null; }; app.set({ goalMissing: false });
  fns.scheduleSave("clients", "c1", 0); await settle(); assert.deepStrictEqual(got, ['goals="Deadlift"']); assert.strictEqual(maps.pendingProfile.has("c1"), false);
});

test("a health withdrawal never drops the goals waiting on the phone (they are no health detail)", async () => {
  const sb = makeSupabase(); clientOn(sb, { choices: { health: { state: "declined", at: "2026-12-01T08:00:00.000Z" } } }); app.set({ goalMissing: true });
  fns.setProfile("c1", "goals", "Run a 5K"); await settle();
  fns.mergeDown(maps.clients, "clients", [{ id: "c1", data: { id: "c1", name: "Jane Doe", unit: "lb", choices: { health: { state: "declined", at: "2026-12-02T08:00:00.000Z", log: [] } } } }], true, Date.now());
  await settle(); assert.deepStrictEqual([...(maps.pendingProfile.get("c1") || [])], ["goals"]); assert.strictEqual(maps.clients.get("c1").goals, "Run a 5K");
});

test("the check round's F1: the client's own Don't Allow (health) keeps the goals waiting on the phone; only health details go", async () => {
  const sb = makeSupabase(); sb.rpcs.client_set_profile = async () => null; clientOn(sb, { choices: { health: { state: "agreed", at: "2026-12-01T08:00:00.000Z" } } }); app.set({ goalMissing: true });
  fns.setProfile("c1", "goals", "Run a 5K"); fns.setProfile("c1", "goalWeek", 3); app.set({ profileMissing: true }); fns.setProfile("c1", "sex", "female");
  fns.setChoice("health", "decline"); assert.deepStrictEqual([...(maps.pendingProfile.get("c1") || [])].sort(), ["goalWeek", "goals"]);
});

test("the rule: the client's own record only, 1 to 7 and 500 characters (the app's limits), refused to anyone signed out; client_my_data sends the goals", () => {
  assert.ok(sql.includes("create or replace function client_set_goal(p_client uuid, p_key text, p_value jsonb)") && sql.includes("security definer set search_path = public"));
  assert.ok(sql.includes("if my_email() = '' then raise exception 'not signed in'; end if;") && sql.includes("lower(coalesce(c.data ->> 'email', '')) = my_email()") && sql.includes("for update;"));
  assert.ok(sql.includes("between 1 and 7") && sql.includes("length(v_val #>> '{}') <= 500") && sql.includes("revoke execute on function client_set_goal(uuid, text, jsonb) from public, anon;") && sql.trim().endsWith("select 'client-goals.sql applied' as result;"));
  assert.ok(html.includes('<textarea id="goalsText" rows="3" maxlength="500"'), "the app's limit is the rule's");
  assert.ok(access.includes("'data', data - 'notes'"), "the server sends a client their record without his notes; the goals ride with it");
});

test("the markup: Coaching in the tab bar, the switch, the filter right of the message button, the card's rows and pages, Goals, the note page; release 335", () => {
  assert.ok(html.includes("<span>Coaching</span><i class=\"tab-badge\" id=\"notesBadge\" hidden></i>"));
  assert.ok(html.includes('<div class="coach-seg" id="coachSeg" role="radiogroup" aria-label="Show">'));
  assert.ok(/id="barMsgText">Message<\/span><\/a><button class="disc hdr-disc bar-more" id="coachFilter"/.test(html), "the filter right after the message button");
  for (const id of ["vPersonal", "vUnits", "vPlanAccess", "vPrivacy", "vGoals", "vNote"]) assert.ok(html.includes('<section id="' + id + '" hidden>'), id);
  assert.ok(!html.includes('id="vAbout"') && !html.includes('id="vDays"') && !html.includes('id="noteActions"'), "About, Days and the box's Save/Discard are gone");
  for (const row of ["Personal Details", "Health Details", "Health &amp; Safety", "Goals", "Units of Measure", "Plan &amp; Access", "Privacy"]) assert.ok(html.includes("<span>" + row + "</span>"), row);
  assert.ok(html.includes('<button type="button" class="danger-row" id="delClient"><span>Delete Client</span></button>'));
  assert.ok(html.includes('<li><button type="button" id="meGoals"><span>Goals</span>'), "the client's Settings");
  assert.ok(html.includes('import("./app/main.js?v=335")'));
});
