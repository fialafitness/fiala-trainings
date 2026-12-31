// The owner, 30 Dec 2026, of a note or video: "when I swipe back it takes me to the coaching tab .. general coaching tab ... i only want it to take me one sstep back
// .. from note to the notes tab .. from video to the videos tab etc". Opened from the Notes or Videos page, Back always went there; opened by an alert, Notifications,
// Unread or a message's banner over Coaching, it went past them, straight to Coaching. Now each of those opens it over the page that lists it (openOnList in main.js),
// in the coach's view and in the clients' app: Back is Notes from a note, Videos from a video or a picture, then Coaching, then the coach's Clients page.
// The real page in headless Chrome (back-list-probe.mjs), ten parts, three at a time.
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const probe = path.join(path.dirname(fileURLToPath(import.meta.url)), "back-list-probe.mjs");
const part = (name) => new Promise((res) => execFile(process.execPath, [probe, name], { encoding: "utf8", timeout: 240000, maxBuffer: 1 << 26 }, (e, out) => { try { res(JSON.parse(String(out).trim().split("\n").pop())); } catch (_) { res({ error: String(e || out).slice(0, 600) }); } }));
const [[C, T, D], [H, O, S, P, M], [W, K]] = await Promise.all([["coach", "tab", "sides"], ["hers", "odd", "closed", "trips", "mac"], ["swipe", "kept"]].map(async (names) => { const got = []; for (const n of names) got.push(await part(n)); return got; }));
const LIST = { note: "Notes", typed: "Notes", gymNote: "Notes", video: "Videos", picture: "Videos", gymVideo: "Videos" };   // a note typed on the exercise's card is a note too
const way = (o, k, want) => assert.deepStrictEqual(o[k] && o[k].way, want, k + ": " + JSON.stringify(o[k]));

test("the coach's view: a note opened by its alert, Notifications or Unread goes back to Notes, a video or a picture to Videos, then to Coaching, then to Clients", () => {
  assert.ok(!C.error, C.error);
  for (const from of ["alert", "inbox", "unread"]) for (const n of from === "alert" ? Object.keys(LIST) : ["note", "video", "typed"]) { way(C, from + " " + n, ["post", LIST[n], "Coaching", "Clients"]); assert.deepStrictEqual(C[from + " " + n].says.slice(0, 2), [LIST[n], "Back"], "where Back says it goes"); }
});

test("a message's banner tapped over Coaching, the Clients page or another client's workouts: the same steps, then the page it was tapped on; over that client's own Workouts tab, Back is that tab as before", () => {
  way(C, "banner here", ["post", "Notes", "Coaching", "Clients"]);
  for (const n of ["note", "video"]) { way(C, "banner clients " + n, ["post of c2", LIST[n] + " of c2", "Coaching of c2", "Clients"]); way(C, "banner " + n, ["post of c2", LIST[n] + " of c2", "Coaching of c2", "Workouts"]); }
  way(C, "banner workouts", ["post", "Workouts", "Clients"]);
});

test("the page Back lands on: every chat from its top, the one just read with no dot, the others as they were; opened from that page itself, as before", () => {
  const rows = (k) => C[k].list.rows, NOTES = ["Plank *", "Back Squat *", "Lunge *", "Gym *"], VIDEOS = ["Plank *", "Leg Press *", "Gym *"], read = (l, name) => l.map((x) => (x === name + " *" ? name : x));
  for (const [k, l, name] of [["alert note", NOTES, "Back Squat"], ["alert typed", NOTES, "Lunge"], ["alert gymNote", NOTES, "Gym"], ["unread note", NOTES, "Back Squat"], ["inbox typed", NOTES, "Lunge"], ["alert video", VIDEOS, "Leg Press"], ["alert picture", VIDEOS, "Plank"], ["alert gymVideo", VIDEOS, "Gym"], ["inbox video", VIDEOS, "Leg Press"]]) { assert.deepStrictEqual(rows(k), read(l, name), k); assert.strictEqual(C[k].list.y, 0, k); }
  for (const [k, l, name] of [["page note", NOTES, "Back Squat"], ["page video", VIDEOS, "Leg Press"]]) { way(C, k, ["post", LIST[k.slice(5)], "Coaching", "Clients"]); assert.deepStrictEqual(rows(k), read(l, name), k); }
});

