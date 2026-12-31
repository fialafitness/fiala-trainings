// v358, the coach's Notifications (the owner's asks and picks of 6 Dec 2026, after the pictures in .claude/mockups/notif/: "I want to build a
// notification part in the main page where all of my clients are listed", his pick C, Calendar's Inbox: a tray at the top right of the Clients page
// with the count of everything new; a sheet listing each new thing, newest first, with the client's photo and a coloured mark of what happened;
// "I don't want two x buttons .. the one on right should be clear option", "Make it say just clear"; a tap opens the thing itself, "natural next back
// would be all notification in that client ... and then home would be clients list", the home button "round ... next to the back chevron to the right
// of it"). All of these fail on v357, which has none of it.
import fs from "node:fs";
import { test, assert, tick } from "./assert.js";
import { load } from "./load.js";
const app = await load();
const { fns, maps } = app;
const $ = (id) => document.getElementById(id);
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const src = fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8");
const ago = (min) => new Date(Date.now() - min * 60e3).toISOString();
const ex = (id, name, extra) => ({ id, label: "1", name, sets: 3, reps: "8", rest: "60 sec", tempo: "", weights: [], repsDone: [], setsDone: 0, done: false, note: "", alts: [], unit: "lb", ...(extra || {}) });

function setup(opts = {}) {
  for (const t of maps.timers.values()) clearTimeout(t); maps.timers.clear();
  fns.closeInbox(); app.reset(); fns.setPreview(false);
  app.set({ signedIn: true, clientMode: !!opts.client, myClientId: opts.client ? "c1" : null, tab: "workouts" });
  for (const [id, name] of [["c1", "Alex Moreno"], ["c2", "Jordan Lee"], ["c3", "Sam Rivera"], ["c4", "Emma Davis"]]) maps.clients.set(id, { id, name, unit: "lb", createdAt: "2026-11-01T10:00:00.000Z", seenFinished: [], seenNotes: [], seenOther: [] });
  const t1 = { id: "t1", clientId: "c1", title: "Legs", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("r1", "Back Squat"), ex("r2", "Leg Press")] };
  t1.rows[0].posts = [{ id: "p1", at: ago(25), by: "client", text: "Left knee felt off on the last set." }];
  t1.rows[1].posts = [{ id: "p2", at: ago(185), by: "client", video: { secs: 21, w: 406, h: 720, type: "mp4" } }];
  maps.trainings.set("t1", t1);
  const t2 = { id: "t2", clientId: "c2", title: "Pull", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("r3", "Romanian deadlift")] };
  t2.rows[0].posts = [{ id: "p3", at: ago(40), by: "client", video: { secs: 18, w: 406, h: 720, type: "mp4" } }];
  maps.trainings.set("t2", t2);
  maps.trainings.set("t3", { id: "t3", clientId: "c3", title: "Upper body B", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: ago(75), completedBy: "client", skippedAt: null, rows: [] });   // (no rows: the stand-in page cannot draw an exercise, as in history-page.test.js; her finish is news all the same)
  if (opts.gym) { const gid = "67796d00" + "c2".slice(8);   // her gym (Record your gym, v351): its id is gymIdOf(c2)
    maps.trainings.set(gid, { id: gid, clientId: "c2", kind: "gym", title: "Gym & equipment", date: "", createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [{ id: "gym", label: "", name: "Gym & equipment", sets: 0, posts: [
      { id: "g1", at: ago(15), by: "client", text: "Hotel gym this week.", video: { secs: 24, w: 406, h: 720, type: "mp4" } },
      { id: "g2", at: ago(16), by: "client", video: { secs: 0, w: 900, h: 1200, type: "jpg" } },
      { id: "g3", at: ago(17), by: "client", text: "Dumbbells to 50 lb, one cable machine." }] }] }); }
  maps.trainings.set("t4", { id: "t4", clientId: "c4", title: "Full body", date: fns.today(), createdAt: "2026-11-01T10:00:00.000Z", completedAt: null, skippedAt: null, rows: [ex("r5", "Row")] });   // nothing new from her
  app.set({ view: { name: "clients" }, renderedTraining: null }); fns.render();
}
const kinds = () => fns.inboxItems().map((it) => it.c.id + ":" + it.k);

