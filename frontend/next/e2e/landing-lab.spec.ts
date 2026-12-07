import { expect, test, type Page } from "@playwright/test";
import { localApi } from "./api";

// The landing as a practice lab: a glimpse of the design canvas that asks for the sign-in (then the dashboard), the counts are the API's, /free lists the free shelf,
// and the first Submit on a problem shows a compact result card.

const API = "https://prototype-api.katta.cc";
const CORS = { "access-control-allow-origin": "http://localhost:4173", "access-control-allow-credentials": "true" };
async function signedOut(page: Page) {
  await localApi(page, false);
  await page.route(`${API}/v1/auth/config`, (r) => r.fulfill({ json: { enabled: true, clientId: "test" }, headers: CORS }));
  await page.route(`${API}/v1/me`, (r) => r.fulfill({ status: 401, json: {}, headers: CORS }));
  await page.route(`${API}/v1/events`, (r) => r.fulfill({ status: 204, headers: CORS }));
  await page.route(`${API}/v1/me/**`, (r) => r.fulfill({ status: 401, json: {}, headers: CORS }));
}
async function signedIn(page: Page) {
  await localApi(page, true);
  await page.route(`${API}/v1/auth/config`, (r) => r.fulfill({ json: { enabled: true, clientId: "test" }, headers: CORS }));
  await page.route(`${API}/v1/me`, (r) => r.fulfill({ json: { user: { name: "Asha", email: "asha@example.com" } }, headers: CORS }));
  await page.route(`${API}/v1/events`, (r) => r.fulfill({ status: 204, headers: CORS }));
  await page.route(`${API}/v1/me/**`, (r) => r.fulfill({ status: 204, headers: CORS }));
}

test("landing: today's hero is kept, and the canvas glimpse asks for the sign-in when a part is tapped, signed out", async ({ page }) => {
  await signedOut(page);
  await page.goto("/");
  await expect(page.locator(".hero h1")).toContainText("Everything for it, in one place");
  await expect(page.locator(".hero .actions a[href='/home']")).toContainText("Start preparing");
  await expect(page.getByRole("button", { name: /See what is inside/ })).toBeVisible();
  // the glimpse: the canvas's parts rail and the URL shortener's starting design, with its one thing to fix
  await page.locator("#demo").scrollIntoViewIfNeeded();
  await expect(page.locator(".cv-glimpse")).toBeVisible();
  await expect(page.locator(".cv-fix")).toContainText("1 thing to fix");
  // the starting design is drawn flat until the 3D takes over (2026-12-07): one of the two is always what shows
  await expect(page.locator('.cv-board.is-3d .cv-stage canvas, .cv-board:not(.is-3d) .cv-node[data-cv="Server"]').first()).toBeVisible();
  // a tap on a part opens the sign-in, and remembers to go to the dashboard afterwards
  await page.locator('.cv-part[data-cv="Database"]').click();
  await expect(page.locator('.signin[role="dialog"]')).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("tk-after-signin") || "{}").to)).toBe("/home");
});

test("after a sign-in that started on the landing, the visitor lands on the dashboard", async ({ page }) => {
  await signedIn(page);
  await page.addInitScript(() => { try { sessionStorage.setItem("tk-after-signin", JSON.stringify({ to: "/home", at: Date.now() })); } catch { /* blocked */ } });
  await page.goto("/");
  await expect(page).toHaveURL(/\/home$/);
});

test("signed in, a tap on the canvas glimpse opens the real problem", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");
  await page.locator("#demo").scrollIntoViewIfNeeded();
  // a part of the design, from the keyboard: the flat buttons stay in the tab order even when the 3D is drawn over them
  await page.locator('.cv-node[data-cv="Server"]').focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/problems\/url-shortener$/);
});

test("the chapter headings carry the API's real counts", async ({ page, request }) => {
  await signedOut(page);
  await page.goto("/");
  const list = (await (await request.get("http://127.0.0.1:5112/v1/articles")).json()).articles as { section: string; group: string }[];
  const n = (f: (a: { section: string; group: string }) => boolean) => String(list.filter(f).length);
  await expect(page.locator('[data-n="concepts"]')).toHaveText(n((a) => a.section === "concepts"));
  await expect(page.locator('[data-n="components"]')).toHaveText(n((a) => a.section === "components"));
  await expect(page.locator('[data-n="questions"]')).toHaveText(n((a) => a.section === "interview-questions" && a.group !== "start"));
  await expect(page.locator('[data-n="systems"]')).toHaveText(n((a) => a.section === "real-systems"));
  // the counts row and "Look inside" were removed (2026-12-05): the headings above say it once
  await expect(page.locator(".lab-counts, .lab-inside")).toHaveCount(0);
  // the closing section asks for the sign-in (owner, 2026-12-05: "we need people to sign in"), and the button opens it
  const sign = page.locator("[data-landing-signin]");
  await sign.scrollIntoViewIfNeeded();
  await expect(sign).toBeVisible();
  await sign.click();
  await expect(page.locator('.signin[role="dialog"]')).toBeVisible();
});

test("/free lists what opens in full signed out", async ({ page, request }) => {
  await signedOut(page);
  await page.goto("/free");
  await expect(page).toHaveTitle(/Free while in beta/);
  const list = (await (await request.get("http://127.0.0.1:5112/v1/articles")).json()).articles as { access: string }[];
  await expect(page.locator(".shelf li")).toHaveCount(list.filter((a) => a.access === "free").length);
  await expect(page.locator(".shelf a[href='/problems/url-shortener']")).toBeVisible();
  await expect(page.locator(".headline")).toContainText("Free while");
});

test("a problem says what you get, and the first Submit shows a result card", async ({ page }) => {
  await signedIn(page);
  await page.goto("/problems/url-shortener");
  await expect(page.locator(".ws-host .solve")).toBeVisible({ timeout: 40_000 });
  await expect(page.locator(".sv-payoff").first()).toHaveText(/\d+ tests · Replay · Fixes explained/);
  await page.getByRole("button", { name: /Submit/ }).first().click();
  const card = page.locator(".sv-card");
  await expect(card).toBeVisible({ timeout: 30_000 });
  await expect(card).toContainText(/\d+ \/ \d+ tests passed/);
  await expect(card.locator(".sv-card-next")).toHaveAttribute("href", /^\/problems\/[a-z0-9-]+$/);
  // only the first Submit
  await page.getByRole("button", { name: /Submit/ }).first().click();
  await expect(page.locator(".sv-console")).toContainText(/tests passed|Wrong design|Accepted/);
  await expect(page.locator(".sv-card")).toHaveCount(0);
});
