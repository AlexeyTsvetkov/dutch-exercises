import { test, type Page } from "@playwright/test";

// Screenshots for PR descriptions: `pnpm shots` writes them to shots/.
async function shot(page: Page, name: string) {
  await page.screenshot({ path: `shots/${name}.png`, fullPage: true });
}

test.use({ viewport: { width: 900, height: 640 } });

test("home", async ({ page }) => {
  await page.goto("/");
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
  });
});
