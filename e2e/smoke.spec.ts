import { expect, test, type Page } from "@playwright/test";

/** Answers the current exercise with whatever is on the screen. */
async function answerAnything(page: Page) {
  const input = page.getByRole("textbox", { name: "Answer" });
  if (await input.isVisible()) {
    await input.fill("iets");
    await input.press("Enter");
  } else {
    await page.locator(".choice").first().click();
  }
}

test("lists the sets", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Practice" })).toBeVisible();
  await expect(page.locator(".set-card").first()).toBeVisible();
});

test("plays a set to the summary", async ({ page }) => {
  await page.goto("/");
  await page.locator(".set-card").first().click();
  const total = Number((await page.locator(".player-progress .muted").textContent())!.split("/")[1]);

  for (let i = 0; i < total; i++) {
    await answerAnything(page);
    await expect(page.getByRole("status")).toBeVisible();
    await page.keyboard.press("Enter");
  }

  await expect(page.locator(".score")).toContainText(`/ ${total}`);
  await page.getByRole("button", { name: "Practice again" }).click();
  await expect(page.locator(".player-progress .muted")).toHaveText(`1 / ${total}`);
});