test("from Notifications the round home button stays beside Back on the note and on the page that lists it, and is gone on Coaching; from anywhere else there is none", () => {
  for (const n of ["note", "video", "typed"]) { assert.deepStrictEqual([C["inbox " + n].home, C["inbox " + n].list.home], [[true, false, false], true], n); assert.deepStrictEqual([C["unread " + n].home, C["unread " + n].list.home], [[false, false, false], false], n); }
});

test("the clients' app: the coach's note, video or note on a card, opened by its alert, Unread or a banner over Coaching: back to Notes or Videos, then to Coaching", () => {
  assert.ok(!H.error, H.error);
  for (const from of ["alert", "unread"]) for (const n of ["note", "video", "typed"]) way(H, from + " " + n, ["post", LIST[n], "Coaching"]);
  way(H, "banner here", ["post", "Notes", "Coaching"]); way(H, "banner workouts", ["post", "Workouts"]); for (const n of ["note", "video"]) way(H, "page " + n, ["post", LIST[n], "Coaching"]);
  assert.deepStrictEqual([H["unread note"].list.rows, H["unread typed"].list.rows, H["alert video"].list.rows], [["Back Squat", "Plank", "Lunge *", "Gym"], ["Back Squat *", "Plank", "Lunge", "Gym"], ["Leg Press", "Plank", "Gym"]]);
});

test("Only You left on, or the filter: the list Back lands on holds the note just read, on the client's side with every chat", () => {
  assert.ok(!O.error, O.error);
  assert.deepStrictEqual(O.own[0], { side: true, rows: ["Prefers mornings"] }); assert.deepStrictEqual([O.own[1].way, O.own[1].list.rows], [["post", "Notes", "Coaching"], ["Plank *", "Back Squat", "Lunge *", "Gym *"]]);
  assert.deepStrictEqual(O.ownVideos[0], { side: true, rows: [] }); assert.deepStrictEqual([O.ownVideos[1].way, O.ownVideos[1].list.rows], [["post", "Videos", "Coaching"], ["Plank *", "Leg Press", "Gym *"]]);
  assert.deepStrictEqual(O.gym[0], ["Gym *"]); assert.deepStrictEqual([O.gym[1].way, O.gym[1].list.rows], [["post", "Videos", "Coaching"], ["Plank *", "Leg Press", "Gym *"]]);
});

test("around it: its workout by the name at the top, the chat gone meanwhile, a second alert, one already open, a note gone as it is tapped, and Coaching where it was scrolled", () => {
  way(O, "workout", ["training t4", "post", "Videos", "Coaching", "Clients"]);
  assert.strictEqual(O.gone[0], "Notes", "taken back while it was open: the page that listed it"); assert.deepStrictEqual(O.gone[1].way, ["Notes", "Coaching", "Clients"]);
  way(O, "second", ["post", "Videos", "Coaching", "Clients"]); way(O, "already", ["post", "Notes", "Coaching", "Clients"]); assert.deepStrictEqual([O.none, O.late], ["Coaching", "Coaching"], "no conversation any more: Coaching stays, never the list alone");
  assert.deepStrictEqual(O.place, { deep: true, list: 0, there: true, at: "Coaching" }, "Notes from its top, then Coaching where the row was tapped");
});

test("a message's banner over an open conversation: Back is the page that lists the new one (Videos from a video, over a note too), then Coaching where it stood; over the list page itself, that page as before", () => {
  way(O.over, "video", ["post", "Videos", "Coaching"]); way(O.over, "note", ["post", "Notes", "Coaching"]); way(O.over, "onVideo", ["post", "Notes", "Coaching"]); way(O.over, "list", ["post", "Notes", "Coaching"]);
  assert.deepStrictEqual([O.over.there, O.over.noteThere], [true, true]);
});

