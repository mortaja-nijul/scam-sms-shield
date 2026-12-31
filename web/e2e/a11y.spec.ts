import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = ["/", "/scan", "/dashboard", "/history", "/learn", "/about"];

for (const path of PAGES) {
  test(`${path} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}

for (const scheme of ["light", "dark"] as const) {
  test(`a scam result has readable colours in ${scheme} mode`, async ({ page }) => {
    // The site starts dark; the theme toggle stores "light" to switch.
    await page.addInitScript((theme) => localStorage.setItem("sss-theme", theme), scheme);
    await page.goto("/scan");
    // The stored theme must be applied before the page paints.
    if (scheme === "light") await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
    else await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await page.getByRole("button", { name: "Account block link (English)" }).click();
    await expect(page.getByRole("heading", { name: "Likely a scam" })).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
    const contrast = results.violations.filter((v) => v.id === "color-contrast");
    expect(contrast.flatMap((v) => v.nodes.map((n) => n.failureSummary))).toEqual([]);
  });
}

test("the page fits a phone screen without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of PAGES) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("security headers are sent", async ({ request }) => {
  const response = await request.get("/");
  expect(response.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
});
