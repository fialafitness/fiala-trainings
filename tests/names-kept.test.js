// v415. His ask of 30 Dec 2026: "Make exercise database and the exercise show match too": an exercise is Dumbbell Bench Press in the Exercise Database and wherever a workout
// shows it. What a workout keeps is never rewritten for that: his clients' months of "Dumbbell bench press" stay as they were saved, are shown through titled (util.js) and are
// matched as before by letters and digits alone (squash). These go through the database, a kept name, the exercise's page, an alternative, Progress and the reasons.
// names-shown.test.js opens every page of both views with such names, and types into the exercise's page. On v414 all but the second fail (that one guards what must not break).
import fs from "node:fs"; import { test, assert } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { NAMES, VIDEOS, ALIASES } from "../app/catalog.js"; import * as model from "../app/model.js"; import * as util from "../app/util.js";
const app = await load(), { fns, maps } = app, { squash, titled } = util, { reasonText, liftsOf } = model, $ = (id) => document.getElementById(id);
const coach = () => { const sb = makeSupabase(); app.reset(); app.set({ sb, signedIn: true, clientMode: false, backend: fns.cloudBackend }); maps.hiddenKeys.clear(); maps.customNames.clear(); maps.customVideos.clear(); maps.customSubs.clear(); fns.refreshNames(); return sb; };
const ops = (sb, table) => sb.log.filter((l) => l.table === table).map((l) => l.op), KEPT = "Dumbbell bench press", SHOWN = "Dumbbell Bench Press";
const W = (id, name, more = {}) => ({ id, clientId: "c1", title: "Upper Body", date: "2026-10-01", rows: [{ id: id + "-1", num: "1", name, sets: 3, reps: "8", ...more }] });

test("the Exercise Database: every name, every name a video hangs on and every name an old spelling leads to has the capitals, and no two names are one exercise", () => {
  assert.ok(NAMES.length > 1700 && Object.keys(VIDEOS).length > 1000 && Object.keys(ALIASES).length > 700, "(the lists are there)");
  assert.ok(NAMES.includes(SHOWN) && NAMES.includes("Back Extension with EZ Bar Behind Head"), "Dumbbell Bench Press, with the little words small");
  assert.deepStrictEqual(NAMES.filter((n) => titled(n) !== n), [], "after adding names: node tools/title_names.mjs");
  assert.deepStrictEqual(Object.keys(VIDEOS).filter((n) => titled(n) !== n), []); assert.deepStrictEqual(Object.values(ALIASES).filter((n) => titled(n) !== n), []);
  assert.strictEqual(new Set(NAMES.map(squash)).size, NAMES.length, "no two names are one exercise");
  const names = new Set(NAMES); assert.deepStrictEqual(Object.keys(VIDEOS).filter((n) => !names.has(n)), [], "a video hangs on a name of the list"); assert.deepStrictEqual(Object.values(ALIASES).filter((n) => !names.has(n)), [], "an old spelling leads to a name of the list");
});

test("a workout that has kept \"Dumbbell bench press\" is the Database's exercise: known, its video, the line he chose for it; it is found, and never offered as a new one", async () => {
  const sb = coach(); assert.ok(NAMES.some((n) => squash(n) === squash(KEPT)));
  assert.strictEqual(fns.knownName(KEPT), true); assert.strictEqual(fns.videoForName(KEPT), VIDEOS[NAMES.find((n) => squash(n) === squash(KEPT))]); assert.ok(fns.videoForName(KEPT), "(it has one)");
  assert.strictEqual(await fns.saveSub(squash(KEPT), "neutral grip", null), null); assert.strictEqual(fns.subtitleFor(KEPT), "neutral grip"); assert.strictEqual(fns.subtitleFor(SHOWN), "neutral grip");
  assert.strictEqual(await fns.addCustomName(KEPT), true); assert.deepStrictEqual(ops(sb, "ft_exercises"), [], "no second one in small letters");
  assert.strictEqual(fns.exerciseMatches("dumbbell bench press").filter(([, k]) => k === squash(KEPT)).length, 1, "once in the list");
});

test("an exercise of his own, kept in small letters, reads with capitals in the Database; a new one is written with them", async () => {
  const sb = coach(); maps.customNames.set("zebrawalkwithband", "Zebra walk with band"); fns.refreshNames();
  assert.ok(fns.allNames().includes("Zebra Walk with Band") && !fns.allNames().includes("Zebra walk with band"));
  assert.strictEqual(maps.customNames.get("zebrawalkwithband"), "Zebra walk with band", "what is kept stays");
  assert.strictEqual(await fns.addCustomName("giraffe hold on toes"), true); assert.strictEqual(maps.customNames.get("giraffeholdontoes"), "Giraffe Hold on Toes"); assert.deepStrictEqual(ops(sb, "ft_exercises"), ["upsert"]);
});

