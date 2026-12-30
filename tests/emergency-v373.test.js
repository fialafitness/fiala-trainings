// v373 (his "Yes then add it" and his pick A, 10 Dec 2026, after the picture Emergency-question.jpg in .claude/mockups/clients-top/): sharing health
// details in an emergency is its own yes, as Washington and Nevada want the yes to share "separate and distinct" from the yes to collect (the legal
// check of 10 Dec 2026, 4.2). The first question loses its emergency sentence; right after Agree comes "Share in an emergency?" (Don't Allow | Allow,
// the time zone's kind of question); a client under 18: the parent or guardian answers, by name; a client who agreed before it existed is asked once
// at the next open; Settings has its own switch; the coach's card shows the answer, records a stop told by email or in person, and has the paper
// form's own switch. Nothing is deleted either way. The server keeps it as choices.share (supabase/client-consent.sql).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { test, assert, tick } from "./assert.js";
import { makeSupabase } from "./fake-supabase.js";
import { load } from "./load.js";
import { shareState, applyChoice } from "../app/model.js";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const sql = fs.readFileSync(new URL("../supabase/client-consent.sql", import.meta.url), "utf8");
const app = await load();
const { fns, maps } = app;
const settle = async () => { const until = Date.now() + 15000; do await tick(5); while ((app.get().inflight > 0 || maps.timers.size) && Date.now() < until); };
const AT = "2026-12-10T18:00:00.000Z", Y = new Date().getFullYear();
/* A moment is read on the reader's clock (main.js's longDate): the probe's 18:00 and 20:00 UTC are the next day from UTC+4 or +6 on, so its days are
   worked out here as the app does (the whole suite failed east of Kolkata, 17 Dec 2026; no test may depend on the computer's zone). */
const onDay = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

test("v373: the answer's states: never asked, allowed, not allowed; allowed alone by a client known to be under 18 since waits for a parent; laid on the record as the server writes it, nothing deleted", () => {
  const rec = (share, extra) => ({ choices: { health: { state: "agreed", at: AT }, ...(share ? { share } : {}) }, ...(extra || {}) });
  assert.deepStrictEqual([shareState(rec(null), "2026-12-10"), shareState(rec({ state: "allow", at: AT }), "2026-12-10"), shareState(rec({ state: "deny", at: AT }), "2026-12-10"), shareState(rec({ state: "weird" }), "2026-12-10"), shareState(null, "2026-12-10")], ["", "allow", "deny", "", ""]);
  assert.strictEqual(shareState(rec({ state: "allow", at: AT }, { minor: true }), "2026-12-10"), "parent", "a teen who allowed it alone: a parent or guardian answers too");
  assert.strictEqual(shareState(rec({ state: "allow", at: AT, parent: { name: "Sam Rivera", at: AT } }, { minor: true }), "2026-12-10"), "allow");
  assert.strictEqual(shareState(rec({ state: "allow", at: AT, by: "coach", paper: true, parent: { paper: true, at: AT } }, { minor: true }), "2026-12-10"), "allow", "the paper form a parent signed too");
  const r = applyChoice({ sex: "female", health: { limits: "Left knee" }, choices: { health: { state: "agreed", at: AT } } }, "share", "deny", null, AT, "2026-12-10", "client", "id-1");
  assert.deepStrictEqual(r, { sex: "female", health: { limits: "Left knee" }, choices: { health: { state: "agreed", at: AT }, share: { state: "deny", at: AT, by: "client", id: "id-1" } } }, "Don't Allow deletes nothing: the sharing stops");
  assert.deepStrictEqual(applyChoice({}, "share", "allow", "Sam Rivera", AT).choices.share, { state: "allow", at: AT, by: "client", parent: { name: "Sam Rivera", at: AT } });
});

test("v373: the client's answer goes through client_set_choice as its own kind, after the Agree", async () => {
  const sb = makeSupabase(), sent = [];
  sb.rpcs.client_set_choice = async (a) => { sent.push([a.p_kind, a.p_answer, a.p_parent]); return "ok"; };
  app.reset(); fns.leaveSettings();
  app.set({ sb, signedIn: true, clientMode: true, myClientId: "c1", backend: fns.clientBackend, sessionEmail: "jane@x.com", view: { name: "client", id: "c1" } });
  maps.clients.set("c1", { id: "c1", name: "Jane Doe", unit: "lb", email: "jane@x.com" });
  fns.setChoice("health", "agree", null); fns.setChoice("share", "allow", null);
  assert.strictEqual(maps.clients.get("c1").choices.share.state, "allow", "shown at once");
  await settle();
  assert.deepStrictEqual(sent, [["health", "agree", null], ["share", "allow", null]], "the Agree first, then the emergency's own yes");
  app.reset();
});

