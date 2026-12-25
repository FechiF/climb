import { test as setup, expect } from '@playwright/test'

const authFile = 'playwright/.auth/user.json'

setup('authenticate', async ({ page }) => {
  await page.goto(`${process.env.BASE_URL || 'http://localhost:3000'}/admin/login`)

  await page.getByLabel(/email/i).fill(process.env.TEST_USER_EMAIL!)
  await page.getByLabel(/password/i).fill(process.env.TEST_USER_PASSWORD!)

  await page.getByRole('button', { name: /login/i }).click()

  await expect(page).toHaveURL(/\/admin/)

  await page.context().storageState({ path: authFile })
})
