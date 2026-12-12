// v373, check round 1 (emergency sharing as its own yes; the date of birth in personal details): the two reviewers' findings, fixed. A date of birth
// waiting on the phone survives a health Don't Allow (A-1); a person's own answer stands over the paper form's box (A-2, server); the paper box's refusal
// reads the server first and says why (A-7); New Client's under 13 said in the sheet (A-10), no date until one is picked (B-4), a date of birth can be
// deleted (A-6); restores keep the date's stamp (A-5); the server never stores a date under 13 (A-9); the client's Settings (B-11, B-18, A-11); the
// card's answer and a long date never cut (B-3, B-2); the policies say what the app does (B-6 to B-10, B-12, B-15).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
const src = read("app/main.js"), sync = read("app/sync.js"), cons = read("supabase/client-consent.sql"), prof = read("supabase/client-profile.sql"), pp = read("policies/privacy.md"), hp = read("policies/health-privacy.md");
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "v373-r1-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());
const B = JSON.parse(execFileSync(process.execPath, [path.join(here, "v373-r1-big-probe.mjs")], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop());

test("v373 (check round 1, A-1): a date of birth waiting on the phone survives a health Don't Allow and still goes (the profile's); a waiting date keeps its stamp at a sync's merge", async () => {
  const sb = makeSupabase(), sent = [];
  sb.rpcs.client_set_choice = async (a) => { sent.push(["choice", a.p_kind, a.p_answer]); return "ok"; };
  sb.rpcs.client_set_profile = async (a) => { sent.push(["profile", a.p_key]); return null; };
  app.reset(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "client", id: "c1" } });
  maps.clients.set("c1", { id: "c1", name: "Jane Doe", unit: "lb", email: "jane@x.com", choices: { health: { state: "agreed", at: "2026-11-30T18:00:00.000Z" } } });
  try {
    assert.strictEqual(fns.setProfile("c1", "birthday", "1992-02-02"), true);
    fns.setChoice("health", "decline");
    assert.ok(maps.pendingProfile.get("c1") && maps.pendingProfile.get("c1").has("birthday"), "still waiting after the Don't Allow");
    assert.strictEqual(maps.clients.get("c1").birthday, "1992-02-02", "kept on the phone");
    await settle();
    assert.ok(sent.some((x) => x[0] === "profile" && x[1] === "birthday"), "and sent: " + JSON.stringify(sent));
  } finally { app.reset(); }
  assert.ok(sync.includes('profilePut(rec, k, profileGet(cur, k)); if (k === "birthday") { if (cur.dobAt) rec.dobAt = cur.dobAt; else delete rec.dobAt;') && sync.includes('profilePut(mine, f, profileGet(d, f)); if (f === "birthday") { if (d.dobAt) mine.dobAt = d.dobAt; else delete mine.dobAt;') && sync.includes('profilePut(d, f, profileGet(mine, f)); if (f === "birthday") { if (mine.dobAt) d.dobAt = mine.dobAt; else delete d.dobAt;'), "every merge that lays a waiting date carries its stamp");
});

test("v373 (check round 1, A-2, B-1, A-9): the server: a person's own Don't Allow stands over the paper form's box, the box never overrides an answer given in the app, a parent's no is theirs, a date under 13 never stored", () => {
  assert.ok(cons.includes("if coalesce(v_data #>> '{choices,share,by}', '') in ('client', 'parent') then raise exception 'answered in the app'; end if;"));
  assert.ok(cons.includes("if p_kind = 'share' and p_answer = 'deny' and not coalesce(p_taken_back, false) and coalesce(v_cur ->> 'paper', '') = 'true' and coalesce(v_cur ->> 'by', '') = 'coach' and ft_time(v_cur ->> 'at') > v_at + interval '2 seconds'"));
  assert.ok(cons.includes("(v_by = 'parent' and p_answer not in ('decline', 'deny'))"));
  assert.ok(prof.includes("if extract(year from age((now() at time zone 'America/Los_Angeles')::date, (v_val #>> '{}')::date)) < 13 then raise exception 'too young'; end if;") && prof.includes("exception when datetime_field_overflow or invalid_datetime_format then raise exception 'bad birthday';"));
});