test("v373: the markup: the Settings switch under Store health details, the card's answer with Stop sharing, the paper form's own switch", () => {
  const me = html.slice(html.indexOf('id="meChoices"'), html.indexOf("</ul>", html.indexOf('id="meChoices"')));
  assert.ok(me.indexOf('id="meHealthSw"') < me.indexOf('id="meShareSw"') && me.indexOf('id="meShareSw"') < me.indexOf('id="meZoneSw"'), "Store health details, Share in an emergency, Share time zone with coach");
  assert.ok(/<li id="meShareRow" hidden><div class="srow sw-row"><span id="meShareSwLabel">Share in an emergency<\/span><button type="button" class="ios-switch" id="meShareSw" role="switch"/.test(html));
  assert.ok(html.includes("Turning off Store health details or Share time zone deletes what’s saved.<span id=\"meOldDob\" hidden>") && html.includes("<span id=\"meShareWords\"> Share in an emergency lets your coach give your health details to emergency services, your emergency contact or your doctor if there’s an emergency during training, to get you help.</span>"), "the foot says what each does (check round 1: the emergency words with their switch, the old date of birth's only when there is one)");
  const pv = html.slice(html.indexOf('<section id="vPrivacy"'), html.indexOf("</section>", html.indexOf('<section id="vPrivacy"')));
  assert.ok(pv.indexOf('id="cardPaperRow"') < pv.indexOf('id="cardSharePaperRow"') && pv.indexOf('id="cardSharePaperRow"') < pv.indexOf('id="cardMinor"'), "the paper form's switch, its emergency box, then Under 18 (the approved picture)");
  assert.ok(pv.indexOf('id="cardHealthNote"') < pv.indexOf('id="cardShareList"') && pv.includes('id="cardShareVal"') && /<button type="button" class="btn danger wide" id="cardShareStop">Stop sharing in an emergency<\/button>/.test(pv) && pv.includes('id="cardShareFoot"'));
});

test("v373: client-consent.sql: 'share' is a kind of answer (allow | deny, a teen with a parent's name), the coach's stop and the paper form's box (coach_set_share), the form's box going with the form", () => {
  assert.ok(sql.includes("or (p_kind = 'share' and p_answer in ('allow', 'deny'))) then raise exception 'bad answer'; end if;"));
  assert.ok(sql.includes("  if p_kind = 'share' then") && sql.includes("    if p_answer = 'allow' and ft_minor(v_data) and v_parent is null then raise exception 'parent needed'; end if;") && sql.includes("  elsif p_kind = 'zone' then"));
  assert.ok(sql.includes("(p_answer not in ('agree', 'allow') or coalesce(v_cur #>> '{parent,name}', '') = coalesce(v_parent, ''))"), "the same Allow again with another parent's name is no resend");
  assert.ok(sql.includes("create or replace function coach_set_share(p_client uuid, p_on boolean)") && sql.includes("revoke execute on function coach_set_share(uuid, boolean) from public, anon;") && sql.includes("grant execute on function coach_set_share(uuid, boolean) to authenticated;"));
  { const f = sql.slice(sql.indexOf("create or replace function coach_set_share")); assert.ok(f.includes("if not is_trainer() then raise exception 'not allowed'; end if;") && f.includes("then raise exception 'not on paper'; end if;") && f.includes("then raise exception 'parent needed'; end if;") && f.includes("perform set_config('ft.consent', 'on', true);")); }
  assert.ok(sql.includes("p_kind not in ('health', 'zone', 'share') then raise exception 'bad answer'; end if;") && sql.includes("  elsif p_kind = 'share' then\n    v_data := jsonb_set(v_data, '{choices,share}', jsonb_build_object('state', 'deny', 'at', v_now, 'by', 'coach'));"));
  assert.ok(sql.includes("if coalesce(v_data #>> '{choices,share,paper}', '') = 'true' and coalesce(v_data #>> '{choices,share,state}', '') = 'allow' then"), "the paper form turned off: its box goes with it");
});

