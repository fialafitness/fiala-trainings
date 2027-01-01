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

// v337 (the owner's picks of 3 Dec 2026, after the pictures Tiles-and-Unread, Clear-All-glass-or-grey and Coaching-tiles-Unread-final): Goals, Notes and Videos
// as three tiles, each its own page (the switch With <first> | Only you on the Notes page alone); under them Unread, everything new from the client, newest
// first: her notes and videos, the workouts she finished, skipped (with the reason) or missed; a tap opens one and it is read; Clear All reads them all and
// deletes nothing; a workout opened anywhere is read; the dot on the Clients list for any of it; Unread replaces the Workouts tab's New list.
test("Coaching: three tiles (About with no number; v377, Goals before), then Unread newest first: her note, a skip with its reason, a finish, a miss; nothing from before the release or planned after its day", () => {
  assert.deepStrictEqual(r.tiles, { goals: "", notes: "3", videos: "", labels: ["About", "Notes, 3", "Videos"] }, "Notes counts her card note and his two");
  assert.deepStrictEqual(r.unread.rows.slice(0, 3), ["note | Back Squat | Felt my lower back round.", "skip | Upper body | Skipped \u00b7 Sick", "done | Done yesterday | Finished \u00b7 1 of 3 exercises"]);
  assert.ok(r.unread.rows[3].startsWith("miss | Pull | Missed \u00b7 planned for ") && r.unread.rows.length === 4, "the miss, with its day: " + r.unread.rows[3]);
  assert.deepStrictEqual([r.unread.clear, r.unread.empty], [true, false]);
  assert.deepStrictEqual(r.news, { done: 1, notes: 1, others: ["skip/s1", "miss/m1"], words: "Finished a workout \u00b7 1 note \u00b7 Skipped a workout \u00b7 Missed a workout" }, "the Clients list's dot and words");
  assert.deepStrictEqual([r.badge, r.badgeOnTab], [{ hidden: false, n: "4" }, true], "the tab's badge counts Unread, hidden on the tab itself");
});

test("Unread: a tap opens the workout and it is read (her note: its conversation, v339); a workout opened anywhere is read; Clear All reads everything and deletes nothing; a later skip is news again; his own skip never is", () => {
  assert.deepStrictEqual(r.tapSkip, { view: "training/s1", read: 1, dirty: true });
  assert.deepStrictEqual(r.afterSkip, ["note", "done", "miss"]);
  assert.deepStrictEqual(r.tapDone, { view: "training/f1", read: true });
  assert.deepStrictEqual(r.openedElsewhere, { rows: ["note"], read: true }, "the missed workout opened from the calendar, not from Unread");
  assert.deepStrictEqual(r.urNote, { first: r.urNote.first, view: "client/c1", up: ["vPost"], read: true }, "v339: her note on the card opens its conversation, read there");
  assert.ok(r.urNote.first.startsWith("Back Squat"));
  assert.deepStrictEqual([r.urNoteName, r.urNoteBack, r.urNoteBack1, r.urNoteBack2], [{ view: "training/w1/post", back: "Back Squat" }, { view: "client", up: ["vPost"] }, { view: "client", up: ["vCoachNotes"] }, { view: "client", up: [], tab: "notes", tiles: true }], "its name: the workout; Back: the conversation, their Notes page, then Coaching");
  assert.deepStrictEqual(r.cleared, { rows: 0, clear: false, empty: true, text: "Nothing unread. New notes, videos and workouts Alex finishes, skips, misses or moves show here.", news: "", kept: true, tiles: "3" });
  assert.deepStrictEqual(r.skippedAgain, ["skip"], "skipped again after Undo: news again");
  assert.deepStrictEqual(r.hisOwnSkip, { rows: ["skip Upper body"], skipped: true }, "his own skip of Next week is not in Unread");
  assert.deepStrictEqual([r.marksKept, r.goneKept, r.goneLetGo], [true, true, false], "a read mark stays as long as its workout does; of workouts not here, which this device may only not have read yet, the last 100 stay (v397, check round 4; before, a workout gone let its mark go at once)");
});

