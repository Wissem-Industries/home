import { expect, test } from '@playwright/test'
import { inspectPage, visitors } from '@wissem-industries/ui/testing/page.js'
import { SITE_ROUTES } from '../shared/utils/site'

const pages = SITE_ROUTES.flatMap(({ path }) => [path, `/en${path}`.replace(/\/$/, '')])

for (const [screen, visitor] of Object.entries(visitors)) {
  for (const path of pages) {
    test(`${path} is readable (${screen})`, async ({ browser }) => {
      const context = await browser.newContext(visitor)
      expect(await inspectPage(await context.newPage(), path)).toEqual([])
      await context.close()
    })
  }
}
