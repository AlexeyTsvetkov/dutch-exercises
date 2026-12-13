import { expect, test } from "@playwright/test";

test("shows the practice page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Practice" })).toBeVisible();
});
