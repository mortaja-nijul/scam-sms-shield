import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const SCAM = 'Dear bKash customer, your account will be blocked in 30 minutes. Share the OTP sent to your phone with our agent at 01700000000 now.'
const GENUINE_CHAT = 'Ammu, ami hostel e pouche gesi. Rate e call dibo.'

async function check(page, message) {
  await page.getByLabel('Message to check').fill(message)
  await page.getByRole('button', { name: /check message/i }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
})

test('flags a pasted OTP scam with reasons and helplines', async ({ page }) => {
  await check(page, SCAM)
  await expect(page.getByText('High Risk Scam').first()).toBeVisible()
  await expect(page.getByText(/OTP, PIN or secret code/i).first()).toBeVisible()
  await expect(page.getByText('16247').first()).toBeVisible()
  await expect(page.locator('mark').first()).toBeVisible()
})

test('marks ordinary personal chat as safe', async ({ page }) => {
  await check(page, GENUINE_CHAT)
  await expect(page.getByText('Safe', { exact: true }).first()).toBeVisible()
})

test('sample chips run a full check', async ({ page }) => {
  await page.getByRole('button', { name: 'Real bKash OTP' }).click()
  await expect(page.getByText('Safe', { exact: true }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Fake app (Banglish)' }).click()
  await expect(page.getByText('High Risk Scam').first()).toBeVisible()
})

test('keeps scan history across reloads', async ({ page }) => {
  await check(page, SCAM)
  await expect(page.getByText('High Risk Scam').first()).toBeVisible()
  await page.reload()
  await expect(page.getByRole('complementary').filter({ visible: true }).getByText(SCAM.slice(0, 30))).toBeVisible()
})

test('switches the interface to Bangla and back', async ({ page }) => {
  await page.getByRole('button', { name: 'Switch the interface to Bangla' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'bn')
  await expect(page.getByRole('button', { name: 'মেসেজ যাচাই করুন' })).toBeVisible()
  await page.getByRole('button', { name: 'ইন্টারফেস ইংরেজিতে দেখুন' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})

test('toggles dark and light mode', async ({ page }) => {
  const html = page.locator('html')
  const wasDark = await html.evaluate((el) => el.classList.contains('dark'))
  await page.getByRole('button', { name: wasDark ? 'Switch to light mode' : 'Switch to dark mode' }).click()
  await expect.poll(() => html.evaluate((el) => el.classList.contains('dark'))).toBe(!wasDark)
})

test('opens the safety tips page', async ({ page }) => {
  await page.getByRole('link', { name: 'Safety tips' }).filter({ visible: true }).click()
  await expect(page).toHaveURL(/\/tips$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How to spot an SMS scam')
})

test('has no horizontal scroll on this screen size', async ({ page }) => {
  await check(page, SCAM)
  await expect(page.getByText('High Risk Scam').first()).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

for (const theme of ['dark', 'light']) {
  test(`has no serious accessibility problems in ${theme} mode`, async ({ page }) => {
    await page.evaluate((t) => localStorage.setItem('sss-theme', t), theme)
    await page.reload()
    await check(page, SCAM)
    await expect(page.getByText('High Risk Scam').first()).toBeVisible()
    await page.waitForTimeout(1500) // let the gauge and verdict animations settle
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
    const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact))
    expect(serious.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} (${n.any[0]?.message ?? ''})`))).toEqual([])
  })
}

test('safety tips page has no serious accessibility problems', async ({ page }) => {
  await page.goto('/tips')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.waitForTimeout(1500) // let the cards finish fading in
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact))
  expect(serious.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} (${n.any[0]?.message ?? ''})`))).toEqual([])
})
