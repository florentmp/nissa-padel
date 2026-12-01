import { test, expect } from "@playwright/test";

const publicPages = ["/", "/le-club", "/reservation", "/evenements", "/abonnements", "/coaching", "/actualites", "/contact", "/connexion", "/inscription"];

for (const path of publicPages) {
  test(`page publique ${path} répond`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
  });
}

for (const path of ["/compte", "/admin"]) {
  test(`${path} redirige les visiteurs non connectés`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/connexion/);
  });
}
