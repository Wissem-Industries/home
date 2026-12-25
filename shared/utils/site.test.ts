import { describe, expect, test } from 'bun:test'
import { canonicalPagePath, isUiHost, toLocalizedPath } from './site'

describe('toLocalizedPath', () => {
  test('leaves the default locale unprefixed', () => {
    expect(toLocalizedPath('/', 'fr')).toBe('/')
    expect(toLocalizedPath('/projects', 'fr')).toBe('/projects')
  })

  test('prefixes the other locales', () => {
    expect(toLocalizedPath('/', 'en')).toBe('/en')
    expect(toLocalizedPath('/projects', 'en')).toBe('/en/projects')
  })
})

describe('canonicalPagePath', () => {
  test('drops the trailing slash and the capitals of a page', () => {
    expect(canonicalPagePath('/projects/')).toBe('/projects')
    expect(canonicalPagePath('/Projects')).toBe('/projects')
    expect(canonicalPagePath('/en/')).toBe('/en')
    expect(canonicalPagePath('/EN/CV/')).toBe('/en/cv')
  })

  test('leaves canonical addresses and other paths alone', () => {
    expect(canonicalPagePath('/')).toBeUndefined()
    expect(canonicalPagePath('/projects')).toBeUndefined()
    expect(canonicalPagePath('/_nuxt/Entry.js')).toBeUndefined()
    expect(canonicalPagePath('/unknown/')).toBeUndefined()
  })
})

describe('isUiHost', () => {
  test('knows the host of the UI page and the addresses where its versions are tried', () => {
    expect(isUiHost('ui.wissem.pro')).toBe(true)
    expect(isUiHost('ui.localhost')).toBe(true)
    expect(isUiHost('wsm-ui.account.workers.dev')).toBe(true)
    expect(isUiHost('0a1b2c3d-wsm-ui.account.workers.dev')).toBe(true)
  })

  test('leaves the main site alone', () => {
    expect(isUiHost('www.wissem.pro')).toBe(false)
    expect(isUiHost('0a1b2c3d-wsm-home.account.workers.dev')).toBe(false)
  })
})