test("an exercise's page opened from a name kept in small letters: only its video changed, nothing is renamed and no workout is written; a new name goes into every workout with its capitals", async () => {
  const sb = coach(), mine = "Zebra walk with band", key = squash(mine); maps.customNames.set(key, mine); fns.refreshNames(); maps.trainings.set("t1", W("t1", mine)); maps.trainings.set("t2", W("t2", KEPT, { alts: [mine] }));
  try {
    fns.showExercise(mine, key); $("exVideo").value = "https://youtu.be/dQw4w9WgXcQ"; await fns.saveExercise();
    assert.ok(fns.videoForName(mine), "(the video is saved)"); assert.deepStrictEqual(ops(sb, "ft_exercises"), [], "its name is not written again");
    assert.deepStrictEqual([maps.trainings.get("t1").rows[0].name, maps.trainings.get("t2").rows[0].name, maps.trainings.get("t2").rows[0].alts[0]], [mine, KEPT, mine], "the workouts keep what they had"); assert.strictEqual([...maps.dirty.keys()].filter((k) => k.startsWith("trainings/")).length, 0, "no workout is sent");
    fns.showExercise(mine, key); $("exName").value = "zebra march with band"; $("exSub").value = ""; await fns.saveExercise();
    assert.ok(fns.allNames().includes("Zebra March with Band"), "written with capitals: " + fns.allNames().filter((n) => /zebra/i.test(n)).join(", "));
    assert.deepStrictEqual([maps.trainings.get("t1").rows[0].name, maps.trainings.get("t2").rows[0].name, maps.trainings.get("t2").rows[0].alts[0]], ["Zebra March with Band", KEPT, "Zebra March with Band"], "the exercise he renamed, everywhere; the other one untouched");
  } finally { fns.leaveSettings(); }
});

test("the exercise's page left with a video link pasted and no Done, its name still in small letters (as the version before kept it over the update), or small letters typed over the name: the link is saved, nothing is renamed and no workout is written", async () => {
  const sb = coach(), mine = "Zebra walk with band", key = squash(mine), bk = squash(KEPT), kept = fns.keptMaps().keptText; maps.customNames.set(key, mine); fns.refreshNames(); maps.trainings.set("t1", W("t1", mine)); maps.trainings.set("t2", W("t2", KEPT)); maps.dirty.clear();
  const still = (at) => { assert.deepStrictEqual(ops(sb, "ft_exercises"), [], at + ": no name is written"); assert.deepStrictEqual([maps.trainings.get("t1").rows[0].name, maps.trainings.get("t2").rows[0].name], [mine, KEPT], at + ": the workouts keep what they had"); assert.strictEqual([...maps.dirty.keys()].filter((k) => k.startsWith("trainings/")).length, 0, at + ": no workout is sent"); };
  try {
    for (const [name, k, link] of [[mine, key, "dQw4w9WgXcQ"], [KEPT, bk, "aBcDeFgHiJk"]]) {
      kept.set("exercise:" + k, JSON.stringify({ name, sub: "", video: "https://youtu.be/" + link })); fns.showExercise(name, k);
      assert.deepStrictEqual([$("exName").value, $("exVideo").value], [titled(name), "https://youtu.be/" + link], "back on its page: the name with its capitals, the link he pasted"); await fns.saveExercise(); assert.strictEqual(fns.videoForName(name), link, "the link is saved"); still(name + ", kept");
      fns.showExercise(name, k); $("exName").value = name.toLowerCase(); $("exVideo").value = "https://youtu.be/ZyXwVuTsRqP"; await fns.saveExercise(); assert.strictEqual(fns.videoForName(name), "ZyXwVuTsRqP"); still(name + ", typed small");
    }
    const two = "Zebra row, band on feet", tk = squash(two); maps.customNames.set(tk, two); fns.refreshNames(); maps.trainings.set("t3", W("t3", two)); fns.showExercise(two, tk); assert.deepStrictEqual([$("exName").value, $("exSub").value], ["Zebra Row", "Band on Feet"]);
    $("exName").value = two; $("exSub").value = ""; await fns.saveExercise(); assert.strictEqual(fns.subtitleFor(two), "", "one line now, as he chose"); assert.strictEqual(maps.trainings.get("t3").rows[0].name, two); still("only where its second line begins changed");
  } finally { kept.clear(); fns.leaveSettings(); }
});

