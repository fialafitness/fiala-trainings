// v415, his rule of 30 Dec 2026 ("use it like Apple for every button in my app"): whether a label has Apple's capitals, for button-words.test.js (every label as it is
// written) and names-shown.test.js (every button as it shows). titled (util.js) is the app's own: every main word, the little ones only first or last.
import { titled } from "../app/util.js";
// a verb and its little word are one: Turn Off, Sign In, Move Up (titled leaves "off" and "on" small, as in Crunch off Bench)
export const PAIR = /\b(?:Turn|Sign|Log|Back|Look|Carry|Move|Send|Set|Start) (?:off|on|in|out|up|down|over)\b(?! (?:a|an|the|this|that|your) )/;
// a piece of a label (" by Default", "’s Note") stands beside other words, so its first and its last little word are inside it
export const good = (s) => { const a = /^[\s\u2019\u201d,]/.test(s), z = /[\s(\u201c]$/.test(s), t = (a ? "X" : "") + s + (z ? "X" : ""); return titled(t) === t && !PAIR.test(s); };
export const sentence = (s) => /[.!?\u2026][\u201d")]?(?:\s|$)/.test(s.replace(/e\.g\./g, "eg")) || /e\.g\./.test(s);