test("the Notes page: the switch there alone, her side's notes as bars, his own with the +; her note opens its conversation, its name the workout, and each Back goes one step (workout, conversation, Notes, tiles); the Videos page", () => {
  assert.deepStrictEqual(r.notesPage, { up: ["vCoachNotes"], side: "with", withText: "With Alex", heads: ["Today"], rows: ["Back Squat | Felt my lower back round. | Legs \u00b7 1 note"], plus: true });   // (v353: one row per chat, its workout and what it holds under it; v367, his pick of 8 Dec 2026: "anywhere in coaching the plus becomes adding note", so the note button on this side too)
  assert.deepStrictEqual(r.notesOwn, { side: "own", heads: ["Previous 7 Days", "Previous 30 Days"], rows: 2, plus: true, label: "New Note" });
  assert.deepStrictEqual(r.fromNotes, { view: "client/c1", up: ["vPost"], name: "Back Squat", read: true });
  assert.deepStrictEqual(r.nameToWorkout, { view: "training/w1/post", rid: "r1", up: [], back: "Back Squat", noteOpen: true });
  assert.deepStrictEqual([r.cardNote, r.sheetChat, r.noteToThread, r.threadBackToWorkout], [{ shown: false, button: "See Note", dot: "badge read" }, true, { view: "training/w1", up: ["vPost"], name: "Back Squat" }, { view: "training/w1/post", up: [] }], "v346: no note on the card, the dot on See note (read: purple); See note opens the sheet's chat, its top right the conversation's page; Back: the workout");
  assert.deepStrictEqual(r.backToThread, { view: "client", up: ["vPost"], name: "Back Squat" });
  assert.deepStrictEqual([r.emptiedBack, r.deletedBack], [{ view: "client", up: ["vCoachNotes"] }, { view: "client", up: ["vCoachNotes"], gone: true }], "v339's check round F1, F2: the conversation emptied, or the workout deleted: Back lands on the Notes page");
  assert.deepStrictEqual(r.backToNotes, { view: "client", up: ["vCoachNotes"], side: "with" });
  assert.deepStrictEqual(r.backToTiles, { view: "client", up: [], tab: "notes", tiles: true });
  assert.deepStrictEqual(r.videosPage, { up: ["vCoachVideos"], empty: true, text: "Pictures and videos Alex sends from a workout, and yours with Alex, show here. Each is deleted 7 days after it\u2019s opened; the words stay.", plus: true });   // (v367: the note button on Videos too)
  assert.deepStrictEqual(r.videosBack, []);
});

test("v377: the first tile opens About, Back to the tiles; the Goals page, from the card: the words saved as typed, Fitness's goal sheet 1 to 7, Remove Goal", () => {
  assert.deepStrictEqual(r.aboutPage, { up: ["vAbout"], title: "About Alex", intro: "Only you and Alex can see this. Alex can change it too.", back: "Back" });
  assert.deepStrictEqual(r.aboutBack, { up: [], tab: "notes", tiles: true });
  assert.deepStrictEqual(r.goalsPage, { up: ["vGoals"], intro: "Alex sees these too, on their Settings and Progress, and can change them.", week: "Not Set", back: "Alex Moreno" });
  assert.deepStrictEqual(r.goalsTyped, { goals: "Squat 100 kg\nRun a 5K", dirty: true });
  assert.deepStrictEqual(r.goalOpen, { up: true, num: "3", unit: "Workouts a Week", off: false, intro: "How many times a week Alex wants to train. Their Progress counts toward it." });
  assert.deepStrictEqual(r.goalMax, { num: "7", plusOff: true });
  assert.deepStrictEqual(r.goalMin, { num: "1", unit: "Workout a Week", minusOff: true });
  assert.deepStrictEqual(r.goalSet, { up: false, goalWeek: 3, week: "3" });
  assert.deepStrictEqual(r.goalOff, { goalWeek: null, week: "Not Set" });
  assert.deepStrictEqual(r.backToCoaching, { up: ["vClientCard"], tab: "notes", tiles: true });   /* (v377: opened from the card, Back goes to the card) */
});