test("the tray sits on his Clients page with the count of everything new from every client, and nowhere else", () => {
  setup();
  assert.strictEqual($("barInbox").hidden, false, "on the Clients page");
  assert.deepStrictEqual([$("barInboxN").hidden, $("barInboxN").textContent], [false, "4"], "Alex's note and video, Jordan's video, Sam's finished workout");
  app.set({ view: { name: "client", id: "c1" } }); fns.render();
  assert.strictEqual($("barInbox").hidden, true, "not on a client's page");
  setup({ client: true }); app.set({ view: { name: "client", id: "c1" } }); fns.render();
  assert.strictEqual($("barInbox").hidden, true, "not in the client's own app");
  assert.deepStrictEqual(fns.inboxItems(), [], "and her app lists nothing of the kind");
});

test("the list holds each new thing, newest first, with its client (what each client's Unread lists, together)", () => {
  setup();
  assert.deepStrictEqual(kinds(), ["c1:note", "c2:vid", "c3:done", "c1:vid"], "25 min, 40 min, 75 min, 185 min ago");
  fns.openInbox(); assert.deepStrictEqual(fns.inboxState(), { trail: null, open: true, rows: 4 }, "the sheet comes up with the four");
  assert.deepStrictEqual([$("inboxClear").hidden, $("inboxEmpty").hidden], [false, true], "Clear at the right, no empty words");
  fns.closeInbox(); assert.strictEqual(fns.inboxState().open, false);
});

test("nothing new: the tray stays with no number; its list says No New Notifications and offers no Clear", () => {
  setup();
  fns.inboxClear(); fns.render();
  assert.deepStrictEqual([$("barInbox").hidden, $("barInboxN").hidden], [false, true], "the tray stays, its number goes");
  fns.openInbox();
  assert.deepStrictEqual([$("inboxClear").hidden, $("inboxEmpty").hidden], [true, false], "the empty words, no Clear");
  fns.closeInbox();
});

test("Clear marks everything read and deletes nothing", () => {
  setup(); fns.openInbox();
  fns.inboxClear();
  assert.deepStrictEqual(fns.inboxItems(), [], "nothing left in the list");
  assert.strictEqual($("barInboxN").hidden, true, "the tray's number gone");
  const t1 = maps.trainings.get("t1"), t3 = maps.trainings.get("t3");
  assert.deepStrictEqual([t1.rows[0].posts.length, t1.rows[1].posts.length, maps.trainings.get("t2").rows[0].posts.length, !!t3.completedAt], [1, 1, 1, true], "the notes, the videos and the finished workout are all still there");
  for (const id of ["c1", "c2", "c3"]) { const n = fns.clientNews(maps.clients.get(id)); assert.strictEqual(n.notes.length + n.workouts.length + n.others.length, 0, id + "'s Unread is empty too"); }
  fns.closeInbox();
});

