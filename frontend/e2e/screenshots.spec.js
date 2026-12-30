import { test, expect } from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'

// Captures the README pictures from the real app. Runs only when
// SCREENSHOTS=1, so normal test runs stay fast:
//   SCREENSHOTS=1 npx playwright test screenshots --project=desktop --project=phone
const OUT = path.resolve(import.meta.dirname, '../../docs/screenshots')
const SCAM = 'Dear bKash customer, your account will be blocked in 30 minutes. Share the OTP sent to your phone with our agent at 01700000000 now.'

test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture README pictures')
test.beforeAll(() => fs.mkdirSync(OUT, { recursive: true }))

async function settle(page) {
  await page.waitForTimeout(1800)
}

async function setTheme(page, theme, lang = 'en') {
  await page.goto('/')
  await page.evaluate(([t, l]) => {
    localStorage.clear()
    localStorage.setItem('sss-theme', t)
    localStorage.setItem('sss-lang', l)
  }, [theme, lang])
  await page.reload()
}

test('scanner screenshots', async ({ page }, info) => {
  const device = info.project.name
  await setTheme(page, 'dark')
  await page.screenshot({ path: `${OUT}/${device}-home-dark.png` })

  await page.getByLabel('Message to check').fill(SCAM)
  await page.getByRole('button', { name: /check message/i }).click()
  await expect(page.getByText('High Risk Scam').first()).toBeVisible()
  await settle(page)
  if (device === 'phone') {
    await page.getByRole('heading', { name: 'Verdict' }).scrollIntoViewIfNeeded()
    await page.mouse.wheel(0, -90)
    await page.waitForTimeout(400)
  }
  await page.screenshot({ path: `${OUT}/${device}-result-dark.png` })

  await setTheme(page, 'light')
  await page.getByRole('button', { name: 'Real Nagad money received' }).click()
  await expect(page.getByText('Safe', { exact: true }).first()).toBeVisible()
  await settle(page)
  await page.screenshot({ path: `${OUT}/${device}-safe-light.png` })

  await setTheme(page, 'dark', 'bn')
  await page.getByRole('button', { name: 'লটারি পুরস্কার (বাংলা)' }).click()
  await expect(page.getByText('উচ্চ ঝুঁকির প্রতারণা').first()).toBeVisible()
  await settle(page)
  await page.screenshot({ path: `${OUT}/${device}-result-bangla.png` })

  await page.goto('/tips')
  await settle(page)
  await page.screenshot({ path: `${OUT}/${device}-tips-bangla.png` })
})
