import { test, expect } from "@playwright/test";

test("agencies page renders", async ({ page }) => {
  await page.goto("/agencies");
  await expect(page.locator("h1")).toHaveText("Agencies");
  await page.waitForSelector("table, .text-red-600", { timeout: 15_000 });
});