test("the client's card as Fitness's Account: the email under the name, rows with their values, each row its own page, Back to the card", () => {
  assert.deepStrictEqual(r.card, { up: ["vClientCard"], name: "Alex Moreno", email: "alex@example.com", goals: "4 a week", plan: "None", line: "Waiting for Alex to agree in the app." });
  for (const [row, page] of [["cardPersonal", "vPersonal"], ["cardPlanAccess", "vPlanAccess"], ["cardPrivacy", "vPrivacy"], ["cardGoals", "vGoals"]]) assert.deepStrictEqual(r.cardPages[row], { up: [page], back: "Alex Moreno", after: ["vClientCard"] }, row);
  assert.deepStrictEqual(r.privacy, { intro: "Alex\u2019s choices about health details, sharing in an emergency and their time zone.", note: "Waiting for Alex to agree in the app." });   /* (v374, the match list: the intro names sharing in an emergency) */
  assert.deepStrictEqual([r.planPage.foot, r.paused], ["Paused: Alex sees no workouts until you switch it back.", "Paused"]);
});

test("the client's own app: Goals in Settings, the same page, theirs to change; both fields wait on the phone for client_set_goal", () => {
  assert.strictEqual(r.meGoals, "3 a week");
  assert.deepStrictEqual(r.clientGoals, { up: ["vGoals"], intro: "Your coach sees these and can change them too.", week: "3", back: "Settings" });
  assert.strictEqual(r.clientSheet, "How many times a week you want to train. Your Progress counts toward it.");
  assert.deepStrictEqual(r.clientQueued, { goals: "Run a 5K", goalWeek: 4, queue: ["goalWeek", "goals"] });
});

