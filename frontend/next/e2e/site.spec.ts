import { expect, test, type Page } from "@playwright/test";
import { localApi } from "./api";
import { lite3d } from "./lite3d";

// The real site, end to end: every address opens the right page, the workspace runs, the lock holds, search, theme, phones.

const API = "https://prototype-api.katta.cc";
const CORS = { "access-control-allow-origin": "http://localhost:4173", "access-control-allow-credentials": "true" };
/** the visitor: sign-in off (nothing locked), signed out with sign-in on (the lock), or signed in */
async function visitor(page: Page, who: "off" | "out" | "in") {
  await localApi(page, who === "in");
  await page.route(`${API}/v1/auth/config`, (r) => r.fulfill({ json: { enabled: who !== "off", clientId: "test" }, headers: CORS }));
  await page.route(`${API}/v1/me`, (r) => (who === "in" ? r.fulfill({ json: { user: { name: "Asha", email: "asha@example.com" } }, headers: CORS }) : r.fulfill({ status: 401, json: {}, headers: CORS })));
  await page.route(`${API}/v1/events`, (r) => r.fulfill({ status: 204, headers: CORS }));
  await page.route(`${API}/v1/me/**`, (r) => r.fulfill({ status: 204, headers: CORS }));
}
const errors = (page: Page) => {
  const list: string[] = [];
  page.on("pageerror", (e) => list.push(String(e)));
  return list;
};

const PAGES: [string, RegExp][] = [
  ["/", /./], ["/home", /Home/], ["/learn/concepts", /Concepts/], ["/learn/concepts/caching", /Caching/], ["/problems", /Problems/], ["/simulator", /Problems/],
  ["/simulator/ind-vs-pak", /./], ["/me", /You/], ["/privacy", /./], ["/terms", /Terms/], ["/learn/quick-notes", /Quick Notes/], ["/problems/sandbox", /Sandbox/], ["/practice", /Practice/],
];
for (const [path, h] of PAGES) {
  test(`${path} is a 3D page`, async ({ page }) => {
    await visitor(page, "in");
    const errs = errors(page);
    await page.goto(path);
    await expect(page.locator("#view")).toBeAttached();
    await expect(page).toHaveTitle(h);
    expect(await page.locator("[class*='AppShell'], [class*='layout_']").count(), "no React frame").toBe(0);
    expect(errs).toEqual([]);
  });
}

test("an unknown address is the 3D not-found page, with status 404", async ({ page }) => {
  await visitor(page, "in");
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("Nothing runs")).toBeVisible();
});

test("old /dashboard links land on their pages", async ({ page }) => {
  await visitor(page, "in");
  await page.goto("/dashboard/concepts/caching/");
  await expect(page).toHaveURL(/\/learn\/concepts\/caching$/);
  await page.goto("/dashboard/#problems/url-shortener");
  await expect(page).toHaveURL(/\/problems\/url-shortener$/);
});

test("signed out: an article shows its public part and the sign-in card, a list stays open, /home shows the card in place of its personal content", async ({ page }) => {
  await visitor(page, "out");
  await page.goto("/learn/concepts/caching");
  await expect(page.locator(".gate-card")).toBeVisible();
  await page.goto("/learn/concepts");
  await expect(page.locator(".gate-card")).toHaveCount(0);
  // Home is personal (progress, next concept): signed out, the card stands in its place (the owner's rule, 2026-11-24; it used to stay open)
  await page.goto("/home");
  // since 2026-12-06 the card is a slim bar, after fanout.sh's: "Track your progress. Sign in", which opens the sign-in card
  const signin = page.locator(".ov-track [data-ov-signin]");
  await expect(signin).toBeVisible();
  await expect(page.locator(".prog-line, .ov .tk")).toHaveCount(0); // nothing personal
  // the sign-in comes first (2026-12-05 review); the box under it is a preview of where you would start
  const [si, box] = await Promise.all([page.locator(".ov-track").boundingBox(), page.locator(".ov-box").boundingBox()]);
  expect((si?.y ?? 1e9) < (box?.y ?? 0)).toBe(true);
  await signin.click();
  await expect(page.locator(".signin .si-card")).toBeVisible();
  await page.locator(".si-close").click();
  const solve = page.locator(".ov .ov-solve");
  await expect(solve).toHaveAttribute("href", "/problems/url-shortener");
  await expect(solve).not.toContainText("solved");
});

test("signed out, /me is the sign-in card alone; signed in it has the account and clearing progress, no theme picker or progress tiles (2026-12-05 reviews)", async ({ page }) => {
  await visitor(page, "out");
  await page.goto("/me");
  await expect(page.locator(".you .si-card")).toBeVisible();
  await expect(page.locator(".you-themes, .you-keys, [data-clear]")).toHaveCount(0);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await visitor(page, "in");
  await page.goto("/me");
  await expect(page.locator(".headline")).toContainText("Your account");
  await expect(page.locator("[data-clear]")).toBeVisible();
  await expect(page.locator(".you-themes, .you-stats")).toHaveCount(0); // the theme button and the sidebar do those jobs (SITE-REVIEW.md)
});

