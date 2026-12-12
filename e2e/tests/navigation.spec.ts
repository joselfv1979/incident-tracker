import { expect, test } from "@playwright/test";
import { logIn } from "../support/ui";
import { createAgent } from "../support/users";

test.describe("navigation", () => {
  test("the page title follows the screen", async ({ page }) => {
    const agent = await createAgent("titles");
    await logIn(page, agent);
    await expect(page).toHaveTitle("Incidents · Incident Tracker");

    await page.getByRole("link", { name: "Statistics" }).click();
    await expect(page).toHaveTitle("Statistics · Incident Tracker");
  });

  test("the keyboard can skip the header", async ({ page }) => {
    const agent = await createAgent("skip");
    await logIn(page, agent);

    // A reload starts from the beginning of the document, like a keyboard user
    // who has just opened the page. The session survives it (sessionStorage).
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Incidents", exact: true }),
    ).toBeVisible();

    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: "Skip to content" });
    await expect(skipLink).toBeFocused();
    await expect(skipLink).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.locator("#main")).toBeFocused();
  });

  test("the focus moves to the heading of the new page", async ({ page }) => {
    const agent = await createAgent("focus");
    await logIn(page, agent);

    await page.getByRole("link", { name: "Statistics" }).click();

    await expect(
      page.getByRole("heading", { name: "Statistics", exact: true }),
    ).toBeFocused();
  });

  test("an unknown address shows a page that says so", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");

    await expect(
      page.getByRole("heading", { name: "Page not found" }).first(),
    ).toBeVisible();
    await expect(page).toHaveTitle("Page not found · Incident Tracker");
    await page.getByRole("link", { name: "Go back home" }).click();
    await expect(page).toHaveURL(/\/login/);
  });
});