test("a note of his own on its own page (from the Notes page, Only you): the + opens it with the keyboard, Back keeps it, opened it changes as typed, emptied it goes, Delete Note asks", () => {
  assert.deepStrictEqual(r.newNote, { up: ["vNote"], focus: true, done: true, del: false });
  assert.deepStrictEqual(r.draft, { notes: 2 }, "nothing saved while it is written");
  assert.deepStrictEqual([r.kept.up, r.kept.count, r.kept.text], [["vCoachNotes"], 3, "Shoulder better.\nKeep pressing light."]);
  assert.ok(/^Shoulder better\. \| \d{1,2}:\d{2}\s?[AP]MKeep pressing light\.$/.test(r.kept.rows[0]), "the newest first, its first line its title: " + r.kept.rows[0]);
  assert.deepStrictEqual(r.opened, { up: ["vNote"], box: "Shoulder better.\nKeep pressing light.", del: true, date: true });
  assert.ok(r.edited.includes("Shoulder fine now."), "changed as he types");
  assert.deepStrictEqual(r.emptied, { count: 2, deleted: 1 }, "an empty note goes, as Notes drops one, and the merge keeps it gone");
  assert.deepStrictEqual([r.deleted.count, r.deleted.up], [1, ["vCoachNotes"]]);
  assert.deepStrictEqual(r.doneKeeps, { count: 2, up: ["vNote"], del: true }, "Done keeps it and the page stays");
  assert.deepStrictEqual(r.rejected, []);
  assert.deepStrictEqual(r.legacy, { typed: ["Bad left knee, no lunges"], count: 1, newId: true }, "the old single note (a string): every keystroke kept on one note (the check round's F2)");
  assert.deepStrictEqual(r.goneElsewhere, { up: ["vCoachNotes"], count: 1 }, "deleted on the other device while open here: the page closes, nothing kept as a new note (F5)");
  assert.strictEqual(r.legacyDate, "", "the old single note has no date: none shown, never today's (check round 2)");
  assert.deepStrictEqual(r.delAfterSync, { count: 1, up: ["vCoachNotes"] }, "Delete Note after a sync replaced the record under its question: the note still goes (check round 2)");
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

test("the markup: Coaching in the tab bar, the tiles and Unread with Clear All, the Notes and Videos pages (the switch on Notes), the card's rows and pages, Goals, the note page; release 341", () => {
  assert.ok(html.includes("<span>Coaching</span><i class=\"tab-badge\" id=\"notesBadge\" hidden></i>"));
  assert.ok(html.includes('<div class="co-tiles" id="coachTiles"><button type="button" class="co-tile" id="tileGoals">') && html.includes('id="tileNotes"') && html.includes('id="tileVideos"'), "three tiles");
  assert.ok(html.includes('<h2 class="co-head ur-head" id="unreadHead">Unread<button type="button" class="ur-clear" id="unreadClear" hidden>Clear All</button></h2>'));
  assert.ok(/<section id="vCoachNotes" hidden>\s*<h1[^>]*>Notes<\/h1>\s*<div class="coach-seg trainer-only" id="coachSeg" role="radiogroup" aria-label="Show">/.test(html), "the switch heads the Notes page (v339: the coach's alone: her Notes has no switch)");
  assert.ok(html.includes('<section id="vCoachVideos" hidden>'));
  assert.ok(!html.includes('id="notifWrap"') && !html.includes('id="coachCount"'), "the Workouts tab's New list is gone");
  assert.ok(/id="barMsg"[^]*?<\/a><button class="disc hdr-disc bar-more" id="coachFilter"/.test(html), "v351 (his ask: \"we already had the filter button once so add it ... right to the message button\"): the filter is back, right of Messages");
  for (const id of ["vPersonal", "vPlanAccess", "vPrivacy", "vGoals", "vNote"]) assert.ok(html.includes('<section id="' + id + '" hidden>'), id);
  assert.ok(!html.includes('id="vDays"') && !html.includes('id="noteActions"') && !html.includes('id="aboutRow"'), "v335's About row, Days and the box's Save/Discard are gone");   /* (v377: a page named About is back, Coaching's first tile's: about-v377.test.js) */
  for (const row of ["Personal Details", "Health Details", "Health &amp; Safety", "Goals", "Weights In", "Plan &amp; Access", "Privacy"]) assert.ok(html.includes("<span>" + row + "</span>"), row);   /* (v374, the match list: Weights in on the card itself, no Units of Measure page) */
  assert.ok(html.includes('<button type="button" class="btn danger wide" id="delClient">Delete Client</button>'));
  assert.ok(html.includes('<li class="client-only"><button type="button" id="meGoals"><span>Goals</span>'), "the client's Settings (v374, the match list: Goals first in the box with Weights in and Appearance)");
  assert.ok(html.includes('import("./app/main.js?v=422")'));
});

// v337 step 2 (the owner's picks of 3 Dec 2026, after the picture Delete-notes-Select.png): "Select, like Photos" (Select in the bar, a circle in front of each note,
// Select on each date heading for a whole month, the count and the trash at the foot, Photos' question over the trash); "Gone for both" (her note or video deleted
// here goes from her phone too); "Notes stay forever" (his Delete of a workout keeps its notes on the Notes page, each on a page of its own until he deletes it).
// The Messages button stays on every page of one client ("I just always want the message button to be there", bar-msg.test.js), first in the bar, and steps aside while Select is on ("when I push select then obviously the message button doesn't have to be there", 3 Dec 2026).
test("Select (Photos'): the bar's Select becomes the ×, Back and Messages go, a circle on each note, Select on each heading, the count and the trash at the foot; the + goes", () => {
  const s = r.sel;
  assert.deepStrictEqual(s.plain, { sel: "Select", back: true, foot: null, trashOff: false, circles: 0, on: 0, picking: false, msg: true });
  assert.deepStrictEqual(s.on, { sel: "x", back: false, foot: "Select Chats", trashOff: true, circles: 4, on: 0, picking: true, heads: ["Select", "Select", "Select"], add: false, msg: false });   // (v353: her side's rows are chats)
  assert.deepStrictEqual([s.one.msg, s.month.msg, s.unmonth.msg], [false, false, false], "no Messages while Select is on");
  assert.deepStrictEqual([s.one.foot, s.one.on, s.one.view, s.one.pressed], ["1 Chat Selected", 1, ["vCoachNotes"], "true"], "a tap ticks the chat and opens nothing");
  assert.deepStrictEqual([s.month.foot, s.month.on, s.month.head], ["3 Chats Selected", 3, "Deselect"], "a heading's Select ticks its whole group");
  assert.deepStrictEqual([s.unmonth.foot, s.unmonth.on, s.unmonth.head], ["1 Chat Selected", 1, "Select"], "and its Deselect unticks it");
});

test("Delete N Chats (v353, his asks of 5 Dec 2026: one row per chat; Delete takes the whole chat, single ones go from inside it): the question in the middle of the screen (Photos' pop-up over the trash until 29 Dec 2026) names who loses them and what, then they go for both (a card note of hers, one of his, and her chat with a note and a video); Select ends", () => {
  const s = r.sel;
  assert.deepStrictEqual(s.ask, { up: true, mid: true, title: "Delete 3 chats?", text: "Their 3 notes and 1 video will be deleted for you and Alex. They can’t be brought back.", yes: "Delete 3 Chats", no: true });   // (check round 41, R41-2: his note on her card is a note, not an answer)
  assert.deepStrictEqual([s.gone.o1, s.gone.o2, s.gone.posts, s.gone.postsGone], [null, null, [], ["avpost00010", "avpost00009"]], "the two card notes went, and her chat on Seated row whole: her note and her video");
  assert.deepStrictEqual([s.gone.noted, s.gone.dirty, s.gone.today], [[true, true], [true, true, true], "Felt my lower back round."], "each change marked as his and queued; nothing unticked touched");
  assert.deepStrictEqual([s.gone.after.sel, s.gone.after.picking, s.gone.after.back, s.gone.askAsked, s.gone.after.msg], ["Select", false, true, false, true], "Select ends: Back and Messages are back");
});

test("Videos: Select and Delete Chat the same way (v353: the chat whole, her note in it too); her video's files go from the server too; a list left empty has no Select", () => {
  const s = r.sel;
  assert.deepStrictEqual([s.vid.foot, s.vid.on], ["1 Chat Selected", 1]);
  assert.deepStrictEqual(s.vidAsk, { text: "Its 1 note and 1 video will be deleted for you and Alex. They can’t be brought back.", yes: "Delete Chat" });
  assert.deepStrictEqual([s.vidGone.posts, s.vidGone.postsGone, s.vidGone.trash], [[], ["avpost00010", "avpost00009"], ["c1/avpost00009.jpg", "c1/avpost00009.mp4"]]);
  assert.deepStrictEqual([s.vid.msg, s.vidGone.after.sel, s.vidGone.after.picking, s.vidGone.after.msg], [false, "hidden", false, true], "nothing left: Select ends and goes, Messages back");
  assert.deepStrictEqual([s.empty.sel, s.empty.msg], ["hidden", true], "an empty list has nothing to select");
});

test("Only you: the switch keeps Select on with nothing ticked; his own note's question names no one; Escape and a tap outside the question cancel", () => {
  const s = r.sel;
  assert.deepStrictEqual([s.own.foot, s.own.on, s.own.circles, s.own.add], ["Select Notes", 0, 2, false], "the other side's tick does not follow");
  assert.deepStrictEqual(s.ownAsk, { text: "This note will be deleted. It can’t be brought back.", yes: "Delete Note" });
  assert.deepStrictEqual([s.ownGone.log, s.ownGone.deleted], [["n2"], true]);
  assert.deepStrictEqual([s.esc.picking, s.esc.msg, s.escaped.picking, s.escaped.sel, s.escaped.back, s.escaped.msg], [true, false, false, "Select", true, true], "Escape ends Select, Messages back");
  assert.deepStrictEqual([s.cancelled.picking, s.cancelled.on, s.cancelled.log], [true, 1, 1], "Escape on the question deletes nothing and keeps the tick");
});

test("Notes stay forever: his Delete of a workout keeps its notes (his and hers, her words sent with a video too), never the tidying's; a page of their own; deleted only when he says", () => {
  const k = r.keptNotes;
  assert.deepStrictEqual(k.list, ["row/k1/kr1 | coach | Back Squat | Lower body | Belt on from 225 up.", "post/k1/kr2/avpost00020 | client | Leg Press | Lower body | Feet higher?"], "a video with no words keeps nothing");
  assert.deepStrictEqual([k.log, k.dirty, k.tiles], [2, true, "5"], "his own notes untouched; the record queued; the Notes tile counts the kept ones");
  assert.deepStrictEqual(k.rows.sort(), ["Back Squat", "Leg Press"], "both show on the With side, marked Workout deleted");
  assert.deepStrictEqual([k.page.up, k.page.name, k.page.text, k.page.by, k.page.back], [true, "Back Squat", "Belt on from 225 up.", "You", "Notes"]);
  assert.ok(/^\w+day, \w{3} \d{1,2}/.test(k.page.sub), "the workout's day: " + k.page.sub);
  assert.equal(k.page.why, "Its workout, Lower body, was deleted. The note stays here until you delete it.");
  assert.deepStrictEqual([k.ask.title, k.ask.mid], ["Delete this note?", true]);
  assert.deepStrictEqual(k.deleted, { ids: ["post/k1/kr2/avpost00020"], gone: true, up: false, notes: true }, "Delete Note: gone, back on the Notes page");
  assert.equal(k.backHidden, 0, "the workout back (her work kept it): its notes show on its cards, not twice");
  assert.deepStrictEqual(k.twin, { kept: [], posts: [] }, "deleting the live chat (v353: whole) takes its kept copy too");
  assert.deepStrictEqual(r.rejected, []);
});

// v337 check round 3 (R3-4): after a Restore of an older backup the Notes page can show her kept words beside her older card note of the same id (R2D-5); Select keeps them apart.
test("Select keeps a kept note and a live card note of the same id apart: each row ticks and deletes alone, and the other stays", () => {
  assert.deepStrictEqual(r.r3.rows, ["Back Squat [Workout Deleted]", "Back Squat"], "both shown");
  assert.deepStrictEqual([r.r3.ticked.foot, r.r3.ticked.rowsTicked], ["1 Chat Selected", ["Back Squat"]], "ticking the kept one ticks only it (v353: each its own chat)");
  assert.deepStrictEqual([r.r3.ask.title, r.r3.ask.yes, r.r3.ask.text], ["Delete this chat?", "Delete Chat", "Its note will be deleted. It can’t be brought back."]);
  assert.deepStrictEqual([r.r3.after.herCardNote, r.r3.after.kept], ["Knee hurts on the way down.", []], "the kept copy goes; her live card note stays");
  assert.deepStrictEqual([r.r3live.foot, r.r3live.rowsTicked, r.r3live.ask], ["1 Chat Selected", 1, "Delete this chat?"]);
  assert.deepStrictEqual([r.r3live.after.herCardNote, r.r3live.after.kept], [null, ["Knee hurts on the way down, worse on the left."]], "her card note goes; the kept copy with her newer words stays");
});

test("v341 (his ask and \"Build it\", 4 Dec 2026): a message that comes in while the app is open slides up as a banner from the foot; 5 seconds or a swipe down take it away unread; a tap opens it, read once closed; Show Conversation opens another client's conversation on her page, and Back goes one step at a time to the page left; her app shows his answer the same way", () => {
  const b = r.banner;
  assert.deepStrictEqual([b.known0, b.quiet], [1, null], "what was unread at the first sync is no news");
  assert.deepStrictEqual(b.first, { cur: "post/w2/j1/pjane0000001", open: false, known: 2, shown: true, name: "Jane", msg: "Calf Raise: My left knee hurts on the last set. Should I stop?" });
  assert.deepStrictEqual(b.letGo, { blurred: 1, away: true, words: "Keep the elbows in" }, "the owner's iPhone (4 Dec 2026): a box with the keyboard up is let go as the app is put away, its words kept (it came back with the tab bar, banner and answer box in the middle of the screen)");
  assert.deepStrictEqual([b.typingWait, b.afterTyping, b.putAway], [{ shown: false, cur: null, unread: true }, { shown: true, cur: "post/w2/j1/pjane0000005" }, { shown: false, cur: null, unread: true }], "the detail check (4 Dec 2026, his \"I never see the bubble\"): a message that comes while he types waits, however long, and comes up once the keyboard is gone; the app put away meanwhile: no late banner, still unread");
  assert.deepStrictEqual([b.timedOut.shown, b.timedOut.cur, b.timedOut.unread], [false, null, true], "after 5 seconds: away, still unread");
  assert.deepStrictEqual([b.second.name, b.second.msg, b.swiped.shown, b.swiped.unread], ["Alex", "Back Squat: Felt it in my lower back on set 2.", false, true], "v344: a swipe up (the bubble at the top): away, still unread");
  assert.deepStrictEqual([b.opened.open, b.opened.dim, b.opened.where, b.opened.full], [true, true, "Back Squat \u00b7 Legs", "Done with the squats."]);
  assert.deepStrictEqual([b.closed.shown, b.closed.read], [false, true], "opened, then Close: read");
  assert.deepStrictEqual(b.goneTo, { view: "client/c2/banner", back: "training/w1", up: ["vPost"], name: "Calf Raise", read: true, crumb: "Alex \u00b7 Legs" }, "her conversation, with the link straight back to the workout he was on");
  assert.deepStrictEqual([b.back0, b.back1, b.back2], [{ view: "client/c2", up: ["vCoachNotes"] }, { view: "client/c2", up: [], tab: "notes" }, { view: "training/w1" }], "Back: that client's Notes page (the owner's rule of 30 Dec 2026), then their page on Coaching, then the workout he was on");
  assert.deepStrictEqual(b.head, { t1: "Jane", t2: "Calf Raise \u00b7 Upper \u00b7 now", place: "Answer Jane", send: true }, "his layout (pick A): the title between the cross and the conversation, the answer box under the message");
  assert.deepStrictEqual(b.answered, { sendOn: true, answers: ["Great, see you Monday."], shown: false, read: true, dirty: true }, "his answer typed in the opened message goes on the exercise, and the message is read");
  assert.deepStrictEqual(b.crumbed, { view: "training/w1", up: [], tab: "workouts" }, "the link goes straight back to the workout he was on, the tab he was on with it (the v341 check, F1)");
  assert.deepStrictEqual({ ...r.bannerHer, known: null }, { cur: "ans/w1/r1/answer0000001", open: false, known: null, shown: true, name: "Michal", msg: "Back Squat: Keep your back flat on the last two reps.", read: true });
  assert.deepStrictEqual(r.bannerHerNote, { place: "Answer Michal", readOnly: false, sendHidden: false, posts: ["Thanks, will do"], shown: false, read: true }, "v344 (his ask, 4 Dec 2026): she answers in the message as he does; her words go as a note on that exercise");
  assert.deepStrictEqual(r.bannerHerFull, { posts: 20, shown: false, sheet: true, why: "This exercise holds 20 notes, pictures and videos, the most it can. Delete one to add another.", kept: "Here it is" }, "round 6 (F1): an exercise holding 20 already: no 21st the server would refuse (and the phone drop unsaid); her sheet says why, her words kept for its box");
  assert.deepStrictEqual(r.bannerLift, { fits: "", fitsPanned: "54px", tall: "-108px", tallPanned: "-58px" }, "round 6 (F2): with the keyboard up, 4 under the visual top when it fits; taller than the room, its foot 8 above the keyboard (v343), the box and Send in sight");
  assert.deepStrictEqual([r.bannerTap.sameTap.open, r.bannerTap.sameTap.shown, r.bannerTap.later.cur, r.bannerTap.later.shown], [true, true, null, false], "round 6 (F3): the tap that opens it never also presses Close (or Show Conversation) under the finger; a later press does");
  assert.deepStrictEqual(r.banner.pulled, { open: true }, "v344 (his ask): at the top, a pull down opens the message, as a tap does");
  assert.strictEqual(r.banner.lostLift.shown, false, "v344: a swipe up whose lift never reached the banner still sends it away"); assert.strictEqual(r.banner.lostLift.cur, null); assert.strictEqual(r.banner.lostLift.unread, true, "and the message stays unread"); assert.strictEqual(r.banner.lostLift.style, "", "nothing left held off the top");
});

test("v353 (his asks of 5 Dec 2026: \"keep them in the same chat and not as individual ones\"; \"organized by the specific exercise in the specific workout\"; \"Ok show in both\"; \"in the chat, let me delete individual notes\"): Notes and Videos list one row per chat, newest first; a chat holding a video is on both; each exercise of a superset its own; in the chat his touch and hold on her note deletes that one for both", () => {
  const v = r.v353;
  assert.deepStrictEqual(v.notes, ["Walking Lunge | Knee clicked. | Legs · 1 note", "Romanian Deadlift | You: Yes, stop there. | Legs · 1 note, 1 video and 1 answer"], "one row per chat: its newest (You: when his), its workout and what it holds; 1a and 1b each their own");
  assert.deepStrictEqual(v.heads, ["Today"]);
  assert.deepStrictEqual(v.tiles, { notes: "4", videos: "1", own: 2 }, "his pick (\"Just count chats\"): the Notes tile counts her side's 2 chats and his 2 notes of his own; Videos its 1 chat (it counted 5 single notes)");
  assert.deepStrictEqual(v.videos, ["Romanian Deadlift | Is this deep enough? | Legs · 1 video"], "the chat with a video on Videos too: its newest video's words");
  assert.deepStrictEqual(v.opened, ["vPost"], "a row opens its conversation");
  assert.ok(v.holdable, "her note in his chat takes a touch and hold");
  assert.deepStrictEqual(v.menu, ["Copy", "Delete"], "v363: its menu, Copy and Delete (his side, hers too)");
  assert.deepStrictEqual(v.ask, { up: true, title: "Delete this note?", text: "It’s deleted for you and Alex. It can’t be brought back." });
  assert.deepStrictEqual(v.gone, { posts: ["avpost00031"], postsGone: ["avpost00030"], answers: ["ans0000030"], dirty: true }, "that one alone, gone for both; her video and his answer stay");
});

test("check round 41: Delete Chat takes what its question counted (a note of hers that came in while it was up stays); his note on her card is a note; his kept note and his video say You:; a gone video says so on Videos; the With switch's dot follows the With side's chats", () => {
  const k = r.r41;
  assert.deepStrictEqual(k.sync, { ask: "Its note will be deleted for you and Alex. It can’t be brought back.", posts: ["avpost00071"], gone: ["avpost00070"] }, "R41-1");
  assert.deepStrictEqual(k.swipe, { ask: "Its note will be deleted for you and Alex. It can’t be brought back.", posts: ["avpost00073"], gone: ["avpost00072"] }, "R41-1, the swipe's Delete");
  assert.deepStrictEqual(k.his, { row: "You: Belt on from 225. | Legs · 1 note", ask: "Its note will be deleted for you and Alex. It can’t be brought back." }, "R41-2");
  assert.deepStrictEqual(k.kept, ["Is the belt needed? | Workout Deleted", "You: Belt on from 225 up. | Workout Deleted"], "R41-3");
  assert.deepStrictEqual(k.vids, ["You: Watch this. | Legs · 1 video", "Video deleted after 7 days | Lower · 2 videos"], "R41-3 and R41-4");
  assert.strictEqual(k.withDot, true, "R41-6: on his Only you side the With switch has its dot for her new video with words (its chat on the With side has one)");
});

test("check round 42: on his Only you side the With switch's dot shows her new note whatever the filter (the filter is hidden there, as the tiles); a gone video with words says so to VoiceOver on Videos", () => {
  assert.deepStrictEqual(r.r42.withDot, { gym: true, news: 1 }, "R42-1: filter Gym, her new note on an exercise: the dot");
  assert.deepStrictEqual(r.r42.gone, ["Video deleted after 7 days, Depth ok?, Lower · 1 video, unread"], "R42-2");
});
