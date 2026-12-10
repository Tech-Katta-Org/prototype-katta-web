import { expect, test, type Page } from "@playwright/test";
import { CORS, LIVE, OPEN, localApi } from "./api";

// Every problem's Solution tab opens. That tab draws the whole problem article, and most of them show the example
// system it uses ("Examples follow …"). The API sends that example with each article (`a.example`), not with the site,
// so the tab must read it there: when it read the site's copy, the workspace broke on every problem with one.

type Summary = { slug: string; section: string; group: string };
type Full = { slug: string; body: { t: string }[]; example?: { name: string } };

async function signedIn(page: Page) {
  await localApi(page, true);
  await page.route(`${LIVE}/v1/auth/config`, (r) => r.fulfill({ json: { enabled: true, clientId: "test" }, headers: CORS }));
  await page.route(`${LIVE}/v1/me`, (r) => r.fulfill({ json: { user: { name: "Asha", email: "asha@example.com" } }, headers: CORS }));
  await page.route(`${LIVE}/v1/events`, (r) => r.fulfill({ status: 204, headers: CORS }));
  await page.route(`${LIVE}/v1/me/**`, (r) => r.fulfill({ status: 204, headers: CORS }));
}

test("every problem's Solution tab opens, with the article's own example system", async ({ page }) => {
  test.setTimeout(31 * 20_000); // one workspace per problem (~31), each allowed about 20 s on a slow runner
  const list = (await (await fetch(`${OPEN}/v1/articles`)).json()) as { articles: Summary[] };
  const problems = list.articles.filter((a) => a.section === "interview-questions" && a.group !== "start");
  expect(problems.length).toBeGreaterThan(0);
  await signedIn(page);
  const errs: string[] = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  let withExample = 0;
  for (const { slug } of problems) {
    const a = (await (await fetch(`${OPEN}/v1/articles/${slug}`)).json()) as Full;
    await page.goto(`/problems/${slug}#interview-questions/${slug}`);
    const article = page.locator(".ws-host .d-article");
    await expect(article, slug).toBeVisible({ timeout: 40_000 });
    await expect(page.getByText("The workspace couldn't open"), slug).toHaveCount(0);
    if (a.body.some((b) => b.t === "example") && a.example) {
      withExample++;
      await expect(article.locator(".a-ex-mini summary b"), slug).toHaveText(a.example.name);
      // styled: the article's own stylesheets reach the island (scripts/article-scope.mjs); unstyled, the summary is a plain list item
      await expect(article.locator(".a-ex-mini > summary"), slug).toHaveCSS("list-style-type", "none");
    }
    expect(errs, slug).toEqual([]);
  }
  expect(withExample, "no problem shows an example system: the test checks nothing").toBeGreaterThan(0);
});
