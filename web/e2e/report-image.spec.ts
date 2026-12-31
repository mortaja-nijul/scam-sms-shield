import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

function pngSize(buffer: Buffer) {
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

for (const lang of ["en", "bn"] as const) {
  test(`a result can be saved as a 1080 x 1350 picture (${lang})`, async ({ page }, testInfo) => {
    await page.addInitScript((value) => localStorage.setItem("sss-lang", value), lang);
    await page.goto("/scan");
    await page
      .getByRole("button", { name: lang === "bn" ? "লটারির ফি (বাংলা)" : "Lottery fee (Bangla)" })
      .click();
    await expect(
      page.getByRole("heading", { name: lang === "bn" ? "সম্ভবত প্রতারণা" : "Likely a scam" }),
    ).toBeVisible();

    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: lang === "bn" ? "ছবি হিসেবে রাখুন" : "Save as image" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^scam-sms-shield-scam-\d+\.png$/);
    const path = testInfo.outputPath(file.suggestedFilename());
    await file.saveAs(path);
    expect(pngSize(await readFile(path))).toEqual({ width: 1080, height: 1350 });

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("img")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });
}