test("a tap on a note opens its conversation on the client's page, read there; Back, one step at a time: their Notes page, which lists it, their Coaching tab, Clients", async () => {
  setup(); fns.openInbox();
  fns.inboxTap(fns.inboxItems()[0]); await tick();
  assert.deepStrictEqual([app.get().view.name, app.get().view.id, app.get().tab], ["client", "c1", "notes"], "on Alex's page, his Coaching tab under it");
  assert.strictEqual($("vPost").hidden, false, "the note's conversation is up");
  assert.strictEqual(fns.inboxState().open, false, "the list closed");
  assert.deepStrictEqual(kinds(), ["c2:vid", "c3:done", "c1:vid"], "that note is read: out of the list");
  assert.deepStrictEqual([$("barHome").hidden, fns.homeOn()], [false, true], "the round home button right of Back");
  await fns.goBackNow(); await tick();
  assert.deepStrictEqual([app.get().view.name, app.get().view.id, app.get().tab, $("vPost").hidden, $("vCoachNotes").hidden], ["client", "c1", "notes", true, false], "Back: Alex's Notes page (the owner's rule of 30 Dec 2026: from a note to the notes)");
  assert.deepStrictEqual([$("barHome").hidden, fns.inboxState().trail], [false, "c1"], "the home button still beside Back there");
  await fns.goBackNow(); await tick();
  assert.deepStrictEqual([app.get().view.name, app.get().view.id, app.get().tab, $("vPost").hidden, $("vCoachNotes").hidden], ["client", "c1", "notes", true, true], "Back again: Alex's Coaching tab (all his notifications)");
  assert.strictEqual($("barHome").hidden, true, "no home button on the client's own page: Back goes to Clients from there");
  assert.strictEqual(fns.inboxState().trail, null, "the trip is over on his page");
  fns.openPost("t1", "r2", "p2"); await tick();
  assert.deepStrictEqual([$("vPost").hidden, $("barHome").hidden], [false, true], "a conversation he opens from there himself: Back alone, as before");
  await fns.goBackNow(); await tick();
  assert.deepStrictEqual([app.get().view.name, $("vPost").hidden, $("vCoachNotes").hidden], ["client", true, true], "and Back from it goes where he opened it");
  await fns.goBackNow(); await tick();
  assert.strictEqual(app.get().view.name, "clients", "Back again: the Clients page");
  assert.strictEqual(fns.inboxState().trail, null, "the trail ends there");
});

test("a finished workout's notification opens that workout, read there; Back goes to the client's Coaching tab", async () => {
  setup(); fns.openInbox();
  const it = fns.inboxItems().find((x) => x.k === "done"); fns.inboxTap(it); await tick();
  assert.deepStrictEqual([app.get().view.name, app.get().view.id], ["training", "t3"], "Sam's workout");
  assert.strictEqual(kinds().includes("c3:done"), false, "read: out of the list");
  assert.strictEqual($("barHome").hidden, false, "the home button beside Back");
  await fns.goBackNow(); await tick();
  assert.deepStrictEqual([app.get().view.name, app.get().view.id, app.get().tab], ["client", "c3", "notes"], "Back: Sam's Coaching tab");
});

test("the round home button goes straight to the Clients page, the steps behind it gone", async () => {
  setup(); fns.openInbox();
  fns.inboxTap(fns.inboxItems()[0]); await tick();
  fns.homeTap(); await tick();
  assert.deepStrictEqual([app.get().view.name, $("vPost").hidden, $("barHome").hidden], ["clients", true, true], "the Clients page, no conversation over it");
  assert.strictEqual(fns.navState().depth, 0, "no step left behind it (no Back there)");
  assert.strictEqual($("barInbox").hidden, false, "and the tray is back");
});

test("the trail ends on another client's page; his own way to a conversation shows no home button", async () => {
  setup(); fns.openInbox();
  fns.inboxTap(fns.inboxItems()[0]); await tick();
  fns.go({ name: "client", id: "c2" }); await tick();
  assert.deepStrictEqual([fns.inboxState().trail, $("barHome").hidden], [null, true], "another client: no trail");
  setup(); app.set({ view: { name: "client", id: "c1" }, tab: "notes" }); fns.render();
  fns.openPost("t1", "r1", "p1"); await tick();
  assert.deepStrictEqual([$("vPost").hidden, $("barHome").hidden], [false, true], "a conversation opened from her Coaching tab: Back alone, as before");
});

