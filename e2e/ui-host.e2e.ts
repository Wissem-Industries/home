import { expect, test } from '@playwright/test'
import { inspectPage } from '@wissem-industries/ui/testing/page.js'
import { UI_ADDRESS, UI_HOST } from './hosts'

const uiHost = (path: string) => new URL(path, UI_HOST).toString()
const uiAddress = (path: string) => new URL(path, UI_ADDRESS).toString()

test.describe('Wissem UI host', () => {
  // The root follows the browser language, as on the main site.
  test.use({ locale: 'fr-FR' })

  for (const [path, heading] of [
    ['/', 'Couleurs'],
    ['/en', 'Colours'],
  ] as const) {
    test(`${path} renders the UI page`, async ({ page }) => {
      expect(await inspectPage(page, uiHost(path))).toEqual([])
      await expect(page.locator('h1')).toHaveText('Wissem UI')
      await expect(page.getByRole('heading', { level: 2, name: heading })).toBeVisible()
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', uiAddress(path))
    })
  }

  // A version sent to Cloudflare is tried there before it is published.
  test('the address of a version shows the same page, without reloading it', async ({ page }) => {
    let openings = 0
    page.on('request', (request) => {
      if (request.isNavigationRequest()) openings++
    })
    await page.goto(uiHost('/en').replace('//ui.', '//0a1b2c3d-wsm-ui.'))
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1')).toHaveText('Wissem UI')
    expect(openings).toBe(1)
  })

  for (const [path, name, target] of [
    ['/', 'Projets', '/projects'],
    ['/en', 'Projects', '/en/projects'],
  ] as const) {
    test(`the navigation of ${path} leads back to the main site`, async ({ page }) => {
      await page.goto(uiHost(path))
      const href = await page.getByRole('link', { name, exact: true }).getAttribute('href')
      const url = new URL(href ?? '')
      expect(url.hostname).not.toMatch(/^ui\./)
      expect(url.pathname).toBe(target)
    })
  }

  test('main site pages move off the UI host', async ({ request }) => {
    const response = await request.get(uiHost('/projects'), { maxRedirects: 0 })
    expect(response.status()).toBe(301)
    expect(new URL(response.headers().location ?? '').pathname).toBe('/projects')
  })

  test('the main site sends /ui to the UI host', async ({ request }) => {
    const fr = await request.get('/ui', { maxRedirects: 0 })
    expect(fr.status()).toBe(301)
    expect(fr.headers().location).toBe(uiAddress('/'))

    const en = await request.get('/en/ui', { maxRedirects: 0 })
    expect(en.status()).toBe(301)
    expect(en.headers().location).toBe(uiAddress('/en'))
  })

  test('the UI host has its own sitemap', async ({ request }) => {
    const sitemap = await (await request.get(uiHost('/sitemap.xml'))).text()
    expect(sitemap).toContain(`<loc>${uiAddress('/')}</loc>`)
    expect(sitemap).toContain(`<loc>${uiAddress('/en')}</loc>`)
    expect(sitemap).not.toContain('/projects')
  })
})
