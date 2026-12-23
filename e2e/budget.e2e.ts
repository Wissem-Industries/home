import { gzipSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { SITE_ROUTES } from '../shared/utils/site'

// Compressed sizes in kilobytes, as the browser receives them for a first visit.
const LIMITS = { script: 10, stylesheet: 30 }

for (const { path } of SITE_ROUTES) {
  test(`${path} stays within its weight`, async ({ page }) => {
    const sizes = { script: 0, stylesheet: 0 }
    const reads: Promise<void>[] = []
    page.on('response', (response) => {
      const type = response.request().resourceType()
      if (type !== 'script' && type !== 'stylesheet') return
      reads.push(
        response.body().then((body) => {
          sizes[type] += gzipSync(body).length / 1000
        }),
      )
    })
    await page.goto(path)
    await page.waitForLoadState('networkidle')
    await Promise.all(reads)
    const inline = await page
      .locator('style')
      .evaluateAll((styles) => styles.map((style) => style.textContent).join('\n'))
    sizes.stylesheet += gzipSync(inline).length / 1000

    console.log(path, sizes)
    expect(sizes.script).toBeGreaterThan(0)
    expect(sizes.script).toBeLessThan(LIMITS.script)
    expect(sizes.stylesheet).toBeLessThan(LIMITS.stylesheet)
  })
}
