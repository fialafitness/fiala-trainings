// v399 (the owner's ask of 27 Dec 2026: "when I touch a client in my clients list and its happening almost everywhere around the app there is a very
// tiny movement of that client and the one bellow and sometimes above ... on the phone everything has to feel solid just like in apples apps"; and
// "when I hower over can have some kind of effect but onluy when using cursor"). Measured on the iOS 27.2 simulator: a touch started a 0.3 s fade
// (:hover, :active and `transition: opacity`), and while an opacity, a transform or a filter is on its way WebKit draws the thing on a layer of its own,
// its words up to 1.5 pixels lower or higher, and puts them back as it ends: the row touched, and the one touched before it. So on a touch screen a
// press changes colour or strength at once, and nothing fades, grows or moves; how it looks is the app's own class (.prr a list's row, .pr anything
// else), on after 0.15 s and off as a scroll begins, as Apple's; and only a cursor has a hover, a soft grey on a list's row, under which nothing grows
// or moves either (his pick of 28 Dec 2026, that grey alone or a photo growing with it: "O Mac I like gray only").
// The real page in headless Chrome (solid-touch-probe.mjs), light and dark. On v398, the release before, all fail but three: the swipe back's in light
// and in dark, which guards the new class where v398 had none, and the rules' own, that no hover changes a size or a place (none ever did).
// v401 (his "Yes" of 28 Dec 2026 to the Mac's grey under an iPad's trackpad or mouse too): Safari calls an iPad a touch screen with a cursor on it as
// well, so main.js ("a cursor on an iPad") puts the cursor's looks into the style sheet at its first move there, behind a class that is on only while
// a cursor is what is used. The tests of the modes "over" and "ipad"; on v400 all of them fail but the one of a finger alone, which guards every phone.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url)), html = fs.readFileSync(path.join(here, "..", "index.html"), "utf8"), src = fs.readFileSync(path.join(here, "..", "app", "main.js"), "utf8");
const ran = new Map(), run = (k) => { if (!ran.has(k)) ran.set(k, JSON.parse(execFileSync(process.execPath, [path.join(here, "solid-touch-probe.mjs"), k], { encoding: "utf8", timeout: 180000 }).trim().split("\n").pop())); const r = ran.get(k); assert.ok(!r.error, r.error); return r; };
const inOrder = (log, want, what) => { let k = 0; for (const s of log) if (s === want[k]) k++; assert.strictEqual(k, want.length, what + ": " + want.join(", ") + " in " + log.join(", ")); };
const never = (log, re, what) => assert.ok(!log.some((s) => re.test(s)), what + ": " + log.join(", "));