test("her gym's videos, pictures and notes are notifications too (Record your gym, v351): the copper camera's words, and a tap opens the gym's conversation", async () => {
  setup({ gym: true });
  const gyms = fns.inboxItems().filter((it) => it.t.kind === "gym");
  assert.deepStrictEqual(gyms.map((it) => it.c.id + ":" + it.k), ["c2:vid", "c2:vid", "c2:note"], "her gym video, picture and note, newest first");
  assert.deepStrictEqual(gyms.map((it) => fns.ibWords(it).lead + (fns.ibWords(it).rest ? fns.ibWords(it).sep + fns.ibWords(it).rest : "")), ["Gym video: Hotel gym this week.", "Gym picture", "Gym note: Dumbbells to 50 lb, one cable machine."], "in words");
  assert.strictEqual($("barInboxN").textContent, "7", "counted with the rest");
  fns.openInbox(); fns.inboxTap(gyms[0]); await tick();
  assert.deepStrictEqual([app.get().view.name, app.get().view.id, app.get().tab, $("vPost").hidden, $("barHome").hidden], ["client", "c2", "notes", false, false], "the gym's conversation, on Jordan's page, Back and the home button");
  assert.strictEqual(fns.inboxItems().some((it) => it.t.kind === "gym" && it.x && it.x.post && it.x.post.id === "g1"), false, "read there: out of the list");
});

test("a paused client is left out, as the Clients list leaves her dot out (round 1, A5: her planned workouts went \"missed\" every day)", () => {
  setup(); maps.clients.get("c3").paused = true; fns.render();
  assert.strictEqual(fns.inboxItems().some((it) => it.c.id === "c3"), false, "Sam paused: his finished workout is not in the list");
  assert.strictEqual($("barInboxN").textContent, "3", "nor in the count");
});

test("Clear leaves a paused client's news unread: it clears what the list shows (round 2, R2-2: her note, never listed, went read, and her Coaching tab's Unread empty)", () => {
  setup(); maps.trainings.get("t1").rows[0].posts.push({ id: "p9", at: ago(5), by: "client", text: "I hurt my back, pausing for two weeks." });
  maps.clients.get("c1").paused = true; fns.render();
  assert.strictEqual(fns.inboxItems().some((it) => it.c.id === "c1"), false, "Alex paused: nothing of his in the list");
  const newOf = (id) => { const n = fns.clientNews(maps.clients.get(id)); return n.notes.length + n.workouts.length + n.others.length; };
  const before = newOf("c1");
  assert.strictEqual(before, 3, "his note, his video and the new note are his news");
  fns.openInbox(); fns.inboxClear();
  assert.deepStrictEqual(kinds(), [], "the list is empty: everything it showed is read");
  assert.strictEqual(newOf("c1"), before, "his news stays new, for his own Coaching tab");
  assert.strictEqual(newOf("c2") + newOf("c3"), 0, "the others' news, listed, went read");
  fns.closeInbox();
});

test("the list opens on the newest each time, never where it was left (round 2, on the simulator: it came back scrolled down)", () => {
  setup(); fns.openInbox(); $("inboxBody").scrollTop = 900; fns.closeInbox();
  fns.openInbox(); assert.strictEqual($("inboxBody").scrollTop, 0); fns.closeInbox();
  fns.openInbox(); $("inboxBody").classList.add("sh-moved"); fns.closeInbox(); fns.openInbox();
  assert.strictEqual($("inboxBody").classList.contains("sh-moved"), false, "reopened at its top, a slide down closes it again (round 2's note: within a second of a scroll it bounced the list)"); fns.closeInbox();
});

test("a workout deleted on his iPad while he is on it from a notification: the page drops to Clients and the trip ends there (round 2, R2-6: the trail stayed, and a banner for her later showed the home circle beside its Clients link)", async () => {
  setup(); fns.openInbox(); fns.inboxTap(fns.inboxItems().find((it) => it.k === "done")); await tick(); await tick();
  assert.deepStrictEqual([app.get().view.name, fns.inboxState().trail], ["training", "c3"], "on Sam's finished workout, from the tray");
  maps.trainings.delete("t3"); fns.render(); await tick();
  assert.deepStrictEqual([app.get().view.name, fns.inboxState().trail], ["clients", null], "deleted elsewhere: Clients, and the trip is over");
});

