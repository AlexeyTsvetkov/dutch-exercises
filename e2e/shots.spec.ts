import { test, type Page } from "@playwright/test";
import { sampleAttempts, seedAttempts } from "./fixtures";

// Screenshots for PR descriptions: `pnpm shots` writes them to shots/.
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `shots/${name}.png`, fullPage: true });
}

test.use({ viewport: { width: 900, height: 640 } });

test("home", async ({ page }) => {
  await page.goto("/#/sets");
  await shot(page, "home");
});

test("choice and typed exercises", async ({ page }) => {
  await page.goto("/#/set/articles-01");
  await shot(page, "choice");
  await page.getByRole("button", { name: "het" }).click();
  await shot(page, "choice-correct");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "het" }).click();
  await shot(page, "choice-wrong");
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Enter");
    await page.keyboard.press("1");
  }
  await page.keyboard.press("Enter");
  await page.getByRole("textbox").fill("het vergadering");
  await shot(page, "typed");
  await page.keyboard.press("Enter");
  await shot(page, "typed-wrong");
  await page.keyboard.press("Enter");
  await page.getByRole("textbox").fill("het gebouw");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await shot(page, "summary");
});

test.describe("phone, dark", () => {
  test.use({ viewport: { width: 390, height: 760 }, colorScheme: "dark" });

  test("choice on a phone", async ({ page }) => {
    await page.goto("/#/set/articles-01");
    await page.keyboard.press("2");
    await shot(page, "phone-dark");
    await page.getByRole("button", { name: "Turn sounds off" }).click();
    await page.locator(".topbar").screenshot({ path: "shots/topbar-muted.png" });
  });
});

test("reading", async ({ page }) => {
  await page.goto("/#/set/reading-01");
  await page.getByRole("button", { name: "De bibliotheek krijgt een nieuwe vloer." }).click();
  await page.getByRole("button", { name: "U brengt het naar de balie." }).click();
  await shot(page, "reading");
});

test("word order", async ({ page }) => {
  await page.goto("/#/set/word-order-01");
  for (const word of ["morgen", "ga"]) await page.locator(".tile-bank .tile", { hasText: new RegExp(`^${word}$`) }).click();
  await shot(page, "order");
  for (const word of ["ik", "naar", "de", "markt"]) await page.locator(".tile-bank .tile", { hasText: new RegExp(`^${word}$`) }).click();
  await page.getByRole("button", { name: "Check" }).click();
  await shot(page, "order-correct");
});

test.describe("results", () => {
  test.beforeEach(async ({ page }) => seedAttempts(page, sampleAttempts()));

  test("results page", async ({ page }) => {
    await page.goto("/#/results");
    await page.locator(".heat").nth(170).hover();
    await shot(page, "results");
    const line = page.locator(".chart svg").nth(1);
    const box = (await line.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2);
    await line.screenshot({ path: "shots/word-growth.png" });
    await page.locator(".skills").screenshot({ path: "shots/skills.png" });
  });

  test.describe("one good reading exercise", () => {
    test.beforeEach(async ({ page }) => {
      // The sample without reading, plus one recent reading exercise with every answer right.
      const attempts = sampleAttempts().map((a) => ({ ...a, exercises: a.exercises.filter((e) => e.type !== "reading") }));
      const now = new Date().toISOString();
      const item = (prompt: string) => ({ prompt, correct: true, given: "x", expected: "x", mode: "recognize" as const });
      attempts.push({
        id: "one-reading",
        setId: "reading-01",
        setTitle: "reading-01",
        startedAt: now,
        finishedAt: now,
        exercises: [{ exerciseId: "0", type: "reading", ms: 300_000, items: [item("a"), item("b"), item("c")] }],
      });
      await seedAttempts(page, attempts);
    });

    test("skills with few answers", async ({ page }) => {
      await page.goto("/#/results");
      await page.locator(".skills").screenshot({ path: "shots/skills-few.png" });
    });
  });

  test("today", async ({ page }) => {
    await page.goto("/");
    await shot(page, "today");
    await page.getByText("What is in it?").click();
    await shot(page, "today-details");
  });

  test("home with scores", async ({ page }) => {
    await page.goto("/#/sets");
    await shot(page, "home-scores");
    await page.goto("/#/sets?skill=listening");
    await shot(page, "library-listening");
  });
});

