import { expect, test } from '@playwright/test'

// Every script of a page is allowed by its policy, and the theme is set before the light script.
for (const path of ['/', '/projects', '/contact', '/en']) {
  test(`${path} runs without a blocked script and starts in the theme of the system`, async ({
    browser,
  }) => {
    const context = await browser.newContext({ colorScheme: 'dark' })
    const page = await context.newPage()
    const blocked: string[] = []
    page.on('console', (message) => {
      if (message.text().includes('Content Security Policy')) blocked.push(message.text())
    })
    await page.route('**/_wi/*.js', (route) => route.abort())

    await page.goto(path)
    await expect(page.locator('html')).toHaveClass(/\bdark\b/)
    expect(blocked).toEqual([])
    await context.close()
  })
}