test("an old spelling is the exercise it leads to in any capitals (his own \"Barbell one-arm row\" is now written Barbell One-Arm Row): one line of Progress, its Last time, its video; and two names in other letters are one only letter for letter", () => {
  coach(); const OLD = "Barbell one-arm row", NOW = "Barbell Single-Arm Row"; assert.strictEqual(ALIASES[OLD], NOW, "(the list still leads there)"); assert.notStrictEqual(titled(OLD), OLD);
  assert.deepStrictEqual(Object.keys(ALIASES).filter((a) => [a, titled(a), a.toUpperCase()].some((x) => fns.liftKey(x) !== squash(ALIASES[a]) || fns.videoForName(x) !== fns.videoForName(ALIASES[a]))), [], "every old spelling: one exercise, one video"); assert.ok(fns.videoForName(titled(OLD)), "(it has one)");
  maps.clients.set("c1", { id: "c1", name: "Jane Sample", unit: "lb", notes: {} }); const done = (id, day, name, w) => ({ ...W(id, name, { weights: [w, w, w], repsDone: ["8", "8", "8"], done: true, setsDone: 3, doneSets: 3 }), date: day, completedAt: day + "T18:00:00.000Z", createdAt: day + "T08:00:00.000Z" });
  for (const t of [done("a", "2026-10-01", NOW, "40"), done("b", "2026-10-08", titled(OLD), "45")]) maps.trainings.set(t.id, t);
  assert.deepStrictEqual([...fns.loggedExercises(maps.clients.get("c1")).values()].map((e) => e.count), [2], "one exercise, done twice"); const last = (name) => fns.lastWeights({ ...W("n", name), date: "2026-10-15", createdAt: "2026-10-15T08:00:00.000Z" }, { id: "n-1", name, sets: 3, reps: "8" });
  assert.deepStrictEqual([last(NOW), last(OLD), last(titled(OLD))].map((x) => x && x.weights), [["45", "45", "45"], ["45", "45", "45"], ["45", "45", "45"]], "Last time, whichever way it is written");
  assert.ok(!/(?:squash|loose|looseKey)\(ALIASES\[(?!o\])/.test(fs.readFileSync(new URL("../app/main.js", import.meta.url), "utf8")), "no reading by the old spelling's own letters is left (the card's Best and its video too)");
  assert.deepStrictEqual([["Bench press", "Bench Press"], ["Push-up", "push up"], ["\u0416\u0438\u043c", "\u0416\u0438\u043c"], ["\u0416\u0438\u043c", "\u0422\u044f\u0433\u0430"], ["\u0416\u0438\u043c", ""], ["", ""]].map(([a, b]) => fns.sameName(a, b)), [true, true, true, false, false, true], "an alternative and the exercise itself");
});

test("one exercise kept in two spellings is one line of Progress, in capitals; a reason is shown with capitals and kept as it was", () => {
  const done = (id, day, name) => ({ ...W(id, name, { weights: ["40", "40", "40"], repsDone: ["8", "8", "8"], done: true, setsDone: 3 }), date: day, completedAt: day + "T18:00:00.000Z" });
  const L = [...liftsOf([done("a", "2026-10-01", SHOWN), done("b", "2026-10-08", KEPT)], squash, "2026-10-20", "lb").values()]; assert.deepStrictEqual([L.length, L[0].name, L[0].points.length], [1, SHOWN, 2]);
  assert.deepStrictEqual(["No time", "Rest day", "Short on time", "Injury", "my knee hurts", "", null].map(reasonText), ["No Time", "Rest Day", "Short on Time", "Injury", "my knee hurts", "", ""]);
  coach(); maps.clients.set("c1", { id: "c1", name: "Jane Sample", notes: {} }); const t = { ...W("t1", KEPT), skippedAt: "2026-10-01T18:00:00.000Z", skipReason: "No time" }; maps.trainings.set("t1", t);
  assert.strictEqual(fns.ibWords({ k: "skip", t, c: maps.clients.get("c1"), id: "skip/t1" }).rest, "No Time"); assert.strictEqual(t.skipReason, "No time", "what is kept, counted and sent stays");
});

test("a package's own name is a title wherever it stands (\"10 sessions\" is 10 Sessions in his Notifications, his Unread and on her card), what he typed stays as he typed it, and the record keeps its letters", () => {
  coach(); const day = (n) => { const d = new Date(fns.today() + "T12:00:00"); d.setDate(d.getDate() + n); return fns.localIso(d); };
  const put = (name) => { maps.clients.set("c1", { id: "c1", name: "Jane Sample", unit: "lb", notes: { log: [] }, plan: { id: "pa", name, kind: "sessions", size: 10, startedOn: day(-60), adjust: 8 } }); return fns.inboxItems().filter((it) => it.k === "pk").map((it) => fns.ibWords(it)).map((w) => [w.lead, w.rest]); };
  assert.deepStrictEqual(put("10 sessions"), [["2 sessions left", "10 Sessions"]]); assert.strictEqual(maps.clients.get("c1").plan.name, "10 sessions");
  app.set({ view: { name: "client", id: "c1" }, tab: "workouts", renderedTraining: null }); fns.render(); assert.strictEqual($("planName").textContent, "10 Sessions");
  assert.deepStrictEqual(put("In-home sessions w/ Alex"), [["2 sessions left", "In-home sessions w/ Alex"]]); fns.render(); assert.strictEqual($("planName").textContent, "In-home sessions w/ Alex");
});