test("one of each (round 2, 2026-12-05): one account row, only the article's own group in the sidebar, one Share, no second Solve, a six-link footer", async ({ page }) => {
  await visitor(page, "out");
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/learn/concepts");
  const acct = page.locator("aside.side .side-row[href='/me']"); // hidden while the top header shows the account (2026-12-06); the workspace's sidebar still has it
  await expect(acct).toHaveText("Sign in");
  await expect(page.locator(".top .top-signin")).toBeVisible();
  await expect(page.locator("aside.side [data-signin], aside.side [data-signout]")).toHaveCount(0);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await visitor(page, "in");
  await page.goto("/learn/interview-questions/url-shortener");
  await expect(acct).toHaveText("Asha");
  await expect(page.locator("aside.side .side-row.on")).toHaveText(/Interview guides/);
  await expect(page.locator(".side-sub")).toHaveCount(1); // the group you are reading, opened under its row (2026-12-06, after fanout.sh)
  await expect(page.locator(".side-sub a[aria-current]")).toHaveText("Design a URL shortener");
  await expect(page.locator("[data-share]")).toHaveCount(1);
  await expect(page.locator(".lesson-bar [data-share]")).toBeVisible();
  await expect(page.locator(".prose-head [data-share], .rail-cta, .try-lab")).toHaveCount(0); // a problem's guide: its one Solve is at the top
  await expect(page.locator("[data-solve]")).toHaveCount(1);
  await expect(page.locator("footer.foot nav a")).toHaveText(["Learn", "Problems", "Start here", "What's new", "Privacy", "Terms"]);
  // drills and decision guides belong to no section, so no row is lit (it used to light Concepts)
  await page.goto("/drills");
  await expect(page.locator("aside.side .side-row.on")).toHaveCount(0);
  // list rows: no tag that repeats the title, and no "Read the answer" on every answer row
  await page.goto("/learn/concepts");
  await expect(page.locator(".lesson", { hasText: "Caching" }).locator(".l-tag")).toHaveCount(0);
  await expect(page.locator(".lesson", { hasText: "When reads outnumber writes" }).locator(".l-tag")).toHaveText("Scaling reads"); // it adds something
  await page.goto("/learn/components");
  await expect(page.locator(".lesson", { hasText: "API gateways" }).locator(".l-tag")).toHaveCount(0); // "Gateway": the title says it (plural)
  await page.goto("/learn/interview-questions");
  await expect(page.getByText("Read the answer")).toHaveCount(0);
  // the landing ends with one block: the path cards are one line to /start
  await page.goto("/");
  await expect(page.locator(".lab-paths")).toHaveCount(0);
  await expect(page.locator(".lab-new a[href='/start']")).toBeVisible();
});

test("round 3 (2026-12-05): problem rows carry no repeated label, and /start's buttons line up", async ({ page }) => {
  await visitor(page, "in");
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/problems");
  await expect(page.locator("[data-pane='problems'] .lesson").first()).toBeVisible();
  await expect(page.getByText("Open the canvas →")).toHaveCount(0);
  await page.goto("/start");
  await expect(page.locator(".path > .btn")).toHaveCount(3);
  const tops = await page.locator(".path > .btn").evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().top)));
  expect(new Set(tops).size, "the three Start buttons sit on one line").toBe(1);
  // one label above a problem's title, its difficulty once (Q23's number carries "HARD" in the content)
  await page.goto("/problems/upi-switch");
  const label = page.locator(".sv-q label").first();
  await expect(label).toContainText(/23 · hard/i);
  await expect(label).not.toContainText(/hard · hard/i);
  await expect(page.locator(".sv-q .crumbs")).toHaveCount(0);
});

test("round 4 (2026-12-06): Free only where it means something, and nothing cut off", async ({ page }) => {
  // signed out, where sign-in is required: "Free" marks the sample that opens anyway
  await visitor(page, "out");
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/learn/concepts");
  await expect(page.locator(".lesson .free-tag").first()).toBeVisible();
  // Quick Notes says its name once: no label over the title, no second title inside the numbers card
  await page.goto("/learn/quick-notes");
  await expect(page.locator(".num-list")).toBeVisible();
  await expect(page.locator(".kicker")).toHaveCount(0);
  await expect(page.locator(".numbers-card .num-title")).toBeHidden();
});

