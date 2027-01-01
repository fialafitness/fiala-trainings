// Notes on a client: the shape inside c.notes (a string = the old single note; { log: [...] } = the dated list).
import { uid } from "./util.js";

export const noteEntries = (c) => {
  const n = c && c.notes;
  const raw = n && typeof n === "object" && Array.isArray(n.log) ? n.log : [];
  const list = raw.filter((x) => x && typeof x === "object" && typeof x.text === "string")
    .map((x) => ({ id: String(x.id || uid()), at: x.at && !isNaN(new Date(x.at)) ? String(x.at) : null, text: x.text,
      workout: x.workout && typeof x.workout === "object" && x.workout.id ? { id: String(x.workout.id), title: String(x.workout.title || ""), date: String(x.workout.date || "") } : null,
      ex: x.ex && typeof x.ex === "object" && x.ex.id != null ? { id: String(x.ex.id), name: String(x.ex.name || "") } : null,
      video: x.video && typeof x.video === "object" ? { secs: Number(x.video.secs) || 0, w: Number(x.video.w) || 0, h: Number(x.video.h) || 0, type: x.video.type === "webm" ? "webm" : x.video.type === "jpg" || !(Number(x.video.secs) > 0) ? "jpg" : "mp4" } : null }));   // (v421: a picture of the coach's own stays one, also once a device still on v420 has read it and written "mp4" back: a picture has no length, a video always has)   // v338: a video of his own on it, only he sees (its files under "coach/<client id>/", 7 days: videos.js)   // v339: a note only he sees, written on an exercise (his card's sheet, Only you): the exercise it is on
  if (typeof n === "string" && n.trim()) list.push({ id: "legacy", at: null, text: n });
  return list;
};
// v337 (step 2, the owner's pick of 3 Dec 2026, "Notes stay forever"): { kept: [...] } beside the log holds the notes of a workout he deleted, his and hers,
// with the exercise and the workout they were on: { id, at, text, by: "client" | "coach", exercise, workout: { id, title, date } }. Each is kept until he deletes it.
export const keptOf = (n) => {
  const raw = n && typeof n === "object" && !Array.isArray(n) && Array.isArray(n.kept) ? n.kept : [];
  return raw.filter((x) => x && typeof x === "object" && typeof x.id === "string" && typeof x.text === "string" && x.workout && typeof x.workout === "object" && x.workout.id)
    .map((x) => ({ id: x.id, at: x.at && !isNaN(new Date(x.at)) ? String(x.at) : null, text: x.text, by: x.by === "coach" ? "coach" : "client", exercise: String(x.exercise || ""), workout: { id: String(x.workout.id), title: String(x.workout.title || ""), date: String(x.workout.date || "") } }));
};
export const packNotes = (list, kept) => ({ log: list.map((x) => ({ id: x.id === "legacy" ? uid() : x.id, at: x.at, text: x.text, ...(x.workout ? { workout: x.workout } : {}), ...(x.ex ? { ex: x.ex } : {}), ...(x.video ? { video: x.video } : {}) })), ...(kept && kept.length ? { kept: kept.map((x) => ({ ...x, workout: { ...x.workout } })) } : {}) });
const mergeKept = (mine, theirs, deletedNotes, base) => {            // kept notes never change: both devices' join, less what either deleted since the copy last read (or this one deleted, not yet saved)
  const a = keptOf(mine), b = keptOf(theirs), was = base == null ? null : new Set(keptOf(base).map((x) => x.id)), ia = new Set(a.map((x) => x.id)), ib = new Set(b.map((x) => x.id));
  const gone = new Set(theirs && typeof theirs === "object" && !Array.isArray(theirs) && Array.isArray(theirs.keptGone) ? theirs.keptGone.filter((x) => typeof x === "string") : []);   // v337 check round 4 (R4-1): her deletion on a workout he deleted (client_row_post_del) names the words it took out: they never come back from a copy here
  const out = a.filter((x) => !deletedNotes.has(x.id) && !gone.has(x.id) && !(was && was.has(x.id) && !ib.has(x.id)));
  for (const x of b) if (!ia.has(x.id) && !deletedNotes.has(x.id) && !gone.has(x.id) && !(was && was.has(x.id))) out.push(x);
  return out;
};
export const mergeNotes = (mine, theirs, deletedNotes, base) => {                          // another device saved first: keep both sets; what this device deleted stays deleted
  const a = noteEntries({ notes: mine }), b = noteEntries({ notes: theirs }), ids = new Set(a.map((x) => x.id));
  const was = base == null ? null : new Map(noteEntries({ notes: base }).map((x) => [x.id, JSON.stringify(x)])), there = new Set(b.map((x) => x.id));   // (15 Nov 2026, the audit's #9) base: the notes as this device last read them
  const left = was ? a.filter((x) => !(x.id !== "legacy" && was.has(x.id) && !there.has(x.id) && was.get(x.id) === JSON.stringify(x))) : a;   // one the other device deleted (read here, gone from its copy, unchanged here) goes here too, never back to the server
  const theirsById = new Map(b.map((x) => [x.id, x]));
  const kept = left.map((x) => { const t = theirsById.get(x.id); return was && t && x.id !== "legacy" && was.get(x.id) === JSON.stringify(x) && JSON.stringify(t) !== JSON.stringify(x) ? t : x; });   // v335 (a note opened is changed as he types): one the other device changed and this one did not since it last read it takes the other's words
  let legacy = a.find((x) => x.id === "legacy");
  const lone = legacy && was && was.get("legacy") === JSON.stringify(legacy) && !there.has("legacy") ? b.find((y) => y.at == null && y.id !== "legacy" && !ids.has(y.id) && !deletedNotes.has(y.id)) : null;   // v335 (check round 3): the old single note, unchanged here, took an id of its own on the other device (and maybe new words): theirs stands, never a second note
  if (lone) { const i = kept.indexOf(legacy); if (i >= 0) kept.splice(i, 1); legacy = null; }
  const extra = b.filter((x) => x.id !== "legacy" && !ids.has(x.id) && !deletedNotes.has(x.id) && !(legacy && x.at == null && x.text === legacy.text));   // the old single note, already folded into the other side's log: not a second copy
  const keep = mergeKept(mine, theirs, deletedNotes, base), keepWas = keptOf(mine);   // v337: the notes kept from deleted workouts, merged as their own list
  const keptSame = keep.length === keepWas.length && keep.every((x, i) => x.id === keepWas[i].id);
  return extra.length || kept.length !== a.length || kept.some((x, i) => x !== left[i]) || !keptSame ? packNotes([...kept, ...extra], keep) : mine;
};
