import { expect, test, type Page } from "@playwright/test";
import { CORS, LIVE, OPEN, localApi, questionCount } from "./api";

// Three places and You (tech-katta-context 53, phase 2): the phone bar, the sidebar, one Solve list (Problems and Warm-ups), the old Simulator address.

async function open(page: Page, who: "out" | "in" = "in") {
  await localApi(page, who === "in");
  await page.route(`${LIVE}/v1/auth/config`, (r) => r.fulfill({ json: { enabled: true, clientId: "test" }, headers: CORS }));
  await page.route(`${LIVE}/v1/me`, (r) => (who === "in" ? r.fulfill({ json: { user: { name: "Asha", email: "asha@example.com" } }, headers: CORS }) : r.fulfill({ status: 401, json: {}, headers: CORS })));
  await page.route(`${LIVE}/v1/events`, (r) => r.fulfill({ status: 204, headers: CORS }));
  await page.route(`${LIVE}/v1/me/**`, (r) => r.fulfill({ status: 204, headers: CORS }));
}

test("phone: the bar is Home, Learn, Solve, You, each at least 44 px, You shows the initial @phone", async ({ page }) => {
  await open(page);
  await page.goto("/home");
  const items = page.locator(".tabbar a, .tabbar button");
  await expect(items).toHaveText(["Home", "Learn", "Solve", "You"]);
  for (const el of await items.all()) { const b = (await el.boundingBox()) ?? { width: 0, height: 0 }; expect(b.width, await el.innerText()).toBeGreaterThanOrEqual(44); expect(b.height).toBeGreaterThanOrEqual(44); }
  await expect(page.locator(".tabbar [data-you].has-i")).toBeVisible();
  await expect(page.locator(".tabbar [data-you] i")).toHaveAttribute("data-i", "A");
  await page.goto("/problems");
  await expect(page.locator(".tabbar a[aria-current]")).toHaveText("Solve");
});

test("phone: the URL shortener canvas is two taps from Home @phone", async ({ page }) => {
  await open(page);
  await page.goto("/home");
  await page.locator(".tabbar a", { hasText: "Solve" }).click();
  await expect(page).toHaveURL(/\/problems$/);
  await expect(page.locator("[data-pane=problems] a.lesson").first()).toBeInViewport(); // the first problem is on the first screen: no preview in the way
  await page.locator("[data-pane=problems] a.lesson", { hasText: "URL shortener" }).click();
  await expect(page).toHaveURL(/\/problems\/url-shortener$/);
});