test("round 4 (2026-12-06): signed in, no Free; the problem's tabs and the warm-up's parts all fit", async ({ page }) => {
  await visitor(page, "in");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/learn/concepts");
  await expect(page.locator(".lesson").first()).toBeVisible();
  await expect(page.locator(".lesson .free-tag").first()).toBeHidden(); // everything is open to this reader
  // a desktop: the five tabs fit, the last one is not cut to "Submis"
  await page.goto("/problems/url-shortener");
  const tabs = page.locator(".sv-tabs");
  await expect(tabs.getByText("Submissions")).toBeVisible();
  expect(await tabs.evaluate((t) => t.scrollWidth - t.clientWidth), "at 1440 px the five tabs fit").toBeLessThanOrEqual(1);
  await expect(tabs).not.toHaveAttribute("data-more", "");
  // a laptop's narrower pane: the row fades at its edge, and the open tab is scrolled clear of the fade
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await expect(tabs.getByText("Submissions")).toBeAttached();
  await expect(tabs).toHaveAttribute("data-more", "");
  await tabs.getByText("Submissions").click();
  await expect(tabs).not.toHaveAttribute("data-more", "");
  // the warm-up's five parts are all in view, none under the cost
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/simulator/ind-vs-pak");
  await expect(page.locator(".dock .part")).toHaveCount(5);
  const fit = await page.evaluate(() => { const right = document.querySelector(".dock-right")?.getBoundingClientRect().left ?? 0; return Array.from(document.querySelectorAll(".dock .part")).map((p) => p.getBoundingClientRect().right <= right + 1); });
  expect(fit).toEqual([true, true, true, true, true]);
});

test("signed out: the workspace is locked and loads no island", async ({ page }) => {
  await visitor(page, "out");
  const asked: string[] = [];
  page.on("request", (r) => asked.push(r.url()));
  await page.goto("/problems/ticket-booking");
  // signed out a problem is its title, difficulty and brief, then the sign-in card: no canvas, no judge, no island, no pop-up
  await expect(page.locator(".public-problem .si-card")).toBeVisible();
  await expect(page.locator(".signin")).toHaveCount(0);
  expect(asked.some((u) => u.includes("/3d/islands/"))).toBe(false);
  // a gated action (Run) opens the same card in a small dialog; "Not now" closes it
  await page.locator('[data-gated="run"]').click();
  await expect(page.locator(".signin .si-card")).toBeVisible();
  await page.locator(".signin .si-close").click();
  await expect(page.locator(".signin")).toHaveCount(0);
});

test("a problem: run, submit, replay in 2D and 3D, and back @3d", async ({ page }) => {
  test.slow(); // judging every test in the browser (9–14 s) and opening a replay (11–18 s) are real work
  await visitor(page, "in");
  await lite3d(page);
  const errs = errors(page);
  await page.goto("/problems/url-shortener");
  await expect(page.locator(".ws-host .solve")).toBeVisible({ timeout: 40_000 });
  await page.getByRole("button", { name: /Submit/ }).first().click();
  await expect(page.locator(".sv-console")).toContainText(/tests passed|Wrong design|Accepted/, { timeout: 30_000 });
  await page.locator(".sv-console summary", { hasText: "Test 7" }).first().click();
  await page.locator(".sv-console details[open]").getByText(/Replay this test/).first().click();
  await expect(page.locator(".sv-player")).toBeVisible();
  await page.locator(".sv-seg button", { hasText: "3D" }).click();
  await expect(page.locator(".sv-3d canvas")).toBeVisible();
  await page.locator(".sv-seg button", { hasText: "2D" }).click();
  await expect(page.locator(".sv-3d")).toHaveCount(0);
  await page.goto("/problems");
  await page.goBack();
  await expect(page.locator(".ws-host .solve")).toBeVisible({ timeout: 40_000 });
  expect(errs).toEqual([]);
});

test("search finds a problem (Ctrl K)", async ({ page }) => {
  await visitor(page, "in");
  await page.goto("/home");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("url short");
  await expect(page.locator(".search li").first()).toContainText(/URL/i);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/url-shortener/);
});

test("the theme switch persists across pages", async ({ page }) => {
  await visitor(page, "in");
  await page.goto("/home");
  await page.locator(".top #theme").click(); // the top header's switch (the sidebar's moved there on 2026-12-06; /me has none since SITE-REVIEW.md): Dark, then Light
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.goto("/learn/concepts");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("phone: the workspace brief, no sideways scroll on the main pages @phone", async ({ page }) => {
  await visitor(page, "in");
  for (const path of ["/home", "/learn/concepts", "/problems", "/me"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), `${path} scrolls sideways`).toBe(false);
  }
  await page.goto("/problems/menu-search");
  // the first visit opens on the problem, with a button to the canvas (phase 3 of context 53 replaced the brief card)
  await expect(page.locator(".ph-start")).toBeVisible();
  await page.locator(".ph-start .sv-submit").click();
  await expect(page.locator(".sv-pbar")).toBeVisible();
});
