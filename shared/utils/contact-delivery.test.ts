import { expect, test } from 'bun:test'
import { contactMessage } from './contact-delivery'

test('the message cannot carry markup nor break its own lines', () => {
  const text = contactMessage({
    name: 'Ada\nLovelace',
    email: 'ada@example.com',
    subject: '<b>Hello</b> & "you"',
    message: "It's\ntwo lines",
  })
  expect(text).toContain('<b>Name</b>: Ada Lovelace')
  expect(text).toContain('&lt;b&gt;Hello&lt;/b&gt; &amp; &quot;you&quot;')
  expect(text.endsWith('It&#39;s\ntwo lines')).toBe(true)
})
