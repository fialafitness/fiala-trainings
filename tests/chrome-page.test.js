// A browser check takes its Chrome with it, however it ends: closed, stopped at its test's time limit (execFile's timeout sends SIGTERM), or by an error.
// Until 30 Dec 2026 only the first did: eleven headless Chromes from nine days of runs were still up on the owner's Mac, and each run stopped on a busy
// Mac added more (chrome-page.js, which all the browser checks use but one, first-open-v385-probe.mjs: the same line there).
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { test, assert, tick } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), up = (pid) => { try { process.kill(pid, 0); return true; } catch (_) { return false; } };
const START = `import { openPage } from ${JSON.stringify(pathToFileURL(path.join(here, "chrome-page.js")).href)}; const p = await openPage(); console.log(p.pid); setInterval(() => {}, 1000);`;
const ends = async (how, then = "") => {                            // a run that opens the page, says its Chrome's number and stays; ended the given way: is that Chrome gone?
  const run = spawn(process.execPath, ["--input-type=module", "-e", START + then], { stdio: ["ignore", "pipe", "ignore"] }), over = new Promise((r) => run.on("exit", r)); let said = ""; run.stdout.on("data", (d) => { said += d; });
  for (let i = 0; i < 1200 && !/^\d+\n/.test(said) && run.exitCode === null; i++) await tick(50); const pid = Number(said); assert.ok(pid > 0, "Chrome started: " + said);
  if (how) { assert.ok(up(pid), "and is running"); run.kill(how); } await over; for (let i = 0; i < 60 && up(pid); i++) await tick(50); const left = up(pid); if (left) process.kill(pid, "SIGKILL"); return !left;
};
test("a browser check stopped at its time limit, or ended by an error, leaves no Chrome behind", async () => {
  assert.strictEqual(await ends("SIGTERM"), true, "stopped at the time limit"); assert.strictEqual(await ends("", " throw new Error(\"a check that fails\");"), true, "an error");
  assert.ok(/process\.on\("exit", done\); for \(const s of \["SIGTERM", "SIGINT", "SIGHUP"\]\) process\.on\(s, \(\) => process\.exit\(1\)\);/.test(fs.readFileSync(path.join(here, "first-open-v385-probe.mjs"), "utf8")), "the one check with a Chrome of its own");
});
