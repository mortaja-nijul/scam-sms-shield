import path from "node:path";

import { expect, test, type Page } from "@playwright/test";

// Takes the pictures used in the README from the real app. It runs only when
// SCREENSHOTS=1, so normal test runs stay fast:
//   SCREENSHOTS=1 npm run e2e -- screenshots.spec.ts
const OUT = path.resolve(__dirname, "..", "..", "docs", "screenshots");

test.skip(!process.env.SCREENSHOTS, "Set SCREENSHOTS=1 to take the README pictures.");

async function theme(page: Page, value: "light" | "dark") {
  await page.addInitScript((t) => localStorage.setItem("sss-theme", t), value);
}

async function scanSample(page: Page, label: string, heading: RegExp) {
  await page.getByRole("button", { name: label }).click();
  await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  await page.waitForTimeout(700); // let the risk meter finish moving
}

// The scanner scrolls to its result; go back up so a full-page picture
// does not catch the sticky header half way.
async function toTop(page: Page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForTimeout(300);
}

async function saveSamples(page: Page) {
  await page.goto("/scan");
  await page.getByRole("switch", { name: "Save to my history" }).click();
  const samples: [string, RegExp][] = [
    ["Prize with a link (Banglish)", /Likely a scam/],
    ["Lottery fee (Bangla)", /Likely a scam/],
    ["OTP request (English)", /Likely a scam|Suspicious/],
    ["Wrong transfer (Banglish)", /Likely a scam|Suspicious/],
    ["Instant loan offer (English)", /Likely a scam|Suspicious/],
    ["Real bKash OTP", /Looks safe/],
    ["Real Nagad money received", /Looks safe/],
  ];
  for (const [label, heading] of samples) await scanSample(page, label, heading);
}

test.describe("desktop pictures", () => {
  test.skip(({ isMobile }) => isMobile, "desktop only");
  test.use({ viewport: { width: 1360, height: 900 } });

  test("landing, scanner, dashboard, history and learn", async ({ page }) => {
    await theme(page, "dark");
    await page.goto("/");
    await page.screenshot({ path: `${OUT}/desktop-landing-dark.png` });

    await page.goto("/scan");
    await scanSample(page, "Account block link (English)", /Likely a scam/);
    await toTop(page);
    await page.screenshot({ path: `${OUT}/desktop-scan-scam-dark.png`, fullPage: true });

    await saveSamples(page);
    await page.goto("/dashboard");
    await expect(page.getByText("Messages analyzed")).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${OUT}/desktop-dashboard-dark.png`, fullPage: true });

    await page.goto("/history");
    await expect(page.getByText("[phone]").or(page.getByText("[code]")).first()).toBeVisible();
    await page.screenshot({ path: `${OUT}/desktop-history-dark.png` });

    await page.goto("/learn");
    await page.screenshot({ path: `${OUT}/desktop-learn-dark.png` });
  });

  test("a safe result in light mode", async ({ page }) => {
    await theme(page, "light");
    await page.goto("/scan");
    await scanSample(page, "Real Nagad money received", /Looks safe/);
    await toTop(page);
    await page.screenshot({ path: `${OUT}/desktop-scan-safe-light.png`, fullPage: true });
  });

  test("the Bangla interface and the report picture", async ({ page }) => {
    await theme(page, "dark");
    await page.addInitScript(() => localStorage.setItem("sss-lang", "bn"));
    await page.goto("/scan");
    await scanSample(page, "লিংকসহ পুরস্কার (বাংলিশ)", /সম্ভবত প্রতারণা/);
    await toTop(page);
    await page.screenshot({ path: `${OUT}/desktop-scan-scam-bn.png` });

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "ছবি হিসেবে রাখুন" }).click();
    await (await download).saveAs(`${OUT}/report-card-bn.png`);
  });

  test("demo recording", async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 760 },
      recordVideo: { dir: `${OUT}/video`, size: { width: 1200, height: 760 } },
    });
    await context.addInitScript(() => localStorage.setItem("sss-theme", "dark"));
    const page = await context.newPage();
    await page.goto("/scan");
    await page.waitForTimeout(800);
    await page
      .getByPlaceholder(/Paste a bKash/)
      .pressSequentially(
        "Congratulations! Apni 50,000 taka bKash prize jitsechen. Claim korte ei link e jan: bkash-prize.example.com",
        {
          delay: 25,
        },
      );
    await page.getByRole("button", { name: "Scan message", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Likely a scam" })).toBeVisible();
    await page.waitForTimeout(2500);
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(2000);
    await page.mouse.wheel(0, -500);
    await scanSample(page, "Real bKash OTP", /Looks safe/);
    await page.waitForTimeout(2000);
    await context.close();
  });
});

test.describe("phone pictures", () => {
  test.skip(({ isMobile }) => !isMobile, "phone only");

  test("scanner, result and dashboard on a phone", async ({ page }) => {
    await theme(page, "dark");
    await page.goto("/");
    await page.screenshot({ path: `${OUT}/phone-landing-dark.png` });
    await page.goto("/scan");
    await scanSample(page, "Lottery fee (Bangla)", /Likely a scam/);
    await page.getByRole("heading", { name: "Likely a scam" }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${OUT}/phone-scan-scam-dark.png` });
    await saveSamples(page);
    await page.goto("/dashboard");
    await expect(page.getByText("Messages analyzed")).toBeVisible();
    await page.screenshot({ path: `${OUT}/phone-dashboard-dark.png` });
  });
});
