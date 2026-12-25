import { expect, test } from '@playwright/test'

test.describe('language', () => {
  test('the root follows the browser language on the first visit only', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-GB' })
    const page = await context.newPage()

    await page.goto('/')
    await expect(page).toHaveURL(/\/en$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    // Other URLs keep their own language.
    await page.goto('/projects')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await context.close()
  })

  test('every page declares its alternates and canonical URL', async ({ page }) => {
    await page.goto('/en/projects')

    const alternates = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) =>
        links.map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
      )
    expect(alternates).toContainEqual(['fr', expect.stringMatching(/\/projects$/)])
    expect(alternates).toContainEqual(['en', expect.stringMatching(/\/en\/projects$/)])
    expect(alternates.map(([hreflang]) => hreflang)).toContain('x-default')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/projects$/)
  })

  test('switching language keeps the page and is remembered', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'fr-FR' })
    const page = await context.newPage()

    await page.goto('/projects')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: /anglais/i }).click()
    await page.getByRole('menuitem', { name: 'English' }).click()
    await expect(page).toHaveURL(/\/en\/projects$/)

    await page.goto('/')
    await expect(page).toHaveURL(/\/en$/)
    await page.waitForLoadState('networkidle')

    await page.getByRole('button', { name: /French/i }).click()
    await page.getByRole('menuitem', { name: 'Français' }).click()
    await expect(page).toHaveURL(/\/$/)
    await context.close()
  })

  test('a page opened from elsewhere gives its language to the root', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'en-GB' })
    const page = await context.newPage()
    await page.goto('/projects')
    await page.waitForLoadState('networkidle')
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await context.close()
  })

  for (const [path, title] of [
    ['/une-page', 'Page introuvable'],
    ['/en/a-page', 'Page not found'],
  ] as const) {
    test(`${path} says in its language that it does not exist`, async ({ browser }) => {
      const context = await browser.newContext({ locale: 'fr-FR' })
      const page = await context.newPage()
      const problems: string[] = []
      page.on('pageerror', (error) => problems.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error' && !message.text().includes('404'))
          problems.push(message.text())
      })
      const response = await page.goto(path, { waitUntil: 'networkidle' })
      expect(response?.status()).toBe(404)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
      await expect(page.getByText(path, { exact: true })).toBeVisible()
      expect(problems).toEqual([])
      await context.close()
    })
  }

  test('the sitemap lists both languages', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap.xml')).text()
    expect(sitemap).toContain('hreflang="en"')
    expect(sitemap).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/)
    expect(sitemap).toMatch(/<loc>[^<]*\/en\/contact<\/loc>/)
  })

  test('a page has a single address', async ({ request }) => {
    for (const [asked, canonical] of [
      ['/projects/', '/projects'],
      ['/Projects', '/projects'],
      ['/en/', '/en'],
    ]) {
      const response = await request.get(asked, { maxRedirects: 0 })
      expect(response.status()).toBe(301)
      expect(response.headers().location).toBe(canonical)
    }
  })
})
