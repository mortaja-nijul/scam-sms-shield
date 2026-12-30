import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

// Records a short demo video for the README (converted to a GIF in CI).
// Runs only when SCREENSHOTS=1.
const OUT = path.resolve(import.meta.dirname, '../../docs/screenshots')
const SCAM = 'Dear bKash customer, your account will be blocked in 30 minutes. Share the OTP sent to your phone with our agent at 01700000000 now.'

test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to record the demo')
test.use({ video: { mode: 'on', size: { width: 1280, height: 760 } }, viewport: { width: 1280, height: 760 } })
test.beforeAll(() => fs.mkdirSync(OUT, { recursive: true }))

async function setTheme(page, theme) {
  await page.goto('/')
  await page.evaluate((t) => {
    localStorage.clear()
    localStorage.setItem('sss-theme', t)
  }, theme)
  await page.reload()
}

test('demo', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'The demo is recorded on desktop only')
  await setTheme(page, 'dark')
  await page.waitForTimeout(800)
  await page.getByLabel('Message to check').pressSequentially(SCAM.slice(0, 60), { delay: 25 })
  await page.getByLabel('Message to check').fill(SCAM)
  await page.getByRole('button', { name: /check message/i }).click()
  await expect(page.getByText('High Risk Scam').first()).toBeVisible()
  await page.waitForTimeout(2500)
  await page.mouse.wheel(0, 500)
  await page.waitForTimeout(1500)
  await page.mouse.wheel(0, -500)
  await page.getByRole('button', { name: 'Real bKash OTP' }).click()
  await expect(page.getByText('Safe', { exact: true }).first()).toBeVisible()
  await page.waitForTimeout(2200)
  await page.getByRole('button', { name: 'Switch the interface to Bangla' }).click()
  await page.waitForTimeout(1800)
  const video = page.video()
  await page.close()
  await video.saveAs(`${OUT}/demo.webm`)
})
