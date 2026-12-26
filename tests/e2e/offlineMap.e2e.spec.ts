import { expect, test } from '@playwright/test'

// Needs: pnpm build && pnpm start, map assets fetched, and extracts built for ROUTE_SLUG.
const slug = process.env.ROUTE_SLUG || 'bagac-to-pantingan-peak'
const base = process.env.BASE_URL || 'http://localhost:3000'

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' })

test('the map renders with the network off', async ({ page, context }) => {
  await page.goto(`${base}/offline?route=${slug}&save=1`)
  const status = page.getByTestId('offline-status')
  await expect(status).toContainText('Offline map saved', { timeout: 120_000 })
  await expect(status).toContainText('Ready offline')

  await context.setOffline(true)
  const fresh = await context.newPage()
  const problems: string[] = []
  fresh.on('pageerror', (e) => problems.push(e.message))
  fresh.on('console', (m) => m.type() === 'error' && problems.push(m.text()))
  fresh.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`))

  await fresh.goto(`${base}/offline?route=${slug}&view=topo`)
  await expect(fresh.getByRole('button', { name: 'Topo' })).toHaveAttribute('aria-pressed', 'true')
  await expect(fresh.locator('.maplibregl-canvas')).toBeVisible()
  await fresh.waitForTimeout(5000) // let tiles, contours and labels load
  await fresh.getByRole('button', { name: '3D' }).click()
  await fresh.waitForTimeout(5000)
  await fresh.screenshot({ path: 'test-results/offline-3d.png' })
  expect(problems).toEqual([])
})
