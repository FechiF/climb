import { expect, test } from '@playwright/test'

// Needs a production build (pnpm build && pnpm start) and a public route with elevation.
const slug = process.env.ROUTE_SLUG || 'bagac-to-pantingan-peak'
const base = process.env.BASE_URL || 'http://localhost:3000'

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' })

test('a saved route opens with no network', async ({ page, context }) => {
  await page.goto(`${base}/routes/${slug}`)
  await page.getByRole('link', { name: 'Save for offline' }).click()
  await expect(page.getByTestId('offline-status')).toContainText('Ready offline', { timeout: 30_000 })

  await context.setOffline(true)
  const fresh = await context.newPage()
  const errors: string[] = []
  fresh.on('pageerror', (e) => errors.push(e.message))

  await fresh.goto(`${base}/offline?route=${slug}&from=1000&to=3000`)
  await expect(fresh.getByTestId('offline-status')).toContainText('Ready offline')
  await expect(fresh.getByTestId('profile-chart')).toBeVisible()
  await expect(fresh.getByTestId('segment-stats')).toContainText('2.00 km')
  await expect(fresh.locator('.maplibregl-canvas')).toBeVisible()
  await expect(fresh.getByText('Hazard notes')).toBeVisible()

  const download = fresh.waitForEvent('download')
  await fresh.getByRole('button', { name: 'Download GPX' }).click()
  expect((await download).suggestedFilename()).toBe(`${slug}.gpx`)

  // The online route address sends the user to the saved copy.
  await fresh.goto(`${base}/routes/${slug}`)
  await expect(fresh).toHaveURL(new RegExp(`/offline\\?route=${slug}`))
  expect(errors).toEqual([])
})
