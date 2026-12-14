import { readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { expect, test, type Page } from "@playwright/test";

/** Answers the current exercise with whatever is on the screen. */
async function answerAnything(page: Page) {
  const input = page.getByRole("textbox", { name: "Answer" });
  if (await page.locator(".writing").isVisible()) {
    await page.locator(".writing").fill("Ik ben ziek. Ik kom morgen niet.");
    await page.getByRole("button", { name: "Submit" }).click();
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
    const check = page.getByRole("button", { name: "Check" });
    while (await check.isDisabled()) await page.locator(".tile-bank .tile").first().click();
    await check.click();
  } else if (await page.locator(".cloze").isVisible()) {
    const fields = page.locator(".cloze-input");
    for (let i = 0; i < (await fields.count()); i++) await fields.nth(i).fill("iets");
    // With a word bank, fill each empty slot with the first free tile.
    const check = page.getByRole("button", { name: "Check" });
    while ((await page.locator(".cloze-slot").count()) > 0 && (await check.isDisabled())) await page.locator(".tile-bank .tile").first().click();
    await check.click();
  } else if (await input.isVisible()) {
    await input.fill("iets");
    await input.press("Enter");
  } else if (await page.locator(".tile-bank").isVisible()) {
    const free = page.locator(".tile-bank .tile");
    while ((await free.count()) > 0) await free.first().click();
    await page.getByRole("button", { name: "Check" }).click();
  } else {
    // A reading text has several questions; answer each one.
    const open = page.locator(".choice:enabled");
    while ((await open.count()) > 0) await open.first().click();
  }
}

test("lists the sets", async ({ page }) => {
  await page.goto("/#/sets");
  await expect(page.getByRole("heading", { name: "Exercises" })).toBeVisible();
  await expect(page.locator(".set-row").first()).toBeVisible();
});

test("a skill on the start page opens its exercises", async ({ page }) => {
  await page.goto("/");
  await page.locator(".skill-row", { hasText: "Listening" }).click();
  await expect(page).toHaveURL(/#\/sets\?skill=listening$/);
  await expect(page.getByRole("link", { name: "Listening", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Listening" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Reading" })).toHaveCount(0);
});

test("plays today's mix, and the next mix is new", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Today", exact: true })).toBeVisible();
  await page.getByText("What is in it?").click();
  const first = await page.locator(".mix-row").allTextContents();
  await page.getByRole("link", { name: "Start" }).click();
  const total = Number((await page.locator(".player-progress .muted").textContent())!.split("/")[1]);
  expect(total).toBe(first.length);
  for (let i = 0; i < total; i++) {
    await answerAnything(page);
    await page.getByRole("button", { name: /Next|See the score/ }).click();
  }
  await page.getByRole("link", { name: "Today" }).last().click();
  await page.getByText("What is in it?").click();
  await expect(page.locator(".mix-row").first()).toBeVisible();
  expect(await page.locator(".mix-row").allTextContents()).not.toEqual(first);
});

const setIds = readdirSync(join(import.meta.dirname, "../sets"))
  .filter((file) => file.endsWith(".json"))
  .map((file) => basename(file, ".json"))
  .sort();

for (const setId of setIds) test(`plays ${setId} to the summary`, async ({ page }) => {
  await page.goto(`/#/set/${setId}`);
  const total = Number((await page.locator(".player-progress .muted").textContent())!.split("/")[1]);

  for (let i = 0; i < total; i++) {
    await answerAnything(page);
    await expect(page.getByRole("button", { name: /Next|See the score/ })).toBeFocused();
    await page.keyboard.press("Enter");
  }

  // The score counts questions, and a reading text has several.
  if (setId.startsWith("writing")) await expect(page.getByText(/Your (\d+ texts are|text is) saved\./)).toBeVisible();
  else await expect(page.locator(".score")).toHaveText(/^\d+ \/ \d+$/);
  await page.getByRole("button", { name: "Again" }).click();
  await expect(page.locator(".player-progress .muted")).toHaveText(`1 / ${total}`);
});

test("plays a sound for an answer, and mute stops it", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { notes: number };
    w.notes = 0;
    const create = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      w.notes++;
      return create.call(this);
    };
  });
  const notes = () => page.evaluate(() => (window as unknown as { notes: number }).notes);
  await page.goto("/#/set/articles-01");
  await page.getByRole("button", { name: "de", exact: true }).click();
  await expect.poll(notes).toBeGreaterThan(0);
  const before = await notes();

  await page.getByRole("button", { name: "Turn sounds off" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "de", exact: true }).click();
  await expect(page.locator(".feedback")).toBeVisible();
  expect(await notes()).toBe(before);

  await page.reload();
  await expect(page.getByRole("button", { name: "Turn sounds on" })).toHaveAttribute("aria-pressed", "true");
});
