import { expect, test } from 'bun:test'
import { hostedCopy } from './hosting'
import { contentByLocale } from './index'

for (const [locale, content] of Object.entries(contentByLocale)) {
  for (const page of ['legal', 'privacy'] as const) {
    test(`${page} (${locale}) names the host that serves the page`, () => {
      const before = content[page]
      expect(hostedCopy(before, page, locale, '')).toBe(before)
      const after = hostedCopy(before, page, locale, 'cloudflare')
      const changed = after.sections.filter((section, index) => section !== before.sections[index])
      expect(changed).toHaveLength(1)
      expect(changed[0]?.paragraphs[0]).toContain('Cloudflare')
      expect(after.sections.map(({ title }) => title)).toEqual(
        before.sections.map(({ title }) => title),
      )
    })
  }
}
