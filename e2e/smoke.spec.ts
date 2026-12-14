import { expect, test, type Page } from "@playwright/test";

/** Answers the current exercise with whatever is on the screen. */
async function answerAnything(page: Page) {
  const input = page.getByRole("textbox", { name: "Answer" });
  if (await page.locator(".writing").isVisible()) {
    await page.locator(".writing").fill("Ik ben ziek. Ik kom morgen niet.");
    await page.getByRole("button", { name: "Inleveren" }).click();
  } else if (await page.locator(".dialogue").isVisible()) {
    const open = page.locator(".bubble-open");
    while ((await open.count()) > 0) {
      const field = open.getByRole("textbox");
      if (await field.isVisible()) {
        await field.fill("iets");
        await field.press("Enter");
      } else await open.locator(".choice").first().click();
    }
  } else if (await page.locator(".match").isVisible()) {
    const check = page.getByRole("button", { name: "Controleren" });
    while (await check.isDisabled()) await page.locator(".tile-bank .tile").first().click();
    await check.click();
  } else if (await page.locator(".cloze").isVisible()) {
    const fields = page.locator(".cloze-input");
    for (let i = 0; i < (await fields.count()); i++) await fields.nth(i).fill("iets");
    // With a word bank, fill each empty slot with the first free tile.
    while ((await page.locator(".cloze-slot:disabled").count()) > 0) await page.locator(".tile-bank .tile").first().click();
    await page.getByRole("button", { name: "Controleren" }).click();
  } else if (await input.isVisible()) {
    await input.fill("iets");
    await input.press("Enter");
  } else if (await page.locator(".tile-bank").isVisible()) {
    const free = page.locator(".tile-bank .tile");
    while ((await free.count()) > 0) await free.first().click();
    await page.getByRole("button", { name: "Controleren" }).click();
  } else {
    // A reading text has several questions; answer each one.
    const open = page.locator(".choice:enabled");
    while ((await open.count()) > 0) await open.first().click();
  }
}

test("lists the sets", async ({ page }) => {
  await page.goto("/#/sets");
  await expect(page.getByRole("heading", { name: "Oefeningen" })).toBeVisible();
  await expect(page.locator(".set-row").first()).toBeVisible();
});

test("a skill on the start page opens its exercises", async ({ page }) => {
  await page.goto("/");
  await page.locator(".skill-row", { hasText: "Luisteren" }).click();
  await expect(page).toHaveURL(/#\/sets\?skill=listening$/);
  await expect(page.getByRole("link", { name: "Luisteren", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Luisteren" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lezen" })).toHaveCount(0);
});

test("plays today's mix, and the next mix is new", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Vandaag", exact: true })).toBeVisible();
  await page.getByText("Wat zit erin?").click();
  const first = await page.locator(".mix-row").allTextContents();
  await page.getByRole("link", { name: "Beginnen" }).click();
  const total = Number((await page.locator(".player-progress .muted").textContent())!.split("/")[1]);
  expect(total).toBe(first.length);
  for (let i = 0; i < total; i++) {
    await answerAnything(page);
    await page.getByRole("button", { name: /Verder|Naar de score/ }).click();
  }
  await page.getByRole("link", { name: "Vandaag" }).last().click();
  await page.getByText("Wat zit erin?").click();
  await expect(page.locator(".mix-row").first()).toBeVisible();
  expect(await page.locator(".mix-row").allTextContents()).not.toEqual(first);
});

for (const setId of ["articles-01", "reading-01", "word-order-01", "cloze-01", "match-01", "dialogue-01", "listening-01", "writing-01", "story-02", "reading-04"]) test(`plays ${setId} to the summary`, async ({ page }) => {
  await page.goto(`/#/set/${setId}`);
  const total = Number((await page.locator(".player-progress .muted").textContent())!.split("/")[1]);

  for (let i = 0; i < total; i++) {
    await answerAnything(page);
    await expect(page.getByRole("button", { name: /Verder|Naar de score/ })).toBeFocused();
    await page.keyboard.press("Enter");
  }

  // The score counts questions, and a reading text has several.
  if (setId.startsWith("writing")) await expect(page.getByText("Your 2 texts are saved.")).toBeVisible();
  else await expect(page.locator(".score")).toHaveText(/^\d+ \/ \d+$/);
  await page.getByRole("button", { name: "Opnieuw" }).click();
  await expect(page.locator(".player-progress .muted")).toHaveText(`1 / ${total}`);
});
