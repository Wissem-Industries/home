export const SITE_LOCALES = [
  { code: 'fr', hreflang: 'fr' },
  { code: 'en', hreflang: 'en' },
] as const

export const DEFAULT_SITE_LOCALE = 'fr'

export const SITE_ROUTES = [
  {
    key: 'home',
    path: '/',
    icon: 'i-ri-home-4-line',
    changefreq: 'weekly',
    priority: '1.0',
    nav: true,
  },
  {
    key: 'projects',
    path: '/projects',
    icon: 'i-ri-folder-line',
    changefreq: 'weekly',
    priority: '0.8',
    nav: true,
  },
  {
    key: 'contact',
    path: '/contact',
    icon: 'i-ri-chat-1-line',
    changefreq: 'monthly',
    priority: '0.7',
    nav: true,
  },
  // Linked from the home page and from LinkedIn, not from the navigation.
  {
    key: 'cv',
    path: '/cv',
    icon: 'i-ri-file-text-line',
    changefreq: 'monthly',
    priority: '0.6',
    nav: false,
  },
  // Linked from the footer and from the contact form.
  {
    key: 'legal',
    path: '/legal',
    icon: 'i-ri-scales-3-line',
    changefreq: 'yearly',
    priority: '0.2',
    nav: false,
  },
  {
    key: 'privacy',
    path: '/privacy',
    icon: 'i-ri-shield-user-line',
    changefreq: 'yearly',
    priority: '0.2',
    nav: false,
  },
] as const

/**
 * The Wissem UI page is served by this application on its own host (ui.wissem.pro), at its root.
 * Its source route stays `/ui`: the router and server/middleware/hosts.ts map it to the host.
 */
export const UI_PAGE_PATH = '/ui'

// Its versions on Cloudflare are tried on `<version>-wsm-ui.<account>.workers.dev` before they are
// published: without that name, the page takes the routes of the main site and reloads forever.
const UI_HOST_NAME = /^ui\.|(^|-)wsm-ui\./

export function isUiHost(hostname: string) {
  return UI_HOST_NAME.test(hostname)
}

export function isUiPagePath(path: string) {
  return path === UI_PAGE_PATH || path === `/en${UI_PAGE_PATH}`
}

/** `/ui` becomes `/`, `/en/ui` becomes `/en`. */
export function toUiHostPath(path: string) {
  return path.slice(0, -UI_PAGE_PATH.length) || '/'
}

export function normalizePublicSiteUrl(value?: string | null) {
  const candidate = (value || 'https://www.wissem.pro').trim()
  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(candidate)
    ? candidate
    : `https://${candidate}`

  try {
    const url = new URL(withProtocol)
    return ['http:', 'https:'].includes(url.protocol)
      ? url.toString().replace(/\/+$/, '')
      : 'https://www.wissem.pro'
  } catch {
    return 'https://www.wissem.pro'
  }
}

export function toAbsoluteSiteUrl(path: string, siteUrl: string) {
  return new URL(path, normalizePublicSiteUrl(siteUrl)).toString()
}

// The default locale has no prefix: `/projects` in French, `/en/projects` in English.
export function toLocalizedPath(path: string, locale: string) {
  if (locale === DEFAULT_SITE_LOCALE) return path
  return path === '/' ? `/${locale}` : `/${locale}${path}`
}

// Every page of both hosts, in each language.
const PAGE_PATHS = new Set(
  [...SITE_ROUTES.map((route) => route.path), UI_PAGE_PATH, '/'].flatMap((path) =>
    SITE_LOCALES.map((locale) => toLocalizedPath(path, locale.code)),
  ),
)

/**
 * The single address of a page asked with a trailing slash or capitals (`/Projects/` gives
 * `/projects`), or `undefined` when the path is already that address or is not a page.
 */
export function canonicalPagePath(pathname: string) {
  const path = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  return path !== pathname && PAGE_PATHS.has(path) ? path : undefined
}
