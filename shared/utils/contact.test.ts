import { describe, expect, test } from 'bun:test'
import * as v from 'valibot'
import { acceptsPlainForm, CONTACT_LIMITS, createContactSchema, parseContactBody } from './contact'

const messages = { name: 'n', email: 'e', subject: 's', message: 'm' }
const valid = {
  name: '  Wissem  ',
  email: ' contact@example.com ',
  subject: ' Hello ',
  message: ' A useful message with enough characters. ',
}

describe('contact schema', () => {
  test('reports every invalid field with its own message', () => {
    const result = v.safeParse(createContactSchema(messages), {
      name: '',
      email: 'nope',
      subject: '',
      message: '',
    })
    expect(result.success).toBe(false)
    const fields = new Set(result.issues?.map((issue) => issue.path?.[0].key))
    expect(fields).toEqual(new Set(['name', 'email', 'subject', 'message']))
  })

  test('trims and accepts a complete payload', () => {
    const result = parseContactBody(valid)
    expect(result.payload?.name).toBe('Wissem')
    expect(result.payload?.email).toBe('contact@example.com')
    expect(result.isBot).toBe(false)
  })

  test('rejects a message longer than the limit', () => {
    const message = 'x'.repeat(CONTACT_LIMITS.message.max + 1)
    expect(parseContactBody({ ...valid, message }).payload).toBeUndefined()
  })

  test('rejects a body that is not an object', () => {
    expect(parseContactBody(null).payload).toBeUndefined()
    expect(parseContactBody('text').payload).toBeUndefined()
  })
})

describe('form sent without its script', () => {
  const payload = {
    name: 'Ada et/ou Grace',
    email: 'ada@example.com',
    subject: 'Stage 2027',
    message: 'Bonjour, mon site est example.com. Merci de me répondre.',
  }

  test('accepts a browser on the site', () => {
    expect(acceptsPlainForm(payload, 'same-origin')).toBe(true)
  })

  test('refuses what does not come from the page', () => {
    for (const site of [undefined, null, 'none', 'same-site', 'cross-site']) {
      expect(acceptsPlainForm(payload, site)).toBe(false)
    }
  })

  test('refuses a link in any field', () => {
    for (const link of ['https://spam.example/a', 'HTTP://spam.example', 'telegra.ph/News-1']) {
      expect(acceptsPlainForm({ ...payload, message: `Earn now ${link}` }, 'same-origin')).toBe(
        false,
      )
      expect(acceptsPlainForm({ ...payload, subject: link }, 'same-origin')).toBe(false)
    }
  })
})

describe('honeypot', () => {
  test('flags a filled hidden field', () => {
    expect(parseContactBody({ ...valid, website: 'https://spam.example' }).isBot).toBe(true)
  })

  test('ignores an empty hidden field', () => {
    expect(parseContactBody({ ...valid, website: '  ' }).isBot).toBe(false)
  })
})
