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