test("v373: as the client meets it and as the coach sees it (emergency-v373-probe.mjs, the stand-in screen)", () => {
  const r = JSON.parse(execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), "emergency-v373-probe.mjs")], { encoding: "utf8", timeout: 90000 }).trim().split("\n").pop());
  assert.deepStrictEqual(r.rejected, []);
  assert.deepStrictEqual(r.first.paras.slice(1), ["Only you and your coach can see them.", "You can withdraw anytime: turn off Store health details in Settings → Privacy, which deletes them."], "the first question: the emergency sentence moved out");
  assert.strictEqual(r.afterAgree.sheet, false); assert.deepStrictEqual(r.afterAgree.alert, { title: "Share in an emergency?", text: ["If there’s an emergency during training, your coach may give your health details to emergency services, your emergency contact or your doctor to get you help. You can change this anytime in Settings → Privacy."], buttons: ["Don’t Allow", "Allow"] }, "right after Agree, its own question");
  assert.deepStrictEqual([r.afterAgree.health, r.afterAgree.share, r.early], [{ answer: "agree", parent: null }, null, null], "the Agree is kept; a double tap's second answers nothing");
  assert.deepStrictEqual(r.allowed, { alert: false, share: { answer: "allow", parent: null }, state: "allow", inert: false });
  assert.deepStrictEqual(r.denied.share, { answer: "deny", parent: null }); assert.deepStrictEqual([r.later.alert, r.later.share], [false, null], "put off: nothing recorded (asked again at the next open)");
  assert.ok(r.parentPage.paras.includes("Only Jane and the coach can see them."), "the parent's page loses the sentence too");
  assert.strictEqual(r.teenAlert.title, "Share Jane’s health details in an emergency?"); assert.deepStrictEqual(r.teen.share, { answer: "allow", parent: "Sam Rivera" }, "a teen: the parent who just agreed answers, under the name they typed");
  assert.strictEqual(r.nextOpen.title, "Share in an emergency?", "a client who agreed before it existed: asked at the next open"); assert.deepStrictEqual([r.nextOpenAnswer, r.askedTwice], [{ answer: "allow", parent: null }, false]);
  assert.deepStrictEqual([r.answeredNotAsked, r.pausedNotAsked], [{ alert: false, sheet: false }, { alert: false, sheet: false }], "answered already, or paused: not asked");
  assert.deepStrictEqual(r.legacyFirst, { alert: false, sheet: "Keep your health details?" }, "details saved before v316: the health question first");
  assert.deepStrictEqual([r.teenNext.title, r.teenNext.field, r.teenNextAnswer], ["Share Jane’s health details in an emergency?", "Your name", { share: { answer: "allow", parent: "Ana Rivera" }, parent: "Ana Rivera" }], "a teen at the next open: a parent or guardian answers, typing their name");
  assert.deepStrictEqual([r.swShown, r.swOn, r.swOff, r.swHiddenDeclined, r.swHiddenLegacy], [{ hidden: false, on: "false" }, { share: { answer: "allow", parent: null }, on: "true" }, { share: { answer: "deny", parent: null }, on: "false" }, true, true], "the Settings switch, only while details are stored");
  assert.deepStrictEqual(r.cardApp, { list: true, val: "Allowed", stop: true, foot: "Jane allowed it in the app · " + onDay("2026-11-30T18:00:00.000Z"), paperRow: false });
  assert.deepStrictEqual(r.askedStop, { title: "Stop sharing in an emergency?", yes: "Stop sharing" }, "asks first");
  assert.deepStrictEqual(r.stopped, { calls: ["withdraw:share"], val: "Not allowed", foot: "Stopped on request · " + onDay("2026-12-10T20:00:00.000Z"), stop: false });
  assert.deepStrictEqual(r.cardPaper, { list: false, paperRow: true, on: "false", note: "Signed on " + onDay("2026-12-02T18:00:00.000Z") + ". Turn on Share in an emergency only if Jane ticked its box on the form." });
  assert.deepStrictEqual([r.paperOn.calls.slice(-1), r.paperOn.on, r.paperOn.state, r.paperOn.stop], [["share:true"], "true", "allow", false], "the paper form's box: the coach's rule, laid on the card; its own switch turns it off, no Stop sharing beside it (a row of its own under the list since 29 Dec 2026)");
  assert.deepStrictEqual(r.parentNo, { answer: "deny", by: "parent" }, "(check round 1, B-1) a teen's parent taps Don't Allow: recorded as the parent's");
  assert.deepStrictEqual(r.paperOwn, { list: true, paperRow: false, val: "Not allowed" }, "(check round 1, A-2) a paper client who answered in the app: her answer on the card, never the form's switch over it");
  assert.deepStrictEqual([r.againEarly, r.askedAgain && r.askedAgain.title, !!(r.askedAgain && r.askedAgain.field)], [null, "Store Jane\u2019s health details?", true], "(check round 1, A-8; check round 2, E-6) an Allow the server refused for a parent: asked again once a sync begun after the refusal has landed, a parent's page (she had agreed alone: the health details first), never the adult's question again during a slow read");
});