test("v373 (check round 1, A-5, A-7, A-8): restores keep a date's stamp with the date; the paper box's refusal reads the server first and names its own cause; a refused Allow for a parent asks again", () => {
  assert.ok(src.includes('for (const k of [...HEALTH_KEYS, "dobAt"]) { if (here[k] !== undefined)') && src.includes('for (const f of [...HEALTH_KEYS, "dobAt", "unit", "photo", ...GOAL_FIELDS]) { if (f === "health" || mine.has(f) || (f === "dobAt" && mine.has("birthday"))) continue;') && src.includes('if (k === "birthday") { profileTouched.get(cid).add("dobAt");'));
  assert.ok(src.includes('await syncDownNow().catch(() => {}); } finally { ruleBusy.delete(id); } if (here()) paintCard(); } else scheduleSync(); ruleRefused(clients.get(id) || c, res, on ? "turn on sharing in an emergency"') && src.includes('/answered in the app/.test(m) ? who + " answered this in the app, so it stays as " + who + " chose."'));
  assert.ok(sync.includes('if (k === "share" && a.answer === "allow" && /parent needed/.test((error && error.message) || "") && ui.shareAgain) ui.shareAgain();') && src.includes("shareAgain: () => { askedShare = false; shareWaitPerf = performance.now(); scheduleSync(); maybeAsk(); }"));
});

test("v373 (check round 1, A-10, B-4, A-6, B-11, B-18, A-11): in the real page", () => {
  assert.strictEqual(P.ncOpened, "Not set", "New Client: opening the wheel sets no date");
  assert.deepStrictEqual(P.ncYoung, { open: true, first: "Jamie", err: null, alert: false, parent: true }, "under 13: the sheet stays with what was typed (A-10), and since v374 asks for the parent or guardian (Child-adding.jpg)");
  assert.deepStrictEqual([P.ncDel, P.ncAfterDel, P.ncSaved], [true, "Not set", { birthday: null }], "New Client: a picked date deleted, none saved");
  assert.deepStrictEqual([P.coachDel, P.coachAfter], [true, { birthday: null, row: "Not set", wheel: false }], "the coach deletes a date of birth (the policy's deletion on request)");
  assert.deepStrictEqual([P.meOpen, P.meBack], [true, false], "the client's Settings: the wheel closed on coming back");
  assert.deepStrictEqual([P.foot, P.foot2], [{ share: true, oldDob: true }, { share: false, oldDob: false }], "the foot: the emergency words with their switch, the old date's only for a date saved before v373");
});

test("v373 (check round 1, B-3, B-2): the largest Text Size on a 375-point phone: the card's answer and a date of birth never cut or past their card", () => {
  assert.strictEqual(B.root, 24);
  assert.deepStrictEqual([B.val.cut, B.val.inside], [false, true], B.val.text);
  assert.strictEqual(B.dob.inside, true, B.dob.text);
});

test("v373 (check round 1, B-6 to B-10, B-12, B-15): the policies say what the app does", () => {
  assert.ok(!pp.includes("unless your coach marked you as under 18"), "B-6: the date of birth is never one of the locked details");
  assert.ok(pp.includes("You can also stop it by telling your coach or writing to michal@fialafitness.com, and we'll record it within 15 days.") && hp.includes("to withdraw your consent to sharing them in an emergency, the same, and we'll record it within 15 days."), "B-7: stopping it without the app");
  assert.ok(!pp.includes("your age under your name, and can call") && !hp.includes("your age under your name") && pp.includes("so the app knows your age (your coach sees it under your name)"), "B-8: the age is the profile's");
  assert.ok(pp.includes("to get you help in an emergency during training,") && hp.includes("- **In an emergency during training, if you allowed it**") && pp.includes("if your parent or guardian allowed it, to get you help in an emergency during training."), "B-9, B-10");
  assert.ok(pp.includes("- **Sharing in an emergency is answered by your parent or guardian.**"), "B-10: Clients under 18 names the question");
  assert.ok(pp.includes("whether you ticked its box for sharing in an emergency (and, if") && pp.includes("**If you tap Don't Allow on the first question,**") && pp.includes("the app asks you the next time you open it (if your access is paused, once it's active again). If you're under 18, your parent or guardian answers it"), "B-12");
  assert.ok(pp.includes("you can complain to the Office of the Privacy Commissioner of Canada (priv.gc.ca)."), "B-15");
});