test("Solve is one list: Problems and Warm-ups, kept in the #fragment; /simulator opens the warm-ups; challenges left the list", async ({ page }) => {
  await open(page);
  await page.goto("/problems");
  await expect(page.locator("[data-pane=problems]")).toBeVisible();
  await expect(page.locator("[data-filter]")).toHaveCount(2); // SITE-REVIEW.md: one place to practise
  await expect(page.locator("[data-filter=challenges], [data-pane=challenges]")).toHaveCount(0);
  await page.locator("[data-filter=warm-ups]").click();
  await expect(page).toHaveURL(/\/problems#warm-ups$/);
  await expect(page.locator("[data-pane=warm-ups] a.lesson")).toHaveCount(5);
  await page.locator("[data-filter=problems]").click();
  await expect(page).toHaveURL(/\/problems$/);
  await page.goto("/simulator");
  await expect(page).toHaveURL(/\/problems#warm-ups$/);
  await expect(page.locator("[data-pane=warm-ups]")).toBeVisible();
  await page.goto("/simulator/ind-vs-pak"); // a warm-up keeps its own address
  await expect(page).toHaveURL(/\/simulator\/ind-vs-pak$/);
});

test("the sidebar groups Learn and Solve, one row per place, and no menu says Practice, Simulator or Challenges", async ({ page }) => {
  await open(page);
  await page.goto("/problems#warm-ups");
  const side = page.locator("aside.side");
  await expect(side.locator(".side-head:visible")).toHaveText(["Learn", "Solve"]); // the account is in the top header since 2026-12-06
  await expect(side.locator(".side-row.on")).toHaveText(/Problems/); // the list's tabs pick Problems or Warm-ups; the sidebar does not repeat them
  const text = await side.innerText();
  expect(text).not.toMatch(/Practice|Simulator|Challenges|Warm-ups|Dashboard|Interview questions/);
});

// 2026-12-06: fanout.sh, internals.build and Hello Interview share one frame, and so does this site on wide screens: a slim header over the page
// says where you are and holds search, theme and the account; the sidebar only moves you around. The workspace and the simulator keep their own bars.
test("wide screens: the top header has the breadcrumb, search, theme and the account; the sidebar has none of them", async ({ page }) => {
  await open(page, "out");
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/learn/concepts/caching");
  const top = page.locator(".top");
  await expect(top.locator(".top-crumbs")).toHaveText(/^Concepts\/Caching$/);
  await expect(top.locator(".top-crumbs a")).toHaveAttribute("href", "/learn/concepts");
  await expect(top.locator(".search-btn")).toBeVisible();
  await expect(top.locator("#theme")).toBeVisible();
  await expect(top.locator(".top-signin")).toBeVisible();
  await expect(top.locator(".top-you")).toBeHidden();
  await expect(top.locator(".logo, .links, .top-cta")).toHaveCount(3);
  for (const s of [".logo", ".links", ".top-cta"]) await expect(top.locator(s)).toBeHidden();
  await expect(page.locator("#view .crumbs:visible")).toHaveCount(0); // said once, in the header
  await expect(page.locator("aside.side [data-search], aside.side [data-theme-btn], aside.side .side-row[href='/me']")).toHaveCount(3);
  await expect(page.locator("aside.side [data-search]:visible, aside.side [data-theme-btn]:visible, aside.side .side-row[href='/me']:visible")).toHaveCount(0);
  const none = { x: -1, y: 0, width: -1, height: 999 };
  const b = (await top.boundingBox()) ?? none, side = (await page.locator("aside.side").boundingBox()) ?? none;
  expect(b.x, "the header starts at the sidebar's edge").toBeCloseTo(side.width, 0);
  expect(b.height, "a slim bar").toBeLessThanOrEqual(64);
  await page.goto("/problems");
  await expect(top.locator(".top-crumbs")).toHaveText("Problems");
  // the workspace has its own bar: no header there, and the sidebar keeps search and theme
  await page.goto("/problems/sandbox");
  await expect(top).toBeHidden();
  await expect(page.locator("aside.side [data-search]")).toBeVisible();
});

test("wide screens, signed in: the header's account shows your initial and name and opens /me", async ({ page }) => {
  await open(page, "in");
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/home");
  const you = page.locator(".top .top-you");
  await expect(you).toBeVisible();
  await expect(you).toHaveText("AAsha");
  await expect(page.locator(".top .top-signin")).toBeHidden();
  await expect(page.locator(".top .top-crumbs")).toHaveText("Home");
  await you.click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.locator(".top .top-crumbs")).toHaveText("You");
});

test("phones: no breadcrumb in the top bar and no account chip; the page keeps its own breadcrumb @phone", async ({ page }) => {
  await open(page, "out");
  await page.goto("/learn/concepts/caching");
  await expect(page.locator(".top .top-crumbs, .top .top-you, .top .lbl-s")).toHaveCount(4); // drawn, but hidden on phones
  for (const s of [".top-crumbs", ".top-you"]) await expect(page.locator(`.top ${s}`)).toBeHidden();
  await expect(page.locator(".top kbd.lbl-s")).toBeHidden(); // the search button is an icon here (its name is still read out)
  await expect(page.locator("#view .crumbs").first()).toBeVisible();
});

// 2026-12-06 (owner, after fanout.sh's overview): Home is calm, with no 3D. Box 1 has a Concepts, a Components and a Practice
// row of three items each, the next ones not done; box 2 has every lesson as a card, one section at a time.
test("Home is a course overview: three rows of what is next, then every lesson by section, and no 3D", async ({ page }) => {
  await open(page, "in");
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("tk-r3d-progress", JSON.stringify({ read: { "concepts/networking-essentials": 1 }, best: {} })));
  await page.goto("/home");
  const rows = page.locator(".ov-box .ov-row");
  await expect(rows.locator("h3")).toHaveText(["Concepts", "Components", "Practice"]);
  for (const r of await rows.all()) await expect(r.locator(".ov-tile")).toHaveCount(3);
  const firstConcept = rows.first().locator(".ov-tile").first();
  await expect(firstConcept).not.toContainText("Networking for system design"); // read already: the next one leads
  await expect(rows.nth(2).locator(".ov-tile").first()).toHaveAttribute("href", /^\/problems\/[\w-]+$/);
  await expect(page.locator("#view canvas")).toHaveCount(0);
  // box 2: Concepts first; another section replaces it
  const all = page.locator(".ov-all");
  await expect(all.locator("[data-ov-pane=concepts]")).toBeVisible();
  await expect(all.locator("[data-ov-pane=concepts] .ov-card.done")).toHaveCount(1);
  await all.locator("[data-ov-tab=components]").click();
  await expect(all.locator("[data-ov-pane=concepts]")).toBeHidden();
  await expect(all.locator("[data-ov-pane=components] .ov-card").first()).toHaveAttribute("href", /^\/learn\/components\//);
  await expect(all.locator("[data-ov-tab=components]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".top-crumbs")).toHaveText("Home");
});

test("Home's Practice row stays full when the problem begun last is the last one", async ({ page }) => {
  await open(page, "in");
  // the last problem in the order Home uses (the API's list), not the grouped page's
  const list = (await (await fetch(`${OPEN}/v1/articles`)).json()) as { articles: { section: string; group: string; slug: string }[] };
  const last = list.articles.filter((a) => a.section === "interview-questions" && a.group !== "start").pop()?.slug ?? "";
  await page.goto("/");
  await page.evaluate((slug) => localStorage.setItem("tk-lab-v1", JSON.stringify({ version: 1, current: "d1", designs: { d1: { id: "d1", name: "a", updated: 500, problem: slug, nodes: [{ id: "a", type: "server", x: 0, y: 0 }, { id: "b", type: "server", x: 0, y: 0 }], edges: [] } } })), last);
  await page.goto("/home");
  const tiles = page.locator(".ov-box .ov-row").nth(2).locator(".ov-tile");
  await expect(tiles).toHaveCount(3);
  await expect(tiles.first()).toHaveAttribute("href", `/problems/${last}`);
  await expect(tiles.first()).toContainText("Continue solving");
});

test("Interview guides: every problem's answer is a row to read, with no second Solve button", async ({ page }) => {
  await open(page);
  await page.goto("/learn/interview-questions");
  await expect(page.locator(".headline .thin")).toHaveText("Interview guides");
  await expect(page.locator("li.ans")).toHaveCount(await questionCount());
  const first = page.locator("li.ans").first();
  await expect(first.locator("a.lesson")).toHaveAttribute("href", /\/learn\/interview-questions\/[\w-]+$/);
  await expect(page.locator("li.ans a[href^='/problems/']")).toHaveCount(0);
});

// tech-katta-feedback#8: on phones and tablets the logo had search beside it and a wide gap before theme and Sign in. Search, theme and Sign in now sit together on the right.
test("the top bar groups search, theme and Sign in on the right below 1000 px; the desktop bar is as it was", async ({ page }) => {
  await open(page, "out");
  const edges = () =>
    page.evaluate(() => {
      const q = (s: string) => { const e = document.querySelector(s) as HTMLElement | null; const r = e?.getBoundingClientRect(); return r && r.width ? { l: r.left, r: r.right } : null; };
      return { logo: q(".top .logo"), search: q(".top .search-btn"), theme: q(".top #theme"), signin: q(".top .top-signin"), sw: document.documentElement.scrollWidth, iw: innerWidth };
    });
  for (const [w, h] of [[320, 579], [360, 740], [402, 674], [768, 900]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/");
    await expect(page.locator(".top #theme")).toBeVisible();
    const e = await edges();
    expect(e.search && e.theme && e.signin && e.logo, `${w}: all four are drawn`).toBeTruthy();
    expect((e.theme?.l ?? 0) - (e.search?.r ?? 0), `${w}: theme is right beside search (the bar's own gap: 8 to 28 px; it was up to 368)`).toBeLessThanOrEqual(32);
    expect((e.signin?.l ?? 0) - (e.theme?.r ?? 0), `${w}: Sign in is right beside theme`).toBeLessThanOrEqual(40);
    expect(e.sw, `${w}: no sideways scroll`).toBeLessThanOrEqual(e.iw);
    if (w >= 360) expect((e.search?.l ?? 0) - (e.logo?.r ?? 0), `${w}: search is away from the logo`).toBeGreaterThan(20);
  }
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/");
  await expect(page.locator(".top .links")).toBeVisible();
  const d = await edges();
  expect((d.theme?.l ?? 0) - (d.search?.r ?? 0), "desktop: the gap between search and theme is the usual one").toBeLessThanOrEqual(32);
  expect((d.search?.l ?? 0) - (d.logo?.r ?? 0), "desktop: the links sit between the logo and search").toBeGreaterThan(300);
});

// The footer's blurb was squeezed into a column 70 px wide between 761 and 1300 px (three columns); it now has the row to itself, with the links below.
test("the footer keeps its blurb readable on tablets and small laptops (drills, guides)", async ({ page }) => {
  await open(page, "out");
  for (const path of ["/drills", "/guides"]) {
    for (const [w, h] of [[768, 900], [1024, 768], [1280, 800]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(path);
      await expect(page.locator(".foot p")).toBeVisible();
      // The page can swap its footer once while it loads, so each reading looks the footer up again; a footer that was swapped out reads as 0 wide.
      const blurb = () => page.evaluate(() => { const p = document.querySelector(".foot p"); if (!p) return { w: 0, lines: 99 }; return { w: p.getBoundingClientRect().width, lines: Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)) }; });
      await expect.poll(async () => (await blurb()).w, { message: `${path} at ${w}: the blurb is wide enough to read` }).toBeGreaterThan(300);
      expect((await blurb()).lines, `${path} at ${w}: and short`).toBeLessThanOrEqual(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} at ${w}: no sideways scroll`).toBe(true);
    }
  }
});

// ---- An article as a lesson (2026-12-06, after fanout.sh) ----
test("an article is a lesson: title card, Used in, numbered pager, and a bar with its place in the group", async ({ page }) => {
  await open(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/learn/concepts/caching");
  const card = page.locator(".lesson-card");
  await expect(card.locator("h1")).toContainText("Caching");
  await expect(card.locator(".lesson-no")).toHaveText("01.04"); // the 4th lesson of Concepts' 1st group, Core
  await expect(card.locator(".lesson-crumb a")).toHaveAttribute("href", "/learn/concepts");
  await expect(card.locator("[data-reading]")).toHaveCount(0); // one way to read: no Story | Text switch
  // the video's space, under the title card: until the video is made, the frame says so; the bar's Video goes to it
  await expect(page.locator(".lesson-video .lv-head")).toContainText("01.04");
  await expect(page.locator(".lesson-video .lv-soon")).toBeVisible();
  await expect(page.locator(".lesson-video video")).toHaveCount(0);
  await expect(page.locator(".lesson-bar [data-video]")).toBeVisible();
  // beside the text: the problems that use caching, each opening its canvas; then the contents
  const used = page.locator(".used-rail a");
  await expect(used.first()).toBeVisible();
  await expect(page.locator(".used-rail a[href='/problems/url-shortener']")).toHaveCount(1);
  await expect(page.locator(".used-inline")).toBeHidden(); // its narrow-screen copy
  // the end: numbered Previous / Next
  await expect(page.locator(".pager .page-link").first()).toContainText("01.03");
  await expect(page.locator(".pager .page-link.next")).toContainText("01.05");
  // the bar: the lesson's place, the group's list (Escape closes it), and the tick
  const bar = page.locator(".lesson-bar");
  await expect(bar.locator(".lb-list")).toContainText("Core");
  await expect(bar.locator(".lb-list small")).toHaveText("4/9");
  await bar.locator(".lb-list").click();
  await expect(bar.locator(".lb-pop")).toBeVisible();
  await expect(bar.locator(".lb-pop a[aria-current]")).toContainText("Caching");
  await page.keyboard.press("Escape");
  await expect(bar.locator(".lb-pop")).toBeHidden();
  await expect(bar.locator(".lb-list")).toBeFocused();
  await bar.locator("[data-done]").click();
  await expect(bar.locator("[data-done]")).toHaveAttribute("aria-label", "Done");
  await expect(page).toHaveURL(/\/learn\/concepts\/caching$/); // the tick marks it here; it does not move on
  await expect(page.locator(".side-sub a[aria-current]")).toHaveText("Caching");
  await bar.locator(".lb-next").click();
  await expect(page).toHaveURL(/\/learn\/concepts\/sharding$/);
  await expect(page.locator(".lesson-bar .lb-list small")).toHaveText("5/9");
  // a problem's answer lists what it uses instead
  await page.goto("/learn/interview-questions/url-shortener");
  await expect(page.locator(".used-rail > .mono")).toHaveText("Uses");
  await expect(page.locator(".used-rail a[href='/learn/concepts/caching']")).toHaveCount(1);
  // a page with no lesson bar keeps no space for one
  await page.goto("/learn/concepts");
  await expect(page.locator(".lesson-bar")).toHaveCount(0);
  expect(await page.evaluate(() => document.body.classList.contains("has-lesson-bar"))).toBe(false);
});

// Intent: an article whose video is made shows it from our video host, in the same space, instead of "on its way".
test("an article with a video embeds it from video.katta.cc", async ({ page }) => {
  await open(page);
  await page.goto("/learn/concepts/networking-essentials");
  const frame = page.locator(".lesson-video iframe.lv-frame");
  await expect(frame).toHaveAttribute("src", "https://video.katta.cc/watch/networking-essentials");
  await expect(frame).toHaveAttribute("title", /^Video: Networking/);
  await expect(page.locator(".lesson-video .lv-head")).toContainText("8:53");
  await expect(page.locator(".lesson-video .lv-soon")).toHaveCount(0);
});

test("phone: an article's lesson bar takes the tab bar's place, and the title card clears the top bar @phone", async ({ page }) => {
  await open(page);
  await page.goto("/learn/concepts/caching");
  await expect(page.locator(".lesson-bar")).toBeVisible();
  await expect(page.locator(".tabbar")).toBeHidden();
  await expect(page.locator(".lesson-bar .lb-next")).toBeVisible();
  const top = (await page.locator(".top").boundingBox())?.height ?? 0, card = (await page.locator(".lesson-card").boundingBox())?.y ?? 0;
  expect(card, "the card starts below the fixed top bar").toBeGreaterThanOrEqual(top);
  await expect(page.locator(".used-inline")).toBeVisible();
  await expect(page.locator(".lesson-video .lv-soon")).toBeVisible(); // every article keeps the video's space
  const bar = (await page.locator(".lesson-bar").boundingBox()) ?? { x: 0, width: 0 }, next = (await page.locator(".lesson-bar .lb-next").boundingBox()) ?? { x: 0, width: 999 };
  expect(next.x + next.width, "Next stays on screen").toBeLessThanOrEqual(bar.x + bar.width);
  await page.goto("/learn/real-systems/discord-messages"); // a long group name, "Case studies"
  const next2 = (await page.locator(".lesson-bar .lb-next").boundingBox()) ?? { x: 0, width: 999 };
  expect(next2.x + next2.width).toBeLessThanOrEqual(bar.x + bar.width);
  await page.goto("/home");
  await expect(page.locator(".tabbar")).toBeVisible();
});
