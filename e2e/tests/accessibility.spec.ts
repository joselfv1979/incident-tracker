import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { createIncident, login } from "../support/api";
import { ADMIN_EMAIL, ADMIN_PASSWORD } from "../support/env";
import { logIn } from "../support/ui";
import { createAgent } from "../support/users";

async function expectAccessible(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();

  const report = results.violations.map((rule) => {
    const nodes = rule.nodes
      .map((node) => `    ${node.target.join(" ")}\n      ${node.html}`)
      .join("\n");
    return `${rule.id}: ${rule.help}\n  ${rule.helpUrl}\n${nodes}`;
  });

  expect(report, `Accessibility problems on ${page.url()}`).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`accessibility (${scheme} theme)`, () => {
    test.use({ colorScheme: scheme });

    test("the pages for visitors", async ({ page }) => {
      await page.goto("/login");
      await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
      await expectAccessible(page);

      await page.goto("/register");
      await expect(
        page.getByRole("heading", { name: "Create account" }),
      ).toBeVisible();
      await expectAccessible(page);

      await page.goto("/verify-email?token=not-a-real-token");
      await expect(
        page.getByText("The link is invalid or has expired"),
      ).toBeVisible();
      await expectAccessible(page);

      await page.goto("/this-page-does-not-exist");
      await expect(
        page.getByRole("heading", { name: "Page not found" }).first(),
      ).toBeVisible();
      await expectAccessible(page);
    });

    test("the incident pages", async ({ page }) => {
      const agent = await createAgent("a11y");
      const token = await login(agent.email, agent.password);
      const id = await createIncident(token, `Accessibility check ${scheme}`);

      await logIn(page, agent);
      await expectAccessible(page);

      await page.goto("/incidents/new");
      await expect(
        page.getByRole("heading", { name: "New incident" }),
      ).toBeVisible();
      await expectAccessible(page);

      await page.goto(`/incidents/${id}`);
      await expect(
        page.getByRole("heading", { name: `Accessibility check ${scheme}` }),
      ).toBeVisible();
      await expect(page.getByText("created the incident")).toBeVisible();
      await expectAccessible(page);

      await page.goto(`/incidents/${id}/edit`);
      await expect(
        page.getByRole("heading", { name: "Edit incident" }),
      ).toBeVisible();
      await expectAccessible(page);
    });

    test("the statistics and the user administration", async ({ page }) => {
      await logIn(page, {
        name: "Administrator",
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
      });

      await page.getByRole("link", { name: "Statistics" }).click();
      await expect(
        page.getByText("Created and resolved per day"),
      ).toBeVisible();
      await expectAccessible(page);

      await page.getByRole("link", { name: "Users" }).click();
      await expect(
        page.getByRole("heading", { name: "Users", exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("table")).toBeVisible();
      await expectAccessible(page);
    });
  });
}
