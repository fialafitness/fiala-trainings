// v307 (the audit of 15 Nov 2026, its visible fixes, each the owner's pick after pictures) and v308 (his ask after the pictures: "Build and switch to
// verify"). visible.test.js pinned their markup and CSS rules as text and drove their code in stand-in elements with no layout; nothing measured
// what the owner sees. Here headless Chrome lays out the real page (look-v307-probe.mjs, a made-up client) on a 402-point phone, and Chrome's own
// accessibility tree gives what VoiceOver is handed.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test, assert } from "./assert.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const P = JSON.parse(execFileSync(process.execPath, [path.join(here, "look-v307-probe.mjs")], { encoding: "utf8", timeout: 120000 }).trim().split("\n").pop());
const rgb = (c) => (/rgba?\(([^)]+)\)/.exec(c || "") || [, "0,0,0"])[1].split(",").map(Number);
const lum = (c) => { const [r, g, b] = rgb(c).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mid = (b) => b.y + b.h / 2;
// a card of labelled rows, as Apple's sign-in forms: each label 92 wide on the left, its box after it on the same line, 52 tall at least, all in one card
function labelled(card, labels, what) {
  assert.ok(card && card.rows, what + ": a card of rows");
  assert.deepStrictEqual(card.rows.map((r) => r.lab && r.lab.text), labels, what + ": each box has its label beside it");
  for (const r of card.rows) {
    const n = what + " " + r.lab.text;
    assert.ok(Math.abs(r.lab.box.w - 92) < 0.5, n + ": the label 92 wide (" + r.lab.box.w + ")");
    assert.ok(Math.abs(r.input.box.x - r.lab.box.r - 12) < 0.5, n + ": the box right after it, 12 apart");
    assert.ok(Math.abs(mid(r.input.box) - mid(r.lab.box)) < 1.5, n + ": on one line with its label");
    assert.ok(r.li.h >= 52 - 0.5, n + ": a row 52 tall (" + r.li.h + ")");
    assert.ok(r.li.y >= card.card.y - 0.5 && r.li.b <= card.card.b + 0.5, n + ": inside the card");
    assert.ok(contrast(r.input.phColor, card.bg) >= 4.5, n + ": its hint in Apple's grey, readable (" + contrast(r.input.phColor, card.bg).toFixed(2) + ":1, the audit found 1.5:1)");
  }
}

test("v307 (#24): the sign-in's Email and Password are labelled rows in one card, the hints readable; VoiceOver hears each label", () => {
  assert.ok(!P.error, P.error);
  const cards = P.vLogin; assert.ok(Array.isArray(cards) && cards.length === 1, "one card");
  labelled(cards[0], ["Email", "Password"], "Sign in");
  assert.deepStrictEqual([P.ax.loginEmail && P.ax.loginEmail.name, P.ax.loginPassword && P.ax.loginPassword.name], ["Email", "Password"]);
});

test("v308: Create account's Name, Email and Phone in one card, its passwords in a card of their own, the second labelled Verify, with \"At least 8 characters.\" under them; VoiceOver hears \"Verify password\" and the line", () => {
  assert.ok(!P.error, P.error);
  const c = P.vSignup; assert.ok(Array.isArray(c) && c.length === 2, "two cards");
  labelled(c[0], ["Name", "Email", "Phone"], "Create account"); labelled(c[1], ["Password", "Verify"], "Create account's passwords");
  assert.ok(c[1].inGroup && c[1].card.y > c[0].card.b, "the passwords in a card of their own, below");
  assert.ok(c[1].foot && c[1].foot.text === "At least 8 characters." && c[1].foot.box.y >= c[1].card.b - 0.5, "the rule under the card");
  assert.ok(contrast(c[1].foot.color, "rgb(255, 255, 255)") >= 4.5, "in readable grey");
  assert.deepStrictEqual(P.ax.suPassword2, { name: "Verify password", description: "At least 8 characters.", role: "textbox" });
  assert.strictEqual(P.ax.suPassword && P.ax.suPassword.description, "At least 8 characters.");
});

test("v308: Change password and New password (the Forgot password email's page): New and Verify rows in one card with the rule under it; VoiceOver hears \"New password\", \"Verify password\" and the rule", () => {
  assert.ok(!P.error, P.error);
  for (const [sec, a, b] of [["vPassword", "pwNew", "pwNew2"], ["vRecovery", "recoveryPassword", "recoveryPassword2"]]) {
    const c = P[sec]; assert.ok(Array.isArray(c) && c.length === 1, sec + ": one card");
    labelled(c[0], ["New", "Verify"], sec);
    assert.ok(c[0].foot && c[0].foot.text === "At least 8 characters." && c[0].foot.box.y >= c[0].card.b - 0.5, sec + ": the rule under the card");
    assert.deepStrictEqual(P.ax[a], { name: "New password", description: "At least 8 characters.", role: "textbox" }, sec);
    assert.deepStrictEqual(P.ax[b], { name: "Verify password", description: "At least 8 characters.", role: "textbox" }, sec);
  }
});

test("v307 (#25): a failed save is a banner at the top of the page (an alert: the red mark, what went wrong and what is kept, a real Try again); on a page scrolled down nothing jumps when it comes or goes", () => {
  assert.ok(!P.error, P.error);
  const B = P.banner; assert.ok(B && !B.error && B.shown, B && B.error);
  const s = B.shown;
  assert.ok(s.first && s.role === "alert" && s.box, "the first thing on the page, an alert");
  assert.ok(s.icon && s.iconBox && Math.abs(s.iconBox.w - 22) < 0.5, "the red mark");
  assert.ok(/^Couldn.t save · The server said no\. Your changes are kept on this device\./.test(s.text), s.text);
  assert.ok(s.button && s.button.text === "Try again" && s.button.box.x > s.iconBox.r, "its button, Try again, at its end");
  assert.ok(Math.abs(s.refTop - s.top0) <= 1, "the page under the finger stayed where it was as the banner came (" + s.top0 + " to " + s.refTop + ")");
  assert.ok(s.scrolledBy >= s.box.h - 1, "moved by what the banner added above it");
  assert.ok(Math.abs(B.gone.refTop - B.gone.top1) <= 1 && B.gone.hidden, "and as it went (" + B.gone.top1 + " to " + B.gone.refTop + ")");
});

test("v307 (#25): while the banner is scrolled up out of sight the bar says \"Couldn't save\" in red; a tap there scrolls up to the banner, under the bar, and the bar is quiet again", () => {
  assert.ok(!P.error, P.error);
  const B = P.banner; assert.ok(B && !B.error, B && B.error);
  assert.deepStrictEqual(B.bar, { text: "Couldn’t save", cls: "err", red: true });
  assert.ok(B.tapped.scrollY === 0 && B.tapped.bannerBelowBar, "scrolled up, the banner in sight below the bar");
  assert.strictEqual(B.tapped.barAfter, "", "the bar quiet once the banner shows");
});

test("v307 (#6): the Monthly report sheet: Apple's switch (63 by 28, its knob 37 by 24) off by default, the month as a pop-up in Apple's grey with its chevron, the list in the sheet's grey, Share full width (since v389 Cancel is the X at the top)", () => {
  assert.ok(!P.error, P.error);
  const R = P.report; assert.ok(R && R.open, "the sheet opens from the client's page");
  assert.deepStrictEqual([R.sw.box.w, R.sw.box.h, R.sw.role, R.sw.checked], [63, 28, "switch", "false"]);
  assert.strictEqual(R.sw.bg, R.sw.off, "off: the switch's grey");
  assert.deepStrictEqual(R.sw.knob, { w: "37px", h: "24px", bg: "rgb(255, 255, 255)" });
  assert.ok(R.month && R.month.chev && R.month.color === R.month.grey, "the month: Apple's value grey, with the pop-up's chevron");
  assert.ok(R.list && R.list.bg === R.list.want && R.list.bg !== R.list.page, "the list a card of its own on the sheet's grey, as on every tall card (28 Dec 2026: this one stands as high as Apple's on a phone too, in their colours; before, a grey list on a white sheet, as still on a Mac)");
  assert.deepStrictEqual([R.shareText, R.cancelText.trim(), R.cancelLabel], ["Share", "", "Cancel"], "v389 (the owner's ask of 21 Dec 2026, 'the x everywhere'): Cancel is the X at the sheet's top, read as Cancel");
  assert.ok(R.share.w > 300 && R.cancel.w === 44 && R.cancel.b <= R.share.y && Math.round(R.cancel.x - R.sheetBox.x) === 16, "Share full width at the foot; the X 44 points round, 16 in at the top left, above it (" + JSON.stringify([R.share, R.cancel, R.sheetBox]) + ")");
});