test("from Notifications, the list's buttons on every iPhone's width and at the largest Text Size: none past the edge, the round home button where it has its room, in the swipe's picture of the bar too", () => {
  for (const [k, home] of [["320 17", false], ["375 17", false], ["375 26", false], ["390 17", true], ["390 26", true], ["402 26", true], ["402 17", true]]) assert.deepStrictEqual([O.narrow[k].at, O.narrow[k].home, O.narrow[k].ids.filter((x) => x !== "barHome"), O.narrow[k].past <= 0], ["Notes", home, ["back", "barMsg", "coachFilter", "selBtn"], true], k + ": " + JSON.stringify(O.narrow[k]));
  for (const [w, home] of [[402, true], [375, false]]) { const [to, copies, landed] = W.homes[w]; assert.ok(to === "Notes" && landed === home && copies.length && copies.every((x) => x === home), w + ": " + JSON.stringify(W.homes[w])); }
});

// the app's own swipe (the Home Screen app's, a Mac's trackpad): the page under the finger is a picture taken as that page was left
const swiped = (o, k, tos) => { assert.ok(Array.isArray(o[k]), k + ": " + JSON.stringify(o[k])); const s = o[k].filter((x) => typeof x !== "string"); assert.deepStrictEqual(s.map((x) => x.to), tos, k); s.forEach((x, n) => { assert.ok(x.on && x.under && x.under.length, k + " " + (n + 1) + ": a page under the finger"); assert.deepStrictEqual(x.under, x.land, k + " " + (n + 1) + ": the very page it lands on"); assert.strictEqual(x.bar, Math.min(1, x.y / 12), k + " " + (n + 1) + ": its bar as over the place it lands at"); }); };
test("the swipe back shows the page it lands on, each row in its place, no dot on the one just read, the videos' little pictures in: both steps, both views", () => {
  assert.ok(!W.error, W.error);
  for (const [k, l] of [["alert note", "Notes"], ["alert video", "Videos"], ["inbox video", "Videos"], ["unread note", "Notes"], ["page video", "Videos"], ["her alert video", "Videos"], ["her unread note", "Notes"]]) swiped(W, k, [l, "Coaching"]);
  swiped(W, "banner", ["Notes of c2", "Coaching of c2", "Workouts"]);
  const small = (k, n) => W[k][n].under.flatMap((x) => x.rows).filter((r) => r.endsWith("picture")).map((r) => r.split(" | ").pop()); assert.deepStrictEqual([small("alert video", 0), small("inbox video", 0)], [["picture", "picture", "picture"], ["picture", "picture", "picture"]]);
  assert.deepStrictEqual(W["page video"][0].marks, ["in", "in", "in"], "those already in are the very ones loaded, never asked for again under the finger");
});

test("changed while the conversation was open (an answer sent, a note that came, his own note's words): the list under the finger is already as it lands, its order, words and dots, with its filter and its side", () => {
  for (const k of ["changed unread", "changed filter", "changed own"]) swiped(W, k, ["Notes", "Coaching"]);
  const rows = (k) => W[k][0].under.flatMap((x) => x.rows).map((r) => r.split(" | ")).map((r) => [r[0], r[1], r[4]]);
  assert.deepStrictEqual(rows("changed unread"), [["Lunge", "And now?", "dot"], ["Back Squat", "You: Take it lighter", ""], ["Plank", "Picture: Is my back flat?", "dot"], ["Gym", "They have one rack", "dot"]]);
  assert.deepStrictEqual(rows("changed filter"), [["Lunge", "And now?", "dot"], ["Back Squat", "You: Take it lighter", ""], ["Plank", "Picture: Is my back flat?", "dot"]], "Exercises");
  assert.deepStrictEqual(rows("changed own").map((r) => r[0]), ["Prefers evenings"]);
});

test("another client's message opened over a list with its filter on (over a conversation opened from it, over that one's workout): back step by step, the list as it was left, the bar's filter lit with it, under the finger too", () => {
  assert.ok(!K.error, K.error); const LEFT = ["Plank", "Back Squat", "Lunge"];   // (on Exercises: no Gym)
  for (const [k, on, theirs = "plain"] of [["kept list", []], ["kept both", [], "lit"], ["kept chat", ["post"]], ["kept workout", ["training t4", "post"]]]) {
    swiped(K, k, ["Notes of c2", "Coaching of c2", ...on, "Notes", "Coaching"]); const last = K[k].at(-2);
    assert.deepStrictEqual(last.land.flatMap((x) => x.rows).map((r) => r.split(" | ")[0]), LEFT, k); assert.deepStrictEqual([last.lit, new Set(last.lits)], ["lit", new Set(["lit"])], k + ": the filter"); assert.deepStrictEqual([K[k][0].lit, new Set(K[k][0].lits)], [theirs, new Set([theirs])], k + ": the other client's own list, with every chat till its own filter is picked");
  }
});

