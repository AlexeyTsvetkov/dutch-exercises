import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("a finished set shows up in the results, and survives export and import", async ({ page, browser }) => {
  await page.goto("/#/set/articles-01");
  await expect(page.getByText("Nieuw").first()).toBeHidden();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("1");
    await page.keyboard.press("Enter");
  }
  for (const answer of ["de vergadering", "het huis"]) {
    await page.getByRole("textbox").fill(answer);
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
  }
  await expect(page.locator(".score")).toBeVisible();

  await page.getByRole("link", { name: "Resultaten" }).click();
  await expect(page.locator(".recent li")).toHaveCount(1);
  await expect(page.getByRole("cell", { name: "het gebouw" })).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export" }).click();
  const file = await (await download).path();
  const exported = JSON.parse(await readFile(file, "utf8"));
  expect(exported.attempts).toHaveLength(1);

  // A new browser, like another device: import the file there.
  const other = await (await browser.newContext()).newPage();
  await other.goto("/#/results");
  await expect(other.getByText("Nog geen resultaten")).toBeVisible();
  await other.locator("input[type=file]").setInputFiles(file);
  await expect(other.getByText("Imported 1 new attempt.")).toBeVisible();
  await expect(other.locator(".recent li")).toHaveCount(1);
});
