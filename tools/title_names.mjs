// Apple's capitals on every exercise name of the catalogue (v415, the owner's ask of 30 Dec 2026: "Dumbbell Bench Press"), by the app's own rule (app/util.js, titled): the names,
// the videos' names and what each old spelling means. Letters' case only. An alias's own spelling stays letter for letter: old workouts are looked up by it exactly.
// Usage: node tools/title_names.mjs [--dry]   (writes the three sources, then app/catalog.js through tools/embed.py). Run it after names were added; tests/names-kept.test.js fails until then.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url"; import { titled } from "../app/util.js";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), at = (f) => path.join(root, f), read = (f) => fs.readFileSync(at(f), "utf8"), dry = process.argv.includes("--dry");
const names = read("exercises.txt").split("\n").map((l) => l.trim()).filter(Boolean), videos = JSON.parse(read("exercise-videos.json")), aliases = JSON.parse(read("exercise-aliases.json"));
const out = names.map(titled), changed = out.filter((n, i) => n !== names[i]).length, list = (o) => "{\n" + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ": " + JSON.stringify(v)).join(",\n") + "\n}\n";   // the files' own form: one entry a line
const vids = Object.fromEntries(Object.entries(videos).map(([k, v]) => [titled(k), v])), al = Object.fromEntries(Object.entries(aliases).map(([k, v]) => [k, titled(v)]));
const same = Object.entries(al).filter(([k, v]) => k === v); if (same.length || Object.keys(vids).length !== Object.keys(videos).length) throw new Error("an old spelling is now the name itself, or two videos share a name: " + same.map((x) => x[0]).join(", "));
console.log((dry ? "would write " : "") + changed + " of " + names.length + " names");
if (!dry) { fs.writeFileSync(at("exercises.txt"), out.join("\n") + "\n"); fs.writeFileSync(at("exercise-videos.json"), list(vids)); fs.writeFileSync(at("exercise-aliases.json"), list(al)); process.stdout.write(execFileSync("python3", [at("tools/embed.py")])); }
