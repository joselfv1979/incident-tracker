import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { FEATURED_TITLE } from "../support/demo";

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../docs/screenshots",
);

test("take the screenshots", async ({ page }, testInfo) => {
  // The project name is the color scheme: "light" or "dark"
  const scheme = testInfo.project.name;
  mkdirSync(OUT, { recursive: true });

  const shot = (name: string, fullPage = false) =>
    page.screenshot({
      path: path.join(OUT, `${name}-${scheme}.png`),
      fullPage,
      animations: "disabled",
      caret: "hide",
    });

  await test.step("the demo access", async () => {
    await page.goto("/login");
    await expect(
      page.getByRole("heading", { name: "Try the demo" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /^Administrator/ }),
    ).toBeVisible();
    await shot("login");
  });

  await test.step("the incident list", async () => {
    await page.getByRole("button", { name: /^Administrator/ }).click();
    await expect(
      page.getByRole("link", { name: FEATURED_TITLE }),
    ).toBeVisible();
    await shot("incidents");
  });

  await test.step("an incident with its conversation", async () => {
    await page.getByRole("link", { name: FEATURED_TITLE }).click();
    await expect(
      page.getByRole("heading", { name: FEATURED_TITLE }),
    ).toBeVisible();
    await expect(page.getByText("(edited)")).toBeVisible();
    await expect(
      page.getByText("Internal note", { exact: true }),
    ).toBeVisible();
    await shot("incident-detail", true);
  });

  await test.step("the statistics, with the tooltip open", async () => {
    await page.getByRole("link", { name: "Statistics" }).click();
    await expect(page.getByText("Created and resolved per day")).toBeVisible();
    await expect(page.getByText("Total incidents")).toBeVisible();
    await shot("statistics", true);

    // The chart card alone, with the tooltip open. hover() scrolls the chart into
    // view first, so the position does not depend on where the page is scrolled
    const chart = page.getByRole("group", { name: /Daily activity chart/ });
    const box = await chart.boundingBox();
    if (!box) throw new Error("The chart is not visible");
    await chart.hover({
      position: { x: box.width * 0.785, y: box.height / 2 },
    });
    await expect(page.getByText(/Created: \d+/)).toBeVisible();
    await page.locator('section[aria-labelledby="trend-title"]').screenshot({
      path: path.join(OUT, `statistics-chart-${scheme}.png`),
      animations: "disabled",
      caret: "hide",
    });
  });

  await test.step("the user administration", async () => {
    await page.getByRole("link", { name: "Users" }).click();
    await expect(page.getByLabel("Role of Carlos Vega")).toBeVisible();
    await shot("users");
  });

  await test.step("the incident list on a phone", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/incidents");
    await expect(
      page.getByRole("link", { name: FEATURED_TITLE }),
    ).toBeVisible();
    await shot("incidents-mobile");
  });
});
