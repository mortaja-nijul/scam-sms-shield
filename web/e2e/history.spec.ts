import { expect, test } from "@playwright/test";

test("a saved scan shows up masked in history and on the dashboard, then can be deleted", async ({
  page,
}) => {
  await page.goto("/scan");
  const saveSwitch = page.getByRole("switch", { name: "Save to my history" });
  await expect(saveSwitch).not.toBeChecked(); // saving is opt-in
  await saveSwitch.click();
  await expect(saveSwitch).toBeChecked();
  await page
    .getByPlaceholder(/Paste a bKash/)
    .fill("Apnar bKash account block hobe. Ekhoni 01712345678 number e call kore OTP 482910 bolun.");
  await page.getByRole("button", { name: "Scan message", exact: true }).click();
  await page.getByRole("link", { name: "View history" }).click();
  await expect(page).toHaveURL(/\/history$/);
  // Next.js keeps the scan page in the DOM, hidden, after a client-side
  // navigation, so only visible text counts here.
  const shown = (text: string) => page.getByText(text).filter({ visible: true });
  await expect(shown("[phone]").first()).toBeVisible();
  await expect(shown("01712345678")).toHaveCount(0);
  await expect(shown("482910")).toHaveCount(0);

  await page.goto("/dashboard");
  await expect(page.getByText("Messages analyzed")).toBeVisible();
  const totals = page.getByRole("region", { name: "Totals" });
  await expect(
    totals.getByText("Messages analyzed").locator("xpath=ancestor::p[1]/following-sibling::p[1]"),
  ).toHaveText("1");

  await page.goto("/history");
  await page
    .getByRole("button", { name: /^Delete the scan from/ })
    .first()
    .click();
  await expect(page.getByText("No saved scans yet.")).toBeVisible();
});

test("nothing is saved while the switch is off", async ({ page }) => {
  await page.goto("/scan");
  await page.getByRole("button", { name: "Lottery fee (Bangla)" }).click();
  await expect(page.getByRole("heading", { name: "Likely a scam" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View history" })).toHaveCount(0);

  await page.goto("/history");
  await expect(page.getByText("No saved scans yet.")).toBeVisible();
});
