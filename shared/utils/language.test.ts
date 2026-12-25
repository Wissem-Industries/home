import { describe, expect, test } from 'bun:test'
import { languageCookie, visitorLanguage } from './language'

describe('language of a visitor', () => {
  test('the last page wins over the browser', () => {
    expect(visitorLanguage('a=1; wsm_locale=fr', 'en-GB')).toBe('fr')
    expect(visitorLanguage('wsm_locale=xx', 'en-GB')).toBe('en')
  })

  test('the first language accepted by the browser that the site speaks', () => {
    expect(visitorLanguage(null, 'de-DE,en;q=0.7,fr;q=0.9')).toBe('fr')
    expect(visitorLanguage(null, 'de,en-US;q=0.5')).toBe('en')
    expect(visitorLanguage(null, 'es')).toBe('fr')
    expect(visitorLanguage()).toBe('fr')
  })

  test('the cookie is only shared inside wissem.pro', () => {
    expect(languageCookie('en', 'ui.wissem.pro')).toContain('Domain=.wissem.pro')
    expect(languageCookie('en', 'localhost')).not.toContain('Domain')
  })
})
