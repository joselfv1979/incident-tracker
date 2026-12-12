import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "../support/a11y";
import { API_URL } from "../support/env";
import { FEATURED_TITLE } from "../support/demo";

async function enterAs(page: Page, role: "Administrator" | "Agent" | "User") {
  await page.goto("/login");
  await page.getByRole("button", { name: new RegExp(`^${role}`) }).click();
  await expect(
    page.getByRole("heading", { name: "Incidents", exact: true }),
  ).toBeVisible();
}

test.describe("the demo", () => {
  test("offers the three roles instead of a form, and says when it resets", async ({
    page,
  }) => {
    await page.goto("/login");

    await expect(
      page.getByRole("heading", { name: "Try the demo" }),
    ).toBeVisible();
    await expect(page.getByText(/resets every day at 04:00/)).toBeVisible();
    for (const role of ["Administrator", "Agent", "User"]) {
      await expect(
        page.getByRole("button", { name: new RegExp(`^${role}`) }),
      ).toBeVisible();
    }
    await expect(page.getByLabel("Password")).toHaveCount(0);
    await expectAccessible(page);
  });

  test("the administrator sees everything with one click", async ({ page }) => {
    await enterAs(page, "Administrator");

    await expect(page.getByText("Showing 1–10 of 15")).toBeVisible();
    await expect(page.getByRole("link", { name: "Statistics" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Users" })).toBeVisible();
    await expectAccessible(page);

    await page.getByRole("link", { name: "Statistics" }).click();
    await expect(page.getByText("Created and resolved per day")).toBeVisible();
    await expect(page.getByText("Total incidents")).toBeVisible();
  });

  test("the agent works on every incident but does not administer users", async ({
    page,
  }) => {
    await enterAs(page, "Agent");

    await expect(page.getByText("Showing 1–10 of 15")).toBeVisible();
    await expect(page.getByRole("link", { name: "Statistics" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Users" })).toHaveCount(0);
  });

  test("the user only sees their own incidents", async ({ page }) => {
    await enterAs(page, "User");

    await expect(page.getByText("Showing 1–5 of 5")).toBeVisible();
    await expect(
      page.getByRole("link", { name: FEATURED_TITLE }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Request: dark mode in the intranet" }),
    ).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Statistics" })).toHaveCount(0);
  });

  test("staff see the internal note and the user does not", async ({
    browser,
  }) => {
    const staff = await browser.newPage();
    const reporter = await browser.newPage();
    try {
      await enterAs(staff, "Agent");
      await staff.getByRole("link", { name: FEATURED_TITLE }).click();
      await expect(
        staff.getByText("Tray 2 looks like the culprit"),
      ).toBeVisible();
      await expect(staff.getByText("(edited)")).toBeVisible();
      await expect(
        staff.getByText("Internal note", { exact: true }),
      ).toBeVisible();

      await enterAs(reporter, "User");
      await reporter.getByRole("link", { name: FEATURED_TITLE }).click();
      await expect(
        reporter.getByText("Tray 2 looks like the culprit"),
      ).toBeVisible();
      await expect(
        reporter.getByText("Internal note", { exact: true }),
      ).toHaveCount(0);
    } finally {
      await staff.close();
      await reporter.close();
    }
  });

  test("registration is disabled", async ({ page, request }) => {
    await page.goto("/register");
    await expect(
      page.getByText("Registration is disabled in the demo"),
    ).toBeVisible();
    await expect(page.getByLabel("Confirm password")).toHaveCount(0);

    const response = await request.post(`${API_URL}/auth/register`, {
      data: {
        name: "Someone",
        email: "someone@example.com",
        password: "secret-password",
      },
    });
    expect(response.status()).toBe(403);
  });

  test("logging out goes back to the demo access", async ({ page }) => {
    await enterAs(page, "Agent");

    await page.getByRole("button", { name: "Log out" }).click();

    await expect(
      page.getByRole("heading", { name: "Try the demo" }),
    ).toBeVisible();
  });
});