test("a conversation the swipe goes back to (from the workout opened out of it, or from another client's message) comes in with its answer box at the foot, the words waiting in it too", () => {
  for (const [k, n] of [["kept chat", 2], ["kept workout", 3]]) { const { to, under } = K[k][n]; assert.deepStrictEqual([to, under.filter((x) => x.id === "post-compose").map((x) => x.seg)], ["post", [["Answer Jane", "Try it slower"]]], k); }
});

const names = (x) => x.flatMap((s) => s.rows).map((r) => r.split(" | ")[0]), sides = (x) => x.flatMap((s) => s.seg);
test("Only You left on, on Videos and on Notes, under another client's message (over a conversation opened there too): back step by step, Only You still on, under the finger too", () => {
  assert.ok(!D.error, D.error); const NOTES = ["Prefers mornings", "Own note 0", "Own note 1"];
  for (const [k, l, rows, ...on] of [["own videos", "Videos", ["Own Video 0", "Own Video 1"], "post"], ["own notes", "Notes", NOTES, "post"], ["own list", "Notes", NOTES]]) { swiped(D, k, [l + " of c2", "Coaching of c2", ...on, l, "Coaching"]); const { land } = D[k].at(-2); assert.deepStrictEqual([names(land), sides(land).map((x) => x.replace(", dot", ""))], [rows, ["With Jane", "Only You, on"]], k); }
});

test("Videos on Gym under another client's message: the same; the list left scrolled, a message of its own client's opened inside that trip: it stands where it was left; the conversation left over Only You emptied meanwhile: Only You", () => {
  assert.ok(!P.error, P.error); const last = (k) => P[k].at(-2), top = (x) => Number(x[0].rows[0].split(" | ")[2]);
  swiped(P, "gym", ["Videos of c2", "Coaching of c2", "Videos", "Coaching"]); assert.deepStrictEqual([names(last("gym").land), last("gym").lit, new Set(last("gym").lits)], [["Gym"], "lit", new Set(["lit"])]);
  swiped(P, "inside", ["Notes", "Coaching", "post of c2", "Notes of c2", "Coaching of c2", "Notes", "Coaching"]); assert.deepStrictEqual([top(P.inside[0].under) - top(last("inside").under), P.inside[0].bar, last("inside").bar], [700, 0, 1], "from its top inside the trip; where it was left at the end");
  swiped(P, "emptied", ["Videos of c2", "Coaching of c2", "Videos", "Coaching"]); assert.deepStrictEqual([names(last("emptied").land), sides(last("emptied").land), new Set(last("emptied").lits)], [["Own Video 0", "Own Video 1"], ["With Jane", "Only You, on"], new Set(["away"])]);
});

test("a note written with the round + on the client's side of Notes: the swipe back shows Only You, its new note first, the page it lands on, with the dot for what the client wrote", () => {
  swiped(D, "plus", ["Notes", "Coaching"]); assert.deepStrictEqual([names(D.plus[0].under), sides(D.plus[0].under)], [["Bring the belt", "Prefers mornings", "Own note 0", "Own note 1"], ["With Jane, dot", "Only You, on"]]);
});

test("the same from a list left scrolled: Only You at its top, the bar over it plain; and an alert's video, another client's video looked at over it: Videos comes back with every little picture in", () => {
  assert.ok(!P.error, P.error); swiped(P, "plus deep", ["Notes", "Coaching"]); assert.deepStrictEqual([sides(P["plus deep"][0].land), P["plus deep"][0].y], [["With Jane, dot", "Only You, on"], 0]);
  swiped(P, "late", ["Videos of c2", "Coaching of c2", "post", "Videos"]); assert.deepStrictEqual(P.late.at(-1).under[0].rows.map((r) => r.split(" | ")[5]), ["picture", "picture", "picture"]);
});

test("that trip's own link back (\u2039 Jane) lands on the list with its filter on too, after a reload as well", () => {
  for (const k of ["link", "link kept"]) assert.deepStrictEqual(D[k], ["post of c2", "Videos", [true, "Filter: Gym", ["Gym *"]]], k);
});

