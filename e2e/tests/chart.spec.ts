import { expect, test } from "@playwright/test";
import { createIncident, login } from "../support/api";
import { logIn } from "../support/ui";
import { createAgent } from "../support/users";

test.describe("the activity chart", () => {
  test("can be read with the keyboard", async ({ page }) => {
    const agent = await createAgent("chart");
    await createIncident(
      await login(agent.email, agent.password),
      "Something to count",
    );
    await logIn(page, agent);
    await page.getByRole("link", { name: "Statistics" }).click();
    await expect(page.getByText("Created and resolved per day")).toBeVisible();

    const chart = page.getByRole("group", { name: /Daily activity chart/ });
    await chart.focus();

    // The last point is today, where the incident was created
    await expect(page.getByText(/Created: \d+/)).toBeVisible();
    await expect(
      page.locator('[aria-live="polite"]').filter({ hasText: /created/ }),
    ).toBeAttached();

    await page.keyboard.press("Home");
    await expect(page.getByText(/Created: 0/)).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(page.getByText(/Created: \d+/)).toHaveCount(0);
  });

  test("shows the values when the pointer moves over it", async ({ page }) => {
    const agent = await createAgent("chartmouse");
    await createIncident(
      await login(agent.email, agent.password),
      "Something to count",
    );
    await logIn(page, agent);
    await page.getByRole("link", { name: "Statistics" }).click();

    // Wait until the page stops growing: the overview above the chart loads on its own
    // and pushes the chart down when it arrives
    await expect(page.getByText("Total incidents")).toBeVisible();
    await expect(page.getByText("Created and resolved per day")).toBeVisible();

    const chart = page.getByRole("group", { name: /Daily activity chart/ });
    const box = await chart.boundingBox();
    if (!box) throw new Error("The chart is not visible");

    // hover() scrolls the chart into view first. Near the right edge is today, where
    // the incident was just created
    await chart.hover({ position: { x: box.width - 30, y: box.height / 2 } });
    await expect(page.getByText(/Created: [1-9]/)).toBeVisible();

    // The corner of the window is not over the chart
    await page.mouse.move(0, 0);
    await expect(page.getByText(/Created: \d+/)).toHaveCount(0);
  });
});
