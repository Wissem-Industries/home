import { expect, type Page, test } from '@playwright/test'
import { SENT_PAGE } from './hosts'

const valid = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  subject: 'Collaboration',
  message: 'Un message assez long pour passer la validation.',
}

async function fill(page: Page) {
  await page.getByRole('textbox', { name: 'Nom' }).fill(valid.name)
  await page.getByRole('textbox', { name: 'Email' }).fill(valid.email)
  await page.getByRole('textbox', { name: 'Sujet' }).fill(valid.subject)
  await page.getByRole('textbox', { name: 'Message' }).fill(valid.message)
}

test.describe('contact form', () => {
  test('shows an error under each invalid field', async ({ page }) => {
    await page.goto('/contact')
    await page.waitForLoadState('networkidle')
    await page.getByRole('button', { name: 'Envoyer le message' }).click()

    for (const text of [
      /nom doit comporter/,
      /adresse email/,
      /sujet doit comporter/,
      /message doit comporter/,
    ]) {
      await expect(page.getByText(text)).toBeVisible()
    }
  })

  test('sends the message and empties the form', async ({ page }) => {
    let body: Record<string, string> | undefined
    await page.route('**/api/contact', async (route) => {
      body = route.request().postDataJSON()
      await route.fulfill({ json: { ok: true } })
    })

    await page.goto('/contact')
    await page.waitForLoadState('networkidle')
    await fill(page)
    await page.getByRole('button', { name: 'Envoyer le message' }).click()

    await expect(page.getByRole('status')).toContainText('Message envoyé.')
    await expect(page.getByRole('textbox', { name: 'Nom' })).toHaveValue('')
    expect(body).toMatchObject(valid)
    expect(body?.website).toBe('')
  })

  test('says beside the button that a message was not sent, and keeps it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 740 })
    await page.goto('/contact')
    await page.waitForLoadState('networkidle')
    await fill(page)
    await page.route('**/api/contact', (route) => route.abort('internetdisconnected'))
    await page.getByRole('button', { name: 'Envoyer le message' }).click()

    await expect(page.getByRole('status')).toContainText('Envoi impossible.')
    await expect(page.getByRole('status')).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('textbox', { name: 'Message' })).toHaveValue(valid.message)
  })

  test('sends once, even when the check of the fields is slow or missing', async ({ page }) => {
    let sent = 0
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
    await page.route('**/api/contact', async (route) => {
      sent += 1
      await wait(500)
      await route.fulfill({ json: { ok: true } })
    })
    for (const missing of [false, true]) {
      sent = 0
      await page.goto('/contact')
      await page.waitForLoadState('networkidle')
      await page.route('**/*.js', async (route) => {
        if (missing) return route.abort('internetdisconnected')
        await wait(500)
        await route.continue()
      })
      await fill(page)
      const button = page.getByRole('button', { name: 'Envoyer le message' })
      await button.click()
      // Playwright would wait for the button to be ready again; an impatient finger does not.
      await button.click({ force: true })
      await expect(page.getByRole('status')).toContainText('Message envoyé.')
      expect(sent).toBe(1)
      await page.unroute('**/*.js')
    }
  })

  test('works without JavaScript', async ({ browser, request }) => {
    // The bot answer is the one of a delivered message, and never reaches Telegram.
    const answer = await request.post('/api/contact?lang=en', {
      form: { ...valid, website: 'https://spam.example' },
      maxRedirects: 0,
    })
    expect(answer.status()).toBe(303)
    expect(answer.headers().location).toBe(`/en${SENT_PAGE}`)

    const page = await browser.newPage({ javaScriptEnabled: false })
    await page.goto('/contact')
    await page.getByRole('button', { name: 'Envoyer le message' }).click()
    await expect(page, 'the browser asks for the missing fields').toHaveURL(/\/contact$/)
    await page.goto(SENT_PAGE)
    await expect(page.getByRole('status')).toContainText('Message envoyé.')
    await page.close()
  })

  test('refuses a form posted without the page, or with a link', async ({ browser, request }) => {
    // An address of its own: the other tests also count towards the limit.
    const visitor = { 'cf-connecting-ip': '192.0.2.10' }
    const post = (form: typeof valid, headers: Record<string, string> = {}) =>
      request.post('/api/contact', {
        form,
        headers: { ...visitor, ...headers },
        maxRedirects: 0,
      })
    const spam = { ...valid, message: 'Read the news and earn https://spam.example/news' }
    const fromPage = { 'sec-fetch-site': 'same-origin' }
    expect((await post(valid)).status()).toBe(400)
    expect((await post(spam, fromPage)).status()).toBe(400)
    // Accepted, then stopped by the missing Telegram credentials.
    expect((await post(valid, fromPage)).status()).toBe(503)

    const page = await browser.newPage({ javaScriptEnabled: false, extraHTTPHeaders: visitor })
    await page.goto('/contact')
    await expect(page.getByText(/Sans JavaScript, un message qui contient un lien/)).toBeVisible()
    await fill(page)
    const answer = page.waitForResponse('**/api/contact?lang=fr')
    await page.getByRole('button', { name: 'Envoyer le message' }).click()
    expect((await answer).status(), 'a real browser is let through').toBe(503)
    await page.close()
  })

  test('keeps the honeypot out of reach of people and assistive technologies', async ({ page }) => {
    await page.goto('/contact')
    await page.waitForLoadState('networkidle')
    const field = page.locator('input[name="website"]')
    await expect(field).toHaveAttribute('tabindex', '-1')
    await expect(page.getByRole('textbox', { name: 'Laisser ce champ vide' })).toHaveCount(0)
    expect((await field.boundingBox())?.x).toBeLessThan(0)
  })

  test('the API accepts a bot silently and rejects an invalid body', async ({ request }) => {
    const bot = await request.post('/api/contact', {
      data: { ...valid, website: 'https://spam.example' },
    })
    expect(bot.status()).toBe(200)
    expect(await bot.json()).toEqual({ ok: true })

    const invalid = await request.post('/api/contact', { data: { ...valid, email: 'nope' } })
    expect(invalid.status()).toBe(400)

    // Without Telegram credentials a valid message is refused, never forwarded.
    const unavailable = await request.post('/api/contact', { data: valid })
    expect(unavailable.status()).toBe(503)
  })
})
