import { DEFAULT_SITE_LOCALE, SITE_LOCALES } from './site'

export const LANGUAGE_COOKIE = 'wsm_locale'

const isKnown = (code: string) => SITE_LOCALES.some((locale) => locale.code === code)

/** Same cookie as the one of the server and of Wissem UI, shared by the hosts of wissem.pro. */
export function languageCookie(language: string, hostname: string) {
  const shared = hostname.endsWith('.wissem.pro') ? '; Domain=.wissem.pro' : ''
  return `${LANGUAGE_COOKIE}=${language}; Path=/; Max-Age=31536000; SameSite=Lax; Secure${shared}`
}

/** Language of a visitor: the one of their last page, else the first one their browser accepts. */
export function visitorLanguage(cookies?: string | null, accepted?: string | null) {
  const last = cookies?.match(/(?:^|;\s*)wsm_locale=(\w+)/)?.[1]
  if (last && isKnown(last)) return last
  return (
    (accepted ?? '')
      .split(',')
      .map((entry) => {
        const [tag = '', ...options] = entry.trim().toLowerCase().split(';')
        const weight = options.find((option) => option.trim().startsWith('q='))
        return { code: tag.slice(0, 2), weight: weight ? Number(weight.split('=')[1]) : 1 }
      })
      .sort((a, b) => b.weight - a.weight)
      .find(({ code, weight }) => weight > 0 && isKnown(code))?.code ?? DEFAULT_SITE_LOCALE
  )
}
