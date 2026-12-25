import { expect, test, type Page } from '@playwright/test'

// ROUTE_SLUG must be a public route with elevation data.
const slug = process.env.ROUTE_SLUG || 'bagac-to-pantingan-peak'
const path = `${process.env.BASE_URL || 'http://localhost:3000'}/routes/${slug}`

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

async function expectState(page: Page, view: string, start: string, end: string) {
  await expect(page.getByRole('button', { name: view, exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByLabel('Start (km)')).toHaveValue(start)
  await expect(page.getByLabel('End (km)')).toHaveValue(end)
}

test('a shared URL restores view, segment and layers', async ({ page, context }) => {
  await page.goto(`${path}?view=topo&from=2000&to=6000&layers=route,contours`)
  await expectState(page, 'Topo', '2.00', '6.00')
  await expect(page.getByTestId('segment-stats')).toContainText('4.00 km')
  const stats = await page.getByTestId('segment-stats').innerText()

  const other = await context.newPage()
  await other.goto(page.url())
  await expectState(other, 'Topo', '2.00', '6.00')
  await expect(other.getByTestId('segment-stats')).toHaveText(stats, { useInnerText: true })
  await other.getByText('Layers', { exact: true }).click()
  await expect(other.getByLabel('Contour lines')).toBeChecked()
  await expect(other.getByLabel('Hillshade')).not.toBeChecked()
})

test('choosing a view and segment writes them to the URL', async ({ page }) => {
  await page.goto(path)
  await page.getByRole('button', { name: '3D', exact: true }).click()
  await page.getByLabel('Start (km)').fill('1')
  await page.getByLabel('Start (km)').press('Enter')
  await page.getByLabel('End (km)').fill('3')
  await page.getByLabel('End (km)').press('Enter')
  await expect(page).toHaveURL(/view=3d/)
  await expect(page).toHaveURL(/from=1000/)
  await expect(page).toHaveURL(/to=3000/)
  await page.reload()
  await expectState(page, '3D', '1.00', '3.00')
})

test('dragging on the chart selects a segment', async ({ page }) => {
  await page.goto(path)
  const chart = page.getByTestId('profile-chart')
  await chart.scrollIntoViewIfNeeded()
  const box = (await chart.boundingBox())!
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect(page).toHaveURL(/from=\d+/)
  await expect(page).toHaveURL(/to=\d+/)
})
