import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("the Bangla switch changes every page and is kept after a reload", async ({ page }) => {
  await page.goto("/scan");
  await page.getByRole("button", { name: "বাংলায় দেখুন" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "এসএমএস স্ক্যানার" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "bn");

  await page.reload();
  // The language is set before the first paint, so English never shows.
  await expect(page.getByRole("heading", { level: 1, name: "এসএমএস স্ক্যানার" })).toBeVisible();
  await expect(page.getByText("SMS scanner", { exact: true })).toBeHidden();

  await page.getByRole("button", { name: "ভুল ট্রান্সফার (বাংলিশ)" }).click();
  await expect(page.getByRole("heading", { name: "সম্ভবত প্রতারণা" })).toBeVisible();

  await page.goto("/learn");
  await expect(page.getByRole("heading", { level: 1, name: "নিরাপত্তা শিক্ষা কেন্দ্র" })).toBeVisible();

  await page.getByRole("button", { name: "Switch to English" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Security education center" })).toBeVisible();
});

for (const path of ["/", "/scan", "/learn", "/about"]) {
  test(`${path} in Bangla has no serious accessibility problems`, async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("sss-lang", "bn"));
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });
}
