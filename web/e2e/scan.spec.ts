import { expect, test } from "@playwright/test";

test("a sample scam is flagged with reasons and advice", async ({ page }) => {
  await page.goto("/scan");
  await page.getByRole("button", { name: "Prize with a link (Banglish)" }).click();

  await expect(page.getByRole("heading", { name: "Likely a scam" })).toBeVisible();
  await expect(page.getByRole("link", { name: /bKash\s*16247/ }).first()).toBeVisible();
  // Links in a message are listed as text and never made clickable.
  const resultLinks = page.locator("[aria-live=polite] a[href^='http']");
  await expect(resultLinks).toHaveCount(0);
});

test("a real bKash OTP is not called a scam", async ({ page }) => {
  await page.goto("/scan");
  await page.getByRole("button", { name: "Real bKash OTP" }).click();
  await expect(page.getByRole("heading", { name: "Looks safe" })).toBeVisible();
});

test("a pasted message is checked and the box can be cleared", async ({ page }) => {
  await page.goto("/scan");
  const box = page.getByPlaceholder(/Paste a bKash/);
  await box.fill("Your account will be blocked in 30 minutes. Share your PIN now to keep it open.");
  await expect(page.getByText(/\d+ \/ 2000/)).toBeVisible();
  await page.getByRole("button", { name: "Scan message", exact: true }).click();
  await expect(page.getByRole("heading", { name: /Likely a scam|Suspicious/ })).toBeVisible();

  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(box).toHaveValue("");
});

test("a busy API is explained, not shown as a crash", async ({ page }) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, X-Client-Id",
    "Access-Control-Expose-Headers": "Retry-After",
  };
  await page.route("**/api/v1/analyze", (route) =>
    route.request().method() === "OPTIONS"
      ? route.fulfill({ status: 204, headers: { ...cors, "Access-Control-Allow-Methods": "POST" } })
      : route.fulfill({
          status: 429,
          headers: { ...cors, "Retry-After": "30" },
          contentType: "application/json",
          body: JSON.stringify({ error: { code: "rate_limited", message: "Too many checks", details: [] } }),
        }),
  );
  await page.goto("/scan");
  await page.getByRole("button", { name: "OTP request (English)" }).click();
  // Next.js adds its own route announcer with role="alert", so look inside the page content.
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Too many checks in a short time");
});
