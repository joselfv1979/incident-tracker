import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export async function expectAccessible(page: Page) {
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
