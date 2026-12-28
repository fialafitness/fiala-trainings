// v401, 28 Dec 2026, beside freeze-letters.test.js (the client page's chips, which could stop the whole app while its letters came in): the four
// other waits for Inter (the package card, the tempo's line, a note's box, the names). WebKit can settle document.fonts.ready while
// document.fonts.status still says "loading" (one more font asked for in the moment after the last one came: FontFaceSet::completedLoading settles
// "ready" in a task of its own, and startedLoading makes a new one only where the old one has settled). These asked it once, so they never stopped the
// page, but measured at once, in the phone's own wider letters, and never again. They wait through lettersCame now. The page is played in Chrome,
// which never has that state, with a stand-in for the two answers (letters-race-probe.mjs). All three fail on v400.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, "..", "app");
let ran = null; const run = () => (ran = ran || JSON.parse(execFileSync(process.execPath, [path.join(here, "letters-race-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop()));

test("a client's tempo line made smaller for wider letters is its own size again once Inter is in, though \"ready\" had settled long before", () => {
  const { tempo: r } = run(); assert.strictEqual(r.inter, 15); assert.ok(r.wide < 12, "the wider letters shrank it: " + r.wide); assert.ok(r.meanwhile < 12, "still in them: " + r.meanwhile); assert.strictEqual(r.after, 15, "v400 measured it at once, in the wider letters, and never again");
});

test("letters that never come: the looks at their state have an end, with time for the page between them", () => {
  const { never: r } = run(); assert.ok(r.looks > 100, "looked at again and again: " + r.looks); assert.strictEqual(r.more, 0, "still looking after 20 s of the page's own time"); assert.ok(r.most <= 20, "in one breath: " + r.most);
});

test("no part of the app waits for the letters but through lettersCame, which looks at their state again after a pause and has an end", () => {
  const all = fs.readdirSync(app).filter((f) => f.endsWith(".js") && f !== "catalog.js").map((f) => [f, fs.readFileSync(path.join(app, f), "utf8")]), own = /  function lettersCame\(fn\) \{[\s\S]*?\n  \}\n/, body = (own.exec(all.find(([f]) => f === "main.js")[1]) || [""])[0];
  assert.ok(/if \(f\.status === "loading" && \+\+n < 400\) setTimeout\(look, 50\); else fn\(\);/.test(body), "lettersCame: " + body);
  const code = (src) => src.replace(own, "").split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n");
  assert.deepStrictEqual(all.flatMap(([f, src]) => (code(src).match(/.{0,60}(?:(?<!serviceWorker|turn)\??\.ready\b|\[["'`]ready["'`]\]|\{[^{}\n]*\bready\b[^{}\n]*\}\s*(?:=(?!=)|\)\s*=>)).{0,40}/g) || []).map((l) => f + ": " + l.trim())), [], "asked anywhere else (v400: in five places): a new wait for the letters goes through lettersCame (the worker's ready, and a video's turn.ready, are no letters)");
});