test("on a computer, a note or a video clicked in Notifications or Unread, or opened by an alert, then two fingers on the trackpad: the same two steps, the page under them the one it lands on", () => {
  assert.ok(!M.error, M.error); for (const n of ["inbox note", "alert note"]) swiped(M, n, ["Notes", "Coaching"]); swiped(M, "unread video", ["Videos", "Coaching"]);
});

test("Fiala closed and started by the alert: the swipe back has its page under the finger there too, step by step to Clients", () => {
  assert.ok(!S.error, S.error); for (const [k, l] of [["note", "Notes"], ["video", "Videos"]]) { assert.strictEqual(S[k][0], "post", k); swiped(S, k, [l, "Coaching", "Clients"]); }
});

test("as a conversation slides under the finger, its words and its answer box stay where they stand on the screen, the talk short or long, at its end or scrolled up, the keyboard just going too; so does the chip back to the page left", () => {
  const Q = W.pins, long = (x) => x.rest.slice(-2).map((r) => +r[0].match(/Words number (\d+)/)[1]); assert.deepStrictEqual(Object.fromEntries(Object.entries(Q).map(([k, x]) => [k, x.rest.slice(0, -2).map((r) => r[0])])), { short: ["box"], end: ["box"], up: ["box"], keys: ["box"], trip: ["box", "chip"] });
  assert.deepStrictEqual([long(Q.end)[1], long(Q.keys)[1], long(Q.up)[1] < 29, long(Q.up)[0] > 0], [29, 29, true, true]); assert.strictEqual(W.own, true, "the keyboard gone, the finger still on the words: in their own scroll");
  for (const [k, x] of Object.entries(Q)) {
    const as = (y, n) => { assert.deepStrictEqual(y.map((r) => r[0]), x.rest.map((r) => r[0]), k + n); assert.ok(y.every((r, i) => Math.abs(r[1] - x.rest[i][1]) <= (k === "keys" ? 2 : 0)), k + n + ": " + JSON.stringify([x.rest, y])); };   // (back from a scroll of their own the words stand on whole points)
    as(x.mid, ", under way"); as(x.back, ", let go"); const by = x.mid.map((r, i) => r[2] - x.rest[i][2]); assert.ok(by.every((d) => d > 150 && d === by[0]), k + ", across, with the page: " + by); assert.ok(x.back.every((r, i) => r[2] === x.rest[i][2]) && /^post/.test(x.at), k + ": " + x.at);
  }
});

test("a phone's or browser's own Back: one step at a time too, each a step of its history", () => {
  assert.ok(!T.error, T.error);
  for (const [k, l] of [["alert note", "Notes"], ["alert video", "Videos"], ["inbox note", "Notes"], ["unread video", "Videos"]]) assert.deepStrictEqual(T[k], ["post 3", l + " 2", "Coaching 1", "Clients 0"], k);
  assert.deepStrictEqual([T.adds, T.drawn], [["Coaching", "Notes Plank *, Back Squat, Lunge *, Gym *"], "post"], "a phone's browser has the very page of each step in its own picture, Notes too, the note about to open read"); assert.deepStrictEqual([T.held, T.heldInbox], [[true, "post", T.adds], [true, "post", T.adds[1]]], "the row held, its lifted copy tapped: the same, in Notifications too"); assert.ok(T.beats.length === 2 && T.beats.every((x) => x >= 45), "and the list up for a moment longer than the two frames that draw it, or Safari's own picture is still the page before: " + T.beats); assert.deepStrictEqual(T.straight, ["post"], "an alert opens straight on the note");
  assert.deepStrictEqual(T.twice.slice(0, 2), ["post", "Back Squat"], "a row pressed twice on a slow phone: its own note"); assert.ok(T.twice[2] && T.twice[2] !== "Back Squat", "(another chat lies under the finger on the list drawn for a moment: " + T.twice[2] + ")");
  assert.deepStrictEqual(T.banner, ["post of c2 4", "Notes of c2 3", "Coaching of c2 2", "Workouts 1", "Clients 0"]);
  assert.deepStrictEqual([T["her unread note"], T["her alert video"]], [["post 2", "Notes 1", "Coaching 0"], ["post 2", "Videos 1", "Coaching 0"]]);
});
