// Notes on a client: the shape inside c.notes (a string = the old single note; { log: [...] } = the dated list).
import { uid } from "./util.js";

export const noteEntries = (c) => {
  const n = c && c.notes;
  const raw = n && typeof n === "object" && Array.isArray(n.log) ? n.log : [];
  const list = raw.filter((x) => x && typeof x === "object" && typeof x.text === "string")
    .map((x) => ({ id: String(x.id || uid()), at: x.at && !isNaN(new Date(x.at)) ? String(x.at) : null, text: x.text,
      workout: x.workout && typeof x.workout === "object" && x.workout.id ? { id: String(x.workout.id), title: String(x.workout.title || ""), date: String(x.workout.date || "") } : null }));
  if (typeof n === "string" && n.trim()) list.push({ id: "legacy", at: null, text: n });
  return list;
};
export const packNotes = (list) => ({ log: list.map((x) => ({ id: x.id === "legacy" ? uid() : x.id, at: x.at, text: x.text, ...(x.workout ? { workout: x.workout } : {}) })) });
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
  return extra.length || kept.length !== a.length || kept.some((x, i) => x !== left[i]) ? packNotes([...kept, ...extra]) : mine;
};
