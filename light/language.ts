import { LANGUAGE_COOKIE, languageCookie } from '#shared/utils/language'

/**
 * The language of the page is the one `/` opens next time. A page served by Cloudflare is a file:
 * it cannot set the cookie by itself, as the server does.
 */
export function rememberLanguage(): void {
  const { lang } = document.documentElement
  if (document.cookie.split('; ').includes(`${LANGUAGE_COOKIE}=${lang}`)) return
  // biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing in Safari
  document.cookie = languageCookie(lang, location.hostname)
}