test.describe("results on a phone, dark", () => {
  test.use({ viewport: { width: 390, height: 760 }, colorScheme: "dark" });
  test.beforeEach(async ({ page }) => seedAttempts(page, sampleAttempts()));

  test("today on a phone", async ({ page }) => {
    await page.goto("/");
    await shot(page, "today-phone-dark");
  });

  test("results page on a phone", async ({ page }) => {
    await page.goto("/#/results");
    await shot(page, "results-phone-dark");
  });
});

test("reading with a glossary", async ({ page }) => {
  await page.goto("/#/set/reading-02");
  await page.getByRole("button", { name: "Volgende week dinsdag." }).click();
  await shot(page, "reading-glossary");
});

test("sentence translation", async ({ page }) => {
  await page.goto("/#/set/translate-01");
  await page.getByRole("textbox").fill("Ik heb morgen een afspraak bij de tandarts");
  await page.keyboard.press("Enter");
  await shot(page, "translate");
});

test("cloze with a word bank, then typed", async ({ page }) => {
  await page.goto("/#/set/cloze-01");
  for (const word of ["buurthuis", "gebouw", "centrum"]) await page.locator(".tile-bank .tile", { hasText: new RegExp(`^${word}$`) }).click();
  await shot(page, "cloze-bank");
  for (const word of ["vergadering", "verdieping", "informatie"]) await page.locator(".tile-bank .tile", { hasText: new RegExp(`^${word}$`) }).click();
  await page.getByRole("button", { name: "Check" }).click();
  await shot(page, "cloze-bank-checked");
  await page.keyboard.press("Enter");
  await shot(page, "cloze-typed");
  const answers = ["trein", "abonement", "kaartje", "vertrek", "huis"];
  for (const [i, answer] of answers.entries()) await page.getByRole("textbox", { name: `Gap ${i + 1}` }).fill(answer);
  await page.keyboard.press("Enter");
  await shot(page, "cloze-typed-checked");
});

test("match pairs and groups", async ({ page }) => {
  await page.goto("/#/set/match-01");
  for (const word of ["dicht", "goedkoop", "leeg"]) await page.locator(".tile-bank .tile", { hasText: new RegExp(`^${word}$`) }).click();
  await shot(page, "match-pairs");
  for (const word of ["moeilijk", "vies", "laat"]) await page.locator(".tile-bank .tile", { hasText: new RegExp(`^${word}$`) }).click();
  await page.getByRole("button", { name: "Check" }).click();
  await shot(page, "match-pairs-checked");
  await page.keyboard.press("Enter");
  for (let i = 0; i < 5; i++) await page.locator(".tile-bank .tile").first().click();
  await page.getByRole("button", { name: "Check" }).click();
  await page.keyboard.press("Enter");
  for (const group of ["de", "de", "het"]) await page.locator(".tile-bank .tile", { hasText: new RegExp(`^${group}$`) }).click();
  await shot(page, "match-groups");
});

test("dialogue", async ({ page }) => {
  await page.goto("/#/set/dialogue-01");
  await page.getByRole("button", { name: "Ik wil graag een afspraak maken." }).click();
  await page.getByRole("button", { name: "Ik ben morgen ziek." }).click();
  await shot(page, "dialogue-choice");
  await page.getByRole("button", { name: "Ja, graag." }).click();
  await page.keyboard.press("Enter");
  await page.getByRole("textbox").fill("Ik wil mijn pas verlengen");
  await page.keyboard.press("Enter");
  await shot(page, "dialogue-typed");
});

test("listening", async ({ page }) => {
  await page.goto("/#/set/listening-01");
  await page.getByRole("button", { name: "Listen" }).click();
  await shot(page, "listening-dictation");
  await page.getByRole("textbox").fill("Ik heb morgen een afspraak bij de huisarts");
  await page.keyboard.press("Enter");
  await shot(page, "listening-dictation-checked");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.getByRole("textbox").fill("x");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Om acht uur." }).click();
  await page.getByRole("button", { name: "In Utrecht overstappen." }).click();
  await shot(page, "listening-questions");
});

test("free writing", async ({ page }) => {
  await page.goto("/#/set/writing-01");
  await page.locator(".writing").fill("Beste Linda,\nIk ben ziek. Ik kan morgen niet naar de vergadering komen.");
  await shot(page, "writing");
  await page.getByRole("button", { name: "Submit" }).click();
  await shot(page, "writing-done");
});

test("story", async ({ page }) => {
  await page.goto("/#/set/story-01");
  await page.getByRole("button", { name: "Sinds vorige week." }).click();
  await shot(page, "story");
});
