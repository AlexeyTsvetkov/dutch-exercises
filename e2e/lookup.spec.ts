import { expect, test } from "@playwright/test";

test("exam reading hides word hints behind a toggle, then shows hover tooltips and logs lookups", async ({ page }) => {
  await page.goto("/#/set/reading-04");
  // Exam-tagged text starts with inline word hints hidden.
  await expect(page.locator(".gloss-word")).toHaveCount(0);
  await page.getByRole("button", { name: "Show word hints" }).click();
  await expect(page.locator(".gloss-word").first()).toBeVisible();

  // Hovering a glossed word shows its inline tooltip.
  await page.locator(".gloss-word", { hasText: "praktijk" }).first().hover();
  await expect(page.getByRole("tooltip")).toContainText("the (doctor's) practice");

  // Finish the reading exercise and check that the lookup was recorded in localStorage.
  for (let i = 0; i < 3; i++) await page.locator(".choice:enabled").first().click();
  const attempts = await page.evaluate(() => JSON.parse(localStorage.getItem("oefenen.attempts.v1") ?? "[]"));
  expect(attempts).toHaveLength(1);
  expect(attempts[0].exercises[0].lookups).toContain("de praktijk");
});