test("the markup: the tray right of Messages, the home button right of Back, one cross only on the list, Clear at its right, the slide down", () => {
  assert.match(html, /id="navDone" type="button" aria-label="Done" hidden><svg[^>]*><path[^>]*\/><\/svg><\/button><div class="bar-pill" id="barPill" role="group" aria-label="Clients" hidden><button class="bp-half bp-more" id="barMore"[^>]*>[\s\S]*?<\/button><button class="bp-half bar-inbox" id="barInbox"/, "the tray last in the bar (it shows only on the Clients page, alone at the right: Messages, the filter and Select keep their places right of Messages); v372: the \u2026 then the tray, one glass pill (his pick, 10 Dec 2026)");
  assert.match(html, /<span id="backLabel"><\/span><\/button>\s*<button class="disc hdr-disc bar-msg bar-home" id="barHome"/, "the home circle right after Back");
  const sheet = html.slice(html.indexOf('id="inboxSheet"'), html.indexOf('id="postSheet"'));
  assert.strictEqual((sheet.match(/class="pv-x"/g) || []).length, 1, "one cross, the close, on the left");
  assert.match(sheet, /<button class="pv-edit" id="inboxClear" type="button" hidden>Clear<\/button>/, "\"Clear\", in the sheet corner's glass");
  assert.match(sheet, /No New Notifications/);
  assert.match(html, /\.bar > \.bar-home:has\(~ \.view-seg:not\(\[hidden\]\)\) \{ margin-right: 0; \}/, "beside a workout's Coach | Client the status follows the two circles");
  assert.match(html, /\.bar-home:not\(\[hidden\]\) ~ \.view-seg:not\(\[hidden\]\) ~ #status \{ max-width: calc\(min\(340px, 50vw\) - 204px\); \}/, "and never runs under the centred switch (measured: none left on a 402-point phone, \"Saved\" between the home circle and the switch on the Mac)");
  assert.match(src, /\["inboxSheet", \(\) => closeInbox\(\)\]\]\) pullCloses\.set/, "the sheet closes with a slide down, as every sheet");
  // check round 1, lens B (measured in Chrome on the real page by the reviewer):
  assert.ok(html.includes(".bar-badge { position: absolute; left: auto; right: -8px; top: 0;"), "B1, B6: the count inside the bar's visible box (its top 3 were cut), growing to the left (99+ ran off the screen)");
  assert.ok(html.includes(".bar-home:not([hidden]) ~ .bar-thread:not([hidden]) { display: grid; grid-template-columns: minmax(56px, 1fr) minmax(0, auto) 1fr;"), "B2: a conversation's title leaves the home circle its room (R2-4: centred while it fits; measured in inbox-r2.test.js)");
  assert.ok(html.includes("@media (max-width: 370px) { .bar > .bar-home:has(~ .view-seg:not([hidden])) { display: none; } }"), "B3: on a 320-point phone the workout's … stays on the screen");
  assert.ok(html.includes("@media (min-width: 384px) { .bar-home:not([hidden]) ~ .view-seg:not([hidden]) ~ #status {"), "B4: below 384 the narrow row keeps its 12s");
  const b8 = html.indexOf(".sheet-bg#inboxSheet .ib-list, .sheet-bg#inboxSheet .ib-list * { overscroll-behavior-y: auto; }"), none = html.indexOf(".sheet-bg:not(#pvSheet) .sheet, .sheet-bg:not(#pvSheet) .sheet *, .hq-ask .hq-sheet * { overscroll-behavior-y: none; }");
  assert.ok(b8 > none && none > 0, "B8: a wheel or trackpad over a row scrolls the list: the rule after the sheets' none, which weighs the same (round 2, R2-1: before it, it lost; the wheel itself: inbox-r2.test.js)");
});
