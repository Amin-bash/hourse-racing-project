import { test, expect } from '@playwright/test'

test.describe('Case study racing UI', () => {
  test('generate program shows 20 horses and 6-round schedule', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('generate-schedule').click()
    await expect(page.getByTestId('horse-pool')).toBeVisible()
    await expect(page.locator('[data-horse-id]')).toHaveCount(20)
    const steps = page.locator('.rounds-stepper .step-item')
    await expect(steps).toHaveCount(6)
  })

  test('start races fills results after rounds', async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto('/?e2eSimScale=60')
    await page.getByTestId('generate-schedule').click()
    await page.getByTestId('start-races').click()
    const roundsPanel = page.locator('.rounds-panel')
    await expect(roundsPanel).toBeVisible()

    const completedRounds = page.locator('.round-row.state-complete')
    await expect(completedRounds).toHaveCount(6, { timeout: 120_000 })
  })

  test('pause and reset buttons function correctly', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('generate-schedule').click()
    await page.getByTestId('start-races').click()

    const pauseBtn = page.getByTestId('pause-races')
    await expect(pauseBtn).toBeVisible()
    await expect(pauseBtn).toHaveText('Pause')

    await pauseBtn.click()
    await expect(pauseBtn).toHaveText('Resume')

    const resetBtn = page.getByTestId('reset-races')
    await expect(resetBtn).toBeVisible()
    await resetBtn.click()

    await expect(page.locator('.rounds-stepper')).not.toBeVisible()
    await expect(page.getByTestId('generate-schedule')).toBeEnabled()
  })

  test('live camera mode can be changed', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('generate-schedule').click()

    const leadersBtn = page.locator('.cam-btn', { hasText: '1–2' })
    await expect(leadersBtn).toHaveClass(/active/)

    const jockeyBtn = page.locator('.cam-btn', { hasText: 'Jockey' })
    await jockeyBtn.click()
    await expect(jockeyBtn).toHaveClass(/active/)
    await expect(leadersBtn).not.toHaveClass(/active/)
  })

  test('tracking panel allows locking onto a specific horse', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('generate-schedule').click()

    const trackingSelect = page.locator('.tracking-select')
    await expect(trackingSelect).toBeVisible()

    await trackingSelect.selectOption('0')

    await expect(page.locator('.angle-grid')).toBeVisible()
    await expect(page.locator('.tracked-speed')).toBeVisible()

    const topAngleBtn = page.locator('.angle-btn', { hasText: 'Top' })
    await topAngleBtn.click()
    await expect(topAngleBtn).toHaveClass(/active/)
  })

  test('rounds panel allows selecting past rounds to view running order', async ({ page }) => {
    test.setTimeout(90_000)
    await page.goto('/?e2eSimScale=60')
    await page.getByTestId('generate-schedule').click()
    await page.getByTestId('start-races').click()

    const firstRound = page.locator('.round-row').nth(0)
    await expect(firstRound).toHaveClass(/state-complete/, { timeout: 60_000 })

    await firstRound.click()
    await expect(firstRound).toHaveClass(/is-active/)

    await expect(page.locator('.leaderboard-below')).toBeVisible()
    await expect(page.locator('.lb-row').first()).toBeVisible()
  })
})
