// v310 (the review of the Progress tab, 16 Nov 2026): a phone in another language got its dates glued in US order ("16. Nov.–22"); now each
// range is written by Intl's formatRange, the language's own way ("16.–22. Nov."). No test ran another language. Here the real app code
// runs with a German phone's language (progress-locale-probe.mjs, in its own process with LC_ALL=de_DE.UTF-8).
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "progress-locale-probe.mjs")], { encoding: "utf8", timeout: 60000, env: { ...process.env, LC_ALL: "de_DE.UTF-8", LANG: "de_DE.UTF-8" } }).trim().split("\n").pop());

test("v310: on a phone in German, Progress writes a week's dates, a week across two months and one across a new year the language's own way (Intl's formatRange), never glued in US order", () => {
  assert.strictEqual(P.locale, "de-DE", "the probe ran in German");
  assert.deepStrictEqual(P.got, P.want);
  assert.ok(!P.got.some((s) => /Nov\.–22\b/.test(s)), "never \"16. Nov.–22\"");
});