// every rule of the page's stylesheet with the @media it stands in, the comments left out
const rules = (() => {
  const css = html.slice(html.indexOf("<style>") + 7, html.indexOf("</style>")).replace(/\/\*[\s\S]*?\*\//g, ""), out = [], at = []; let from = 0;
  for (let i = 0; i < css.length; i++) {
    const c = css[i]; if (c === '"' || c === "'") { i = css.indexOf(c, i + 1); continue; }
    if (c === ";" && !at.length) from = i + 1; else if (c === "}") { at.pop(); from = i + 1; }
    else if (c === "{") { const head = css.slice(from, i).trim(); if (/^@(media|supports|container|layer|keyframes)/.test(head)) { at.push(head); from = i + 1; } else { const end = css.indexOf("}", i); out.push({ head, body: css.slice(i + 1, end).trim(), at: [...at] }); i = end; from = end + 1; } }
  }
  return out;
})();
const parts = (head) => { const out = []; let d = 0, s = ""; for (const c of head) { if (c === "(") d++; if (c === ")") d--; if (c === "," && !d) { out.push(s.trim()); s = ""; } else s += c; } out.push(s.trim()); return out; };
const MOUSE = /\(hover: hover\) and \(pointer: fine\)/;

// a touch screen's rules from before v399 that take a hover back: each gives way to a press (:not(:active), :not(.pr), a weaker rule than it), but the two for a tap that only closed a row, which shows none. No more of them:
// a touch has no hover to take back, and two (Starts and Ends' days, the days to copy to) took the press back with it
const UNDO = [".list li.pick-row > .tpl-use.pk-ate:hover:not(:active)", '.pv-sheet #pvGo.pk-ate:not([aria-disabled="true"]):hover:not(:active)', ".ex-icons .ramp-btn:hover:not(.pr)", ".ex-icons .pyr-btn:hover:not(.pr)", ".tracker .tr-count:hover", ".rs-ate:hover", ".week .rs-ate:hover", ".cal .rs-ate:hover"];

test("the stylesheet: a hover is a cursor's only (elsewhere a rule may only take one back); no look hangs on :active", () => {
  assert.ok(rules.length > 1500, "the whole stylesheet read: " + rules.length);
  const bad = [], act = [];
  for (const r of rules) for (const s of parts(r.head)) {
    if (/:active/.test(s) && !(/:not\(:active\)/.test(s) && !/:active/.test(s.replace(/:not\(:active\)/g, "")))) act.push(s);
    if (!/:hover/.test(s) || r.at.some((m) => MOUSE.test(m))) continue;
    const same = parts(r.head).includes(s.replace(/:hover/g, "")), undo = r.at.some((m) => /\(hover: none\)/.test(m)) && UNDO.includes(s) && /^(opacity: 1|background: transparent)( !important)?;?$/.test(r.body);   // the same look with it as without it; or one of a touch screen's older rules that take one back
    if (!same && !undo) bad.push(s + " { " + r.body.slice(0, 60) + " }");
  }
  assert.deepStrictEqual(bad, [], "v398 had 52 of them: on an iPhone they come on with the finger and stay until the next touch");
  assert.deepStrictEqual(act, [], "v398 had 46 of them: :active comes on 5 ms after the finger lands, a scroll's too, and stays through the whole scroll");
});

test("where a hover on a calendar's day is taken back (the weeks or the months sliding, a workout dragged over them, a day that cannot be picked), a press is too", () => {
  const has = new Set(rules.flatMap((r) => parts(r.head).map((s) => s + " {" + r.body.replace(/;$/, "") + "}"))), back = rules.filter((r) => /^(background: transparent|opacity: 1);?$/.test(r.body) && r.at.some((m) => MOUSE.test(m))).flatMap((r) => parts(r.head).filter((s) => /\.(week|cal) button[^ ]*:hover$/.test(s)).map((s) => [s, s.replace(/:hover$/, ".pr") + " {" + r.body.replace(/;$/, "") + "}"]));
  assert.ok(back.length >= 5, "found: " + back.map((b) => b[0]).join(", ")); assert.deepStrictEqual(back.filter(([, p]) => !has.has(p)).map((b) => b[1]), [], "with no press of the same");
});

// What a hover may set is a short list, not what it may not: a size or a place can be written in too many ways (a variable that the rule without :hover
// reads, which is how the photo grew before his pick; heavier letters; an animation), and reviewer I of check round 7 wrote ten that an older form of
// this test let by. The one shadow is the ring in the card's colour between the two signs of a notification, laid over the row's grey as well.
const MAY = ["opacity", "background", "background-color", "color", "cursor"], RING = /^\.ib-list li:not\(\.prr, \.swiped\) > \.ib-row:hover \.ib-kind$/;
test("nothing grows or moves under a cursor: a hover sets a strength, a ground or a colour and nothing else, and no script plays one", () => {
  const hov = rules.filter((r) => /:hover/.test(r.head)), more = hov.flatMap((r) => r.body.split(";").map((d) => d.trim()).filter((d) => { const p = d.split(":")[0].trim(); return p && !MAY.includes(p) && !/^outline: none$/.test(d) && !(p === "box-shadow" && RING.test(r.head)); }).map((d) => r.head + " { " + d + " }"));
  assert.deepStrictEqual(rules.filter((r) => /[{&]/.test(r.body)).map((r) => r.head), [], "a rule inside a rule, which this reader of the stylesheet does not know");
  assert.ok(hov.length >= 40, "the hover rules read: " + hov.length); assert.deepStrictEqual(more, []);
  const onRoot = [...new Set([...src.matchAll(/(?:documentElement|\bde|\bH)\.classList\.(?:add|toggle)\("([\w-]+)"/g)].map((m) => m[1]))].sort(), root = new RegExp("^\\s*(:(is|where)\\()?(html|:root|\\.(" + onRoot.join("|") + "))(?![\\w-])"); assert.deepStrictEqual(onRoot, ["cs-kb", "cs-on", "cursor", "drawn"], "the classes main.js puts on the page's root");
  assert.deepStrictEqual(hov.filter((r) => /hover: ?(hover|none)/.test(r.at.join()) && r.head.split(/,(?![^()]*\))/).some((h) => root.test(h))).map((r) => r.head), [], "a hover rule that begins at the page's root: an iPad's cursor would never light it (v401: main.js puts these rules behind :root.cursor, and what they name is looked for inside it): leave the root out (a colour of the dark's own is a variable)");
  const app = path.join(here, "..", "app"), heard = fs.readdirSync(app).filter((f) => f.endsWith(".js") && f !== "catalog.js").concat("../index.html").flatMap((f) => fs.readFileSync(path.join(app, f), "utf8").match(/.{0,40}(?:(?:pointer|mouse)(?:enter|over)|onmouse\w+|onpointer\w+)/g) || []);
  assert.deepStrictEqual(heard.map((h) => /(\w+)\.addEventListener\("pointerenter$/.exec(h)?.[1] || h), ["an", "go"], "the note after a template's use, which stays while a cursor rests on it, and its button: they change no look");
});

test("a fade needs a cursor: 0 s on a touch screen, 0.3 s under a mouse; and none for a moment after a redraw", () => {
  const root = rules.filter((r) => /^:root/.test(r.head) && /--fade:/.test(r.body)); assert.deepStrictEqual(root.map((r) => r.head), [":root", ":root", ":root.drawn"]);
  assert.ok(!root[0].at.length && /--fade: 0s/.test(root[0].body), "everywhere"); for (const r of root.slice(1)) assert.ok(MOUSE.test(r.at.join()), "and with a cursor");
  assert.deepStrictEqual(root.slice(1).map((r) => r.body.replace(/;$/, "")), ["--fade: 300ms", "--fade: 0s"]);
});

// what shows nothing when it is pressed: as on v397, each the owner's call (cards that lead somewhere, switches and segments that show where they stand, words that say what they do).
// A new button is given its look (.pr in index.html), or a place here
const QUIET = ["button#barThread.bar-thread", "button#esAll.es-all", "div#esReasons.reasons > button", "button#coachOwn", "button#coachWith", "button#goalMinus.goal-step", "button#goalPlus.goal-step",
  "button#limitsNote.notice.limits-note.trainer-only", "button#pcPlus.pc-rb", "button#pgMonth.pg-card.pg-tile", "button#pgTotal.pg-card.pg-tile", "button#pgWeek.pg-card.pg-week",
  "button#psCamBtn.ps-tool", "button#psLibBtn.ps-tool", "button#psOwn", "button#psWith", "button#unreadClear.ur-clear", "button#vidOwn", "button#vidWith", "button.sel-head", "button.static", "button.th-save",
  "button.vthumb.conv.me.th-hold", "button.vthumb.conv.them.th-hold", "div#accessSeg.seg > button", "div#chatSeg.seg > button", "div#openSeg.seg > button", "div#planCard.plan-card",
  "div#skReasons.reasons > button", "div#themeSeg.seg > button", "div#unitSeg.seg > button", "div#viewSeg.view-seg > button", "div#wkRange.pg-seg > button", "div.month.flat > button", "div.month.nest > button", "div.tempo-tiles",
  "div.tr-chips > button", "nav#tabbar > button", "p#meChoicesFoot.list-foot.client-only > a", "p.list-foot > a", "a.sp-link", "button#bestsClear.ov-clear", "button#bnCrumb.bn-crumb", "button#cSearchX.cs-x",
  "button#mbSend.pc-send", "button#ovBestBtn.ov-tile.best", "button#ovClear.ov-clear", "button#pcSend.pc-send", "button#pgStrong.pg-card", "button#pkDone.pop-btn",
  "button#pkLenBtn.pk-num.pk-pill", "button#pkSizeBtn.pk-num.pk-pill", "button#pkType.pop-btn", "button#planMinus.step", "button#planPlus.step", "button#psChatSend.pc-send", "button#psOk.ps-ok",
  "button#psPlus.pc-rb", "button#saveAgain", "a.th-link", "button.notice.limits-note.pg-note", "button.pic-x", "button.resume.resume-full", "button.vx", "div.hq-btns > button", "div.hq-policy > a",
  "div.numpick > button", "div.pa-btns > button", "div.seg > button", "div.seg.stages > button", "label.sum-del"];
const quiet = (k) => QUIET.includes(k) || /\.ios-switch$/.test(k);   // (every switch: it slides over as it is let go)
const over = (r) => { const all = (k) => [...new Set(r.scenes.flatMap((s) => (s[k] || []).map((x) => s.name + ": " + x)))]; assert.deepStrictEqual(r.scenes.filter((s) => s.error).map((s) => s.name + " " + s.error), []); assert.strictEqual(r.scenes.length, 116); assert.deepStrictEqual(r.scenes.filter((s) => !s.tell[1] || (s.tell[0] && !/^(clients|her page)$/.test(s.name))).map((s) => s.name + " " + s.tell), [], "a screen that never opened (or whose sign was there before it: the app starts on those two)"); return { all, kinds: (k) => [...new Set(r.scenes.flatMap((s) => s[k] || []))].sort(), n: r.scenes.reduce((a, s) => a + s.n, 0) }; };

test("every button, link and row of 116 screens, and every button of the page's own markup, pressed on a phone: nothing fades, grows or moves, each shows it, and lets go of it; a held finger selects none of their words", () => {
  const r = run("sweep"), { all, kinds, n } = over(r); assert.ok(r.scenes.every((s) => s.phone && s.n >= 1 && s.pressed === s.n), "each drawn, on a phone, with things to press"); assert.ok(n >= 5000 && kinds("kinds").length >= 300, n + " things of " + kinds("kinds").length + " kinds");
  const pressed = new Set(kinds("kinds").map((k) => (/#([\w-]+)/.exec(k) || [])[1])), markup = [...html.slice(html.indexOf("<body")).matchAll(/<(button|a|label)\b([^>]*)>/g)].filter(([, tag, at]) => (tag === "button" || (tag === "a" ? /\bhref=/.test(at) : /class="[^"]*\bbtn\b|role="button"/.test(at))) && /\bid="/.test(at)).map(([, , at]) => /\bid="([^"]+)"/.exec(at)[1]);
  assert.ok(markup.length >= 200); assert.deepStrictEqual(markup.filter((id) => !pressed.has(id)), [], "a button of the page's own markup that no screen here pressed");
  assert.deepStrictEqual(all("starts"), [], "what a press starts, a colour's fade too (v397: 200)"); assert.deepStrictEqual(all("moved"), [], "what a press moves at once, or draws another way (v397: 94)"); assert.deepStrictEqual(all("left"), [], "what stays when it is over");
  assert.deepStrictEqual(all("faint"), [], "a row whose grey hardly stands off its list, or whose arrow is lost on it, light or dark (Apple's: 1.5 to 1; a sheet's list in the dark showed nothing)"); assert.deepStrictEqual(kinds("dull").filter((k) => !quiet(k)), [], "what shows nothing an eye can see, light or dark (v397: a calendar's day, its grey the page's own in light)"); const fold = (k) => /^div\.month\.(flat|nest) > button$/.test(k); assert.deepStrictEqual(QUIET.filter((k) => !kinds("dull").includes(k) && !(fold(k) && kinds("dull").some(fold))), [], "what never showed a press and now does (a segment, a tab: their own change says it; History's folding heads, a month's and an earlier year's: which of them it has goes by the day)");
  assert.deepStrictEqual(all("unheard"), [], "what the app's own press does not know for a button, or takes for another thing than it is (a row for a small button in one)");
  const sw = r.scenes.flatMap((s) => s.kinds.filter((k) => /\.ios-switch$/.test(k)).map((k) => [s, k])); assert.ok(sw.length >= 10); assert.deepStrictEqual(sw.filter(([s, k]) => !s.dull.includes(k)).map(([s, k]) => s.name + ": " + k), [], "a switch that shows a press: it slides over as it is let go, as Apple's");
  assert.deepStrictEqual(all("picks"), [], "whose words can be selected (v397: 271 kinds)"); assert.deepStrictEqual(all("line"), [], "a hairline left drawn over a pressed row's top or foot"); assert.deepStrictEqual(all("ring"), [], "the ring round a notification's sign, in another colour than its row"); assert.ok(kinds("kinds").includes("button.ib-row"), "Notifications among them");
});

test("every row, day and circle of those screens under a computer's cursor: lit whole, light and dark, and nothing in it or beside it grows or moves, nor does any button", () => {
  const r = run("hover"), { all, kinds, n } = over(r); assert.ok(r.scenes.every((s) => s.mouse) && n >= 3000, n + " rows and days");
  assert.deepStrictEqual(all("shifted"), [], "a button, any button, that moves as the cursor comes to it"); assert.deepStrictEqual(all("moved"), [], "a photo, a day, a word, a time, an arrow, a tick");
  assert.deepStrictEqual(all("half"), [], "a row with a call or a \"…\" beside it"); assert.deepStrictEqual(all("spot"), [], "an alternative's red minus, lit as if it were its row"); assert.deepStrictEqual(kinds("blind").filter((k) => !quiet(k) && !/^(button\.wopt|div#week\.week > button$|div\.cal > button$|button\.(out|sel|tick|rg[\w.]*)$|the suggestions' )/.test(k)), [], "every button of them: a click that shows nothing its hover did not (a sheet's X, the date and the time of a workout); a menu's rows, an exercise's suggestions and a calendar's days are lit by the cursor as a press lights them"); assert.deepStrictEqual(all("dull"), []); assert.deepStrictEqual(all("faint"), []); assert.deepStrictEqual(all("ring"), []); assert.deepStrictEqual(all("left"), []); assert.deepStrictEqual(all("starts").filter((s) => !/ (button\.(cl-pin|alt-minus)[\w.-]* opacity|div[\w#.-]*\.week > button[\w.-]* background-color)$/.test(s)), [], "a Today circle's fade alone, an alternative's red minus's, as a button's, and the ground of a day in the week, as before: a row's grey comes at once"); assert.deepStrictEqual(all("weak"), [], "a row that dims too: the grey is all"); assert.deepStrictEqual(all("bare"), [], "a row whose hairline goes under the grey"); assert.deepStrictEqual(all("timed"), [], "a look that comes in by a time of its own, not --fade's (half of it for the week's days, as before): a redraw under a resting cursor would play it again (v397's 150 ms)");
});

test("the same screens on an iPad, a cursor on it: every row, day and circle lit whole, light and dark, as under a computer's; and nothing fades, not even a button, grows or moves", () => {
  const r = run("over"), { all, kinds, n } = over(r); assert.ok(r.scenes.every((s) => s.phone && !s.mouse) && n >= 3000, n + " rows and days, on a touch screen's page");
  assert.deepStrictEqual(r.scenes.filter((s) => !s.came[1] || !s.came[2]).map((s) => s.name + " " + s.came), [], "a screen where the cursor's first move did not put its class on, or something took it off again");
  for (const [k, why] of [["starts", "a fade: iOS draws the words beside their place while one runs"], ["timed", "a fade of a button's"], ["shifted", "a button that moves"], ["moved", "a photo, a day, a word"], ["half", "a row with a button of its own beside it"], ["spot", "an alternative's red minus"], ["dull", "nothing to see"], ["faint", "hardly to be seen"], ["ring", "the ring round a notification's sign"], ["left", "what stays"], ["weak", "a row that dims too"], ["bare", "a row whose hairline goes under the grey"]]) assert.deepStrictEqual(all(k), [], k + ": " + why);
  const was = run("hover"), of = (x) => new Map(x.scenes.map((s) => [s.name, new Set(s.kinds)])), mac = of(was); assert.deepStrictEqual([...of(r)].filter(([name, k]) => [...mac.get(name)].some((x) => !k.has(x))).map(([name]) => name), [], "a screen with fewer kinds of rows than a computer's");
  assert.deepStrictEqual(kinds("blind").filter((k) => !quiet(k) && !/^(button\.wopt|div#week\.week > button$|div\.cal > button$|button\.(out|sel|tick|rg[\w.]*)$|the suggestions' )/.test(k)), [], "a click that shows nothing its hover did not");
});

for (const mode of ["light", "dark"]) {
  const touch = () => run("press")[mode], cursor = () => run("mouse")[mode], pad = () => run("ipad")[mode], plain = (x) => x.rows.map((r) => [r.ground, r.li]);

  test(`${mode}: a finger resting on a client lights the row at 0.15 s, in Apple's grey, and moves nothing: not it, not the rows beside it`, () => {
    const { rest, colours: C } = touch(), [above, it, below] = rest.lit;
    assert.strictEqual(C.press, mode === "dark" ? "rgb(58, 58, 60)" : "rgb(209, 209, 214)", "systemGray4, as measured in a native list");
    inOrder(rest.log, ["down", "t120", "+prr row2", "t240", "up", "u40", "-prr row2", "u200"], "on after 0.15 s, off 0.1 s after the lift");
    assert.deepStrictEqual([it.ground, it.li, it.line, below.line], [C.press, C.press, C.press, C.press], "the row whole, the lines over it and under it with it");
    assert.deepStrictEqual([above.ground, below.ground, above.li, below.li, above.line], [C.none, C.none, C.none, C.none, rest.before[0].line], "the rows beside it as they were");
    assert.deepStrictEqual(rest.lit.map((x) => [x.place, x.strong, x.size]), rest.before.map((x) => [x.place, x.strong, x.size]), "every box of the three where it was, at full strength");
    assert.strictEqual(rest.runs, 0, "and nothing on its way"); assert.deepStrictEqual(rest.after, rest.before, "let go: as before");
  });

  test(`${mode}: a quick tap lights the row as it lifts, still lit as its click comes; a scroll puts it out as it begins, and one that begins sooner lights nothing; nor does the touch that stops a gliding page`, () => {
    const r = touch(); inOrder(r.quick, ["down", "up", "+prr row2", "click"], "quick"); inOrder(r.quick, ["+prr row2", "u40", "-prr row2", "u200"], "0.1 s of it");
    inOrder(r.restThenScroll.log, ["+prr row2", "-prr row2"], "out as the finger moves"); assert.strictEqual(r.restThenScroll.lit, 0, "the finger still down"); assert.strictEqual(r.restThenScroll.log.filter((s) => /^\+/.test(s)).length, 1, "and never again in that touch");
    never(r.scroll, /^\+/, "a scroll"); assert.ok(r.scroll.includes("t240")); never(r.glide, /^\+/, "a touch on a gliding page"); inOrder(r.glide, ["down", "t240", "up", "u200"], "");
  });

  test(`${mode}: a bar's button dims at once, with no fade; a small button in a row dims alone, its row unlit`, () => {
    const r = touch(); inOrder(r.bar.log, ["down", "+pr bar", "t120", "up", "u40", "-pr bar", "u200"], "at once"); assert.deepStrictEqual([r.bar.rest, r.bar.held, r.bar.runs], ["1", "0.6", 0]);
    inOrder(r.small, ["down", "t120", "+pr more"], "the missed workout's own \"…\""); never(r.small, /prr/, "its row"); assert.deepStrictEqual(r.fold, [true, false], "\"1 more\", the whole row, lights as a row");
  });

  test(`${mode}: no press: a right or a Control click, a control turned off, the page itself; and one ends with a second finger, 10 points of a finger's drift up or down (45 sideways, as far as letting go still opens it), a gesture that takes the finger, a menu, a drag, the page moving, the window left, the app put away; a mouse's lasts while it is on the row; a list gliding puts out what lies in it alone`, () => {
    assert.deepStrictEqual(touch().cases, { mouse: "row2", cancelled: "none", right: "none", control: "none", second: "none", near: "bar", far: "none", farBack: "none", side: ["bar", "bar", "bar", "none", "none"], taken: ["bar", "none", "bar", "none"], send: ["true,false", "true,false"], along: "row2", offIt: "none", backOn: "row2", letGoOff: "none", lost: "none", other: "row2", blur: "none", away: "none", menu: "none", drag: "none", ariaOff: "none", off: "none", nothing: "none", scrolled: "none", inGlide: "none", besideGlide: "beside", besideMoved: "beside", handle: "none", arrow: "none", first: "BUTTON.pr", link: "LI.prr", bars: ["main"] });   // handle, arrow: Reorder's (what it holds lifts); bars: every bar lights at once, the page's own buttons after 0.15 s; first: a small button at the head of a row, itself; link: a row that is a link
  });

  test(`${mode}: a finger that rests on a row, or on a day, and then slides it (the row's swipe, the months, the swipe back) has put the press out by the time anything moves; a list drawn anew under a finger keeps none of it`, () => {
    const s = touch().slides; assert.deepStrictEqual([s.rowMoved, s.backMoved], [true, true], "the row slid, and the page"); assert.deepStrictEqual([s.row, s.back], [[2, 0], [2, 0]], "the row and its card's edge, then nothing"); assert.deepStrictEqual(s.month, [1, 0], "the day, then nothing"); assert.deepStrictEqual(touch().anew, [2, 0], "drawn anew");
  });

  test(`${mode}: what a finger's press on a row selects (iOS's own "select a word": a tap, then at once a press that rests) goes at once; what a mouse, a field or nothing pressed selects stays`, () => {
    assert.deepStrictEqual(touch().select.own, ["none", "words", "words", 4, true], "a finger, nothing, a mouse, a field's four letters and its caret");
    assert.deepStrictEqual(touch().select.held, [["touch", 0, "words", 0], ["touch", 0, "words", 0], ["touch", 1, "words", 0], ["touch", 1, "words", 0], ["mouse", 1, "words", 1], ["touch", 1, "none", 1], ["touch", 1, 4, 1], ["touch", 0, 4, 0]], "words selected before the press: 36 points from either end of them (a finger may be taking their handle, over a button: iOS never tells the page of its lift) nothing lights and they stay; 46 from it, or elsewhere, it lights, and goes out if they change under it; a mouse; words in a page left behind count for nothing; a field's four letters, far from it and just under it");
  });

  test(`${mode}: a row's swipe lights nothing, nor does the tap that only closes one swiped open`, () => {
    const r = touch(); assert.strictEqual(r.swiped.open, true, "the swipe opened it"); never(r.swiped.log, /^\+/, "the swipe"); assert.deepStrictEqual(r.swiped.act, [true, "1", 0], "its action, pressed, stays at full strength, and nothing starts on it"); assert.strictEqual(r.whileOpen.open, false, "the tap closed it"); never(r.whileOpen.log, /^\+/, "that tap");
  });

  test(`${mode}: a pressed row's grey reaches the card's edge and its round corners, as Apple's: the point of the card's own ground round its rows is lit beside it, and only while it is`, () => {
    const e = touch().edge, C = touch().colours, dark = mode === "dark"; for (const k of ["first", "middle", "last", "sheet"]) { const { on, off, mark } = e[k], c = k === "sheet" ? C.press : dark ? "rgba(0, 0, 0, 0)" : C.press;   // (in the dark the page's cards have a faint line of their own there, which stays; a list in a card has none, and on a phone the page's own grey: sheet-height.test.js)
      assert.strictEqual(on.lit, true, k); assert.strictEqual(on.image, `linear-gradient(${c}, ${c})`, k); assert.deepStrictEqual(on.at, on.want, k + ": from where to where"); assert.strictEqual(on.across, "100% border-box no-repeat", k); assert.deepStrictEqual([off, mark], ["none", 0], k + ", let go"); }
    assert.strictEqual(e.foot.whole, false, "a card with no whole number of points"); assert.deepStrictEqual(e.foot.px, Array(3).fill(dark ? "rgb(51, 51, 53)" : C.press), "its foot in the picture (the band drawn in whole points ended one short: a white line under the grey; in the dark the card's own faint line)");
    assert.strictEqual(e.first.on.at[0], 0, "the first row's from the card's top"); assert.ok(e.middle.on.at[0] > 100 && e.sheet.on.at[0] > 40);
  });

  test(`${mode}: a menu up: its own row lights at once; a finger resting on the page under it only closes it, and lights nothing; nor does a day of a calendar that finger only stops`, () => {
    const u = touch().menuUp, d = touch().days; assert.deepStrictEqual([u.open, u.row, u.still, u.after, u.view], [true, true, true, false, "client"]); assert.ok(/^(next|miss)/.test(u.on), "a row under the finger: " + u.on); inOrder(u.log, ["down", "t240", "up", "u200"], "a rest of 0.3 s"); never(u.log, /^\+/, "that touch (the row lit, though nothing was pressed)");
    assert.deepStrictEqual(d, { month: [true, "rgba(0, 0, 0, 0)"], week: [true, "rgba(0, 0, 0, 0)"] }, "the days sliding (.dragged): plain, as v396 kept them");
  });

  test(`${mode}: a workout held: grey, lifted in its grey over a plain row, in its own colour once the menu is up`, () => {
    const { held: h, colours: C } = touch(); inOrder(h.log, ["t120", "+prr next1", "t240", "-prr next1"], "lit, then lifted"); assert.deepStrictEqual(h.lift, { dur: "160ms", copy: C.press, row: h.card }, "the copy grey, the row under it plain (or its square corners would show round the copy's)");
    assert.strictEqual(h.menu, true); assert.deepStrictEqual(h.up, { dur: "", copy: h.card, row: h.card }, "the menu up (the lift grown from 0.24 s to its 0.4)"); assert.deepStrictEqual([h.lit, h.under], [0, "none"], "nor any grey of its card's edge behind it");
  });

  test(`${mode}: the page a tapped row led away from slides back in without that press`, () => {
    const p = touch().picture; assert.strictEqual(p.view, "client", "the tap opened her page"); assert.ok(p.rows >= 10, "the picture under the swipe has the list: " + p.rows); assert.strictEqual(p.lit, 0);
  });

  test(`${mode}: under a Mac's cursor a client's row takes a soft grey and nothing in it grows or moves; the rows beside it stay; a press is Apple's grey at once, at full strength`, () => {
    const r = cursor(), C = r.colours; assert.strictEqual(r.cursor, true); assert.strictEqual(C.hover, mode === "dark" ? "rgba(255, 255, 255, 0.07)" : "rgba(130, 130, 155, 0.12)");
    const [a0, it0, b0] = r.rest, [a, it, b] = r.over; assert.deepStrictEqual([a, b], [a0, b0], "the rows beside it, to the hundredth of a point"); assert.deepStrictEqual([it.row, it.button, it.strong], [it0.row, it0.button, "1"], "its own box too"); assert.strictEqual(it.ground, C.hover);
    assert.strictEqual(it.kids.length, 3); assert.deepStrictEqual(it.kids, it0.kids, "the photo, the name and the count, to the hundredth of a point"); assert.deepStrictEqual(it.kids.map((k) => k.scale), ["none", "none", "none"]); assert.deepStrictEqual(r.ran, [], "nothing on its way as the cursor comes, presses and goes");
    for (const k of ["down", "downLater"]) { assert.deepStrictEqual([r[k][1].ground, r[k][1].li, r[k][1].strong, r[k][1].lit], [C.press, C.press, "1", true], k); assert.deepStrictEqual([r[k][0], r[k][2]], [a0, b0], k + ": the rows beside it"); }
    assert.deepStrictEqual(r.drift, r.downLater, "40 points along the row, the button still down: as pressed, since letting go there still opens it");
    assert.strictEqual(r.clicks, 1); assert.deepStrictEqual(r.up, r.over, "let go, the cursor still on it"); assert.deepStrictEqual(r.away, r.rest, "the cursor gone");
  });

  test(`${mode}: a redraw (each quiet minute's, each sync's) under a cursor that rests: the row made anew has its grey from its first frame, a button its own look; nothing comes in again`, () => {
    const r = cursor(), C = r.colours; assert.ok(r.redraw.found[1] >= 2 && r.redraw.found[1] < r.redraw.found[0], "Search found some: " + r.redraw.found); assert.deepStrictEqual(r.redraw.search, [[true, C.hover, "1", "none", 0]], "and as each letter typed in Search draws the list alone"); assert.deepStrictEqual(r.redraw.row, [[true, C.hover, "1", "none", 0]], "[under the cursor, ground, strength, its photo's scale, what is on its way], every frame of five redraws (v397: the row went from 1 to 0.85 again each time)");
    assert.strictEqual(r.redraw.button.length, 1, "the \"…\" beside a missed workout, one look: " + JSON.stringify(r.redraw.button)); assert.deepStrictEqual([r.redraw.button[0][0], r.redraw.button[0][2], r.redraw.button[0][4]], [true, "0.85", 0]); assert.strictEqual(r.redraw.after, false, "and a moment later the page's fades are back");
  });

  test(`${mode}: a row with a button of its own lights whole, from either; with less motion asked for, the same grey`, () => {
    const r = cursor(), C = r.colours; assert.ok(r.beside.button, "the missed workout has its \"…\""); assert.deepStrictEqual([r.beside.row, r.beside.button], [{ li: C.hover, button: C.none }, { li: C.hover, button: C.none }], "one grey, never laid on twice"); assert.strictEqual(r.beside.away.li, C.none);
    assert.deepStrictEqual(r.none, [C.none, C.none, C.hover], "a row nothing can press, one swiped open; and the same row as it is");
    assert.deepStrictEqual(r.calm, r.over); assert.deepStrictEqual(r.contrast, [true, "1", "0.85", "0.6", "1"], "a contrast theme draws no grey of ours: there the row dims under the cursor, and more when pressed");
  });

  test(`${mode}: a row slid open (a finger's at once, or after a rest that lit it or lifted its copy; two fingers' under a cursor): its ground goes straight from what it was to its swiped grey, never by way of what lies behind it`, () => {
    const press = mode === "dark" ? 58 : 209, grey = mode === "dark" ? 44 : 229, all = { ...touch().ground, ...cursor().ground }; assert.deepStrictEqual(Object.keys(all), ["next, at once", "next, after a rest", "missed, after a rest", "notification, at once", "notification, after a rest", "reorder, at once", "next, under a cursor", "missed, under a cursor", "notification, under a cursor", "reorder, under a cursor"]);
    for (const [k, r] of Object.entries(all)) {
      assert.ok(r && r.open && r.seen.length > 10, k + ": slid open"); const v = r.seen, end = v[v.length - 1], up = end >= v[0], runs = v.filter((x, n) => !n || x !== v[n - 1]).join(" ");
      if (/a rest/.test(k)) assert.strictEqual(v[0], press, k + ": lit as the slide begins"); assert.strictEqual(end, grey, k + ": its swiped grey, for as long as it is open: " + runs); assert.ok(v.every((x, n) => !n || (up ? x >= v[n - 1] - 1 : x <= v[n - 1] + 1)), k + ": a blink (in the dark 44 18 20 24 ... 44 under a cursor, 0 for a missed one; in light 209 255 253 ... 229 after a rest): " + runs);
    }
  });

  test(`${mode}: the weeks, the months and the day picker's months slid under a cursor that rests (two fingers on a trackpad, or the mouse's own drag): no day lights on the way, and the one they stop on does`, () => {
    const { slid } = cursor(); assert.deepStrictEqual(Object.keys(slid), ["week fingers", "week mouse", "month fingers", "month mouse", "picker fingers", "picker mouse", "picker fingers, a little and back", "picker fingers, slowly", "picker fingers, quickly", "picker fingers, the other way"]);
    for (const [k, r] of Object.entries(slid)) { assert.ok(r.ended, k + ": the film ended by itself, before the day was read"); assert.deepStrictEqual(r.first, [r.from], k + ": the day the cursor rests on is lit"); assert.ok(r.moved >= 10, k + " slid: " + r.moved + " frames"); assert.deepStrictEqual(r.lit, [], k + ": days lit while they passed under it"); assert.ok(r.under && (/back$/.test(k) ? r.under === r.from : r.under !== r.from), k + " stopped where it should"); assert.deepStrictEqual(r.last, [r.under], k + ": the one it stopped on (the picker's: Chrome left the grey on a day that had passed there, or on none, till the mouse moved)"); }
  });

  test(`${mode}: a mouse: a click that only closes a menu, or the row swiped open under it, lights nothing; one on another row goes through, and lights`, () => {
    const r = cursor(); assert.deepStrictEqual(r.menuUp, { open: true, lit: "none", after: false }); assert.deepStrictEqual(r.swiped, { during: "none", open: true, itself: "none", closed: true, again: true, another: "next2", closedToo: true });
    assert.deepStrictEqual(r.desk, { on: false, put: 0, left: 55 }, "and a computer's page has its looks where they always were: no class, not one rule put in, its 55 hover rules under their @media");
  });

  test(`${mode}: a touch screen no cursor ever comes to (every phone): a press, a tap and a scroll put no class on and touch not one rule of the style sheet`, () => {
    const r = pad(), C = r.colours; assert.deepStrictEqual([r.screen, r.start.on, r.start.fade], [[true, false], false, "0s"], "an iPad's page: hover: none, pointer: coarse");
    assert.deepStrictEqual(plain(r.rest), r.start.rows.map((_, k) => (k === 2 ? [C.press, C.press] : [C.none, C.none])), "a finger that rests: the press, as ever"); assert.deepStrictEqual([r.finger.on, r.finger.log, r.finger.rows], [false, [], r.start.rows], "never the class, and all as it was");
    assert.deepStrictEqual([r.finger.sheet.now, r.finger.sheet.other, r.finger.sheet.left], [r.finger.sheet.was, 0, 55]);
  });

  test(`${mode}: a cursor on an iPad: the row under it takes the Mac's soft grey at once, and nothing in it or beside it grows, moves or fades; a click is Apple's grey; a button dims; a redraw keeps it`, () => {
    const r = pad(), C = r.colours, at = (x, ground, li = C.none) => assert.deepStrictEqual(plain(x), r.start.rows.map((_, k) => (k === 1 ? [ground, li] : [C.none, C.none]))), boxes = (x) => x.rows.map((q) => [q.boxes, q.strong]);
    assert.deepStrictEqual([r.came.on, plain(r.came)], [true, plain(r.start)], "the cursor over the page's corner: no row lit"); assert.strictEqual(C.hover, mode === "dark" ? "rgba(255, 255, 255, 0.07)" : "rgba(130, 130, 155, 0.12)"); at(r.over, C.hover); at(r.down, C.press, C.press); at(r.up, C.hover);
    for (const k of ["came", "over", "down", "up"]) { assert.deepStrictEqual(boxes(r[k]), boxes(r.start), k + ": every box of the five rows, to the hundredth of a point, at full strength"); assert.strictEqual(r[k].fade, "0s", k); } assert.deepStrictEqual(r.ran, [], "nothing on its way as the cursor comes, presses and lets go");
    assert.deepStrictEqual(r.buttons, [["1", "0.85"], ["1", "0.85"]], "the bar's button and a Today circle"); assert.deepStrictEqual(r.redraw, [[true, C.hover, "1", 0]], "[under the cursor, ground, strength, what is on its way], every frame of five redraws");
  });

  test(`${mode}: what the cursor's first move does to the style sheet: each rule for a cursor stands where it stood, at the weight it had, and none is left behind that a touch screen never reads`, () => {
    const { sheet } = pad(); assert.deepStrictEqual([sheet.now, sheet.left], [sheet.was, 0], "as many rules as before, and no hover rule still under a mouse's or a touch screen's @media (one inside another at-rule would be missed: give it an @media of its own)");
    assert.deepStrictEqual(sheet.from.slice().sort(), ["@media (hover: hover) and (pointer: fine)", "@media (hover: none)"], "those blocks, and no other: " + sheet.other); assert.ok(sheet.other >= 45);
    assert.deepStrictEqual(sheet.to.slice().sort(), [":where(:root.cursor)", ":where(:root:not(.cursor))"], "behind a condition of no weight");
  });

  test(`${mode}: a finger that lands puts the cursor's grey out at once and lights only its own press, and nothing after it though the browser keeps its :hover there; a pencil held over the screen lights nothing; the cursor's next move brings the grey back`, () => {
    const r = pad(), C = r.colours, one = (k, ...g) => r.start.rows.map((_, n) => (n === k ? g : [C.none, C.none])), t = r.touch; assert.deepStrictEqual(plain(t.grey), one(1, C.hover, C.none));
    assert.deepStrictEqual([t.landed.on, plain(t.landed)], [false, plain(r.start)], "landed on another row"); assert.deepStrictEqual(plain(t.lit), one(3, C.press, C.press), "resting there"); assert.deepStrictEqual([t.after.on, t.after.rows], [false, r.start.rows], "let go"); assert.deepStrictEqual([t.kept.on, t.kept.rows], [false, r.start.rows], "the :hover iOS leaves there"); assert.deepStrictEqual(plain(t.would)[3], [C.hover, C.none], "(with the class it would show: the check sees what it looks for)"); assert.deepStrictEqual(t.log, ["off"], "the class off once, and not on again for that touch");
    assert.deepStrictEqual([r.again.on, plain(r.again)], [true, one(1, C.hover, C.none)]); assert.deepStrictEqual([r.pen.on, plain(r.pen)], [false, plain(r.start)], "a pencil"); assert.deepStrictEqual([r.penGone.on, plain(r.penGone)], [true, one(1, C.hover, C.none)]);
  });

  test(`${mode}: a scroll under a cursor that rests puts its grey out from the wheel's first turn, and it is back with the cursor's own next move, on the row it is over by then; the week slid under it lights no day on the way`, () => {
    const r = pad(), C = r.colours, w = r.wheel; assert.strictEqual(w.moved, 132, "two rows on"); assert.deepStrictEqual([w.on, w.log, plain(w)], [false, ["off"], plain(r.start)], "scrolled, the cursor where it was: iOS tells the page of moves meanwhile, some at places the cursor is not at");
    assert.strictEqual(w.under, 3); assert.deepStrictEqual(plain(w.then), r.start.rows.map((_, k) => (k === 3 ? [C.hover, C.none] : [C.none, C.none])), "it moves"); assert.deepStrictEqual(r.told, [true, false, false, false, false, true, false, true, false, true, false, true, false, true, true], "a move; the wheel; a move told in the same breath; one told 0.1 s after the wheel; 0.2 s on; a move; the page scrolled; a move after 0.2 s; a finger's; a move; a list inside the page scrolled (no one outside it hears that by itself); a move after 0.2 s; a finger's on a thing that keeps its events to itself; the wheel, then a press with no move; let go");
    const d = r.week; assert.deepStrictEqual(d.first, [d.from], "the day it rests on"); assert.ok(d.moved >= 10, "slid: " + d.moved + " frames"); assert.deepStrictEqual(d.lit, [], "days lit as they passed under it, or once they stood, before it moved"); assert.ok(d.under && d.under !== d.from, "a week on"); assert.deepStrictEqual(d.last, [d.under], "it moves"); assert.ok(d.told.moved >= 10, "slid back: " + d.told.moved + " frames"); assert.deepStrictEqual([d.told.scrolls, d.told.on, d.told.lit], [1, 0, []], "told of a move at every frame meanwhile, and of a scroll as the week turns: [that scroll, frames with the class on, days lit] on the way"); assert.strictEqual(d.told.then[1], true, "and once they stand, a move counts again");
  });

  test(`${mode}: a touch screen's own rules that take a tap's hover back (the ramp, the pyramid, the set count) hold for a finger, and give way to a cursor`, () => {
    assert.deepStrictEqual(pad().undo, { ".ex-icons .ramp-btn": ["1", "1", "0.7", "1"], ".ex-icons .pyr-btn": ["1", "1", "0.7", "1"], ".tracker .tr-count": ["1", "1", "0.85", "1"], ".ex-icons button:not(.ramp-btn, .pyr-btn)": ["1", "1", "0.7", "1"] }, "its strength: at rest, where a finger left its :hover, under a cursor, the cursor gone");
  });
}

test("a browser too old for a rule inside a rule: a cursor there lights nothing, as before, and the page keeps every rule it had", () => {
  const { old, colours: C } = run("ipad").light; assert.deepStrictEqual(Object.keys(old), ["refuses", "leaves out"]);
  for (const [k, r] of Object.entries(old)) { assert.ok(r.tried >= 45, k + ": tried " + r.tried); assert.deepStrictEqual([r.sheet.now, r.sheet.other, r.sheet.left], [r.sheet.was, 0, 55], k); assert.ok(r.rows.every((x) => x.ground === C.none && x.li === C.none), k); }
});

test("the still copy of a page kept for the swipe back, and a held row's menu, begin by putting the press out; nothing lights while the pages slide", () => {
  assert.ok(/e\.isPrimary === false \|\| e\.ctrlKey \|\| e\.button > 0 \|\| swipeHolds\(\)\) return;/.test(src), "pointerdown");
  assert.ok(/function captureScreen\(\) \{[^\n]*\n\s*prDrop\(\);/.test(src), "captureScreen"); assert.ok(/p\.box\.style\.transitionDuration = ""; prDrop\(\); for \(const n of p\.box\.querySelectorAll\("\.prr, \.pr"\)\) n\.classList\.remove\("prr", "pr"\);/.test(src), "lpOpen");
});
