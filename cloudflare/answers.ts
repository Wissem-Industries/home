// Answers shared by the two hosts, the same as those of the server (server/middleware).
import { languageCookie, visitorLanguage } from '../shared/utils/language'
import { SECURITY_HEADERS } from '../shared/utils/security-headers'

export interface Env {
  ASSETS: Fetcher
  WSM_ANALYTICS_HOST: string
}

export const languageOf = (request: Request) =>
  visitorLanguage(request.headers.get('cookie'), request.headers.get('accept-language'))

export function redirect(location: string, status = 301, headers: Record<string, string> = {}) {
  return new Response(null, { status, headers: { ...SECURITY_HEADERS, ...headers, location } })
}

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: SECURITY_HEADERS })
}

/** A file of the site. The conditions of the browser go with it, so it can answer 304. */
export function asset(request: Request, env: Env, path = new URL(request.url).pathname) {
  const headers = new Headers()
  const known = request.headers.get('if-none-match')
  if (known) headers.set('if-none-match', known)
  return env.ASSETS.fetch(new URL(path, request.url), { headers })
}

/** `/` opens in the language of the visitor; every other address has a single language. */
export async function root(request: Request, env: Env) {
  const url = new URL(request.url)
  const language = languageOf(request)
  const vary = 'Accept-Language, Cookie'
  if (language !== 'fr') {
    return redirect(`/${language}${url.search}`, 302, {
      vary,
      'set-cookie': languageCookie(language, url.hostname),
    })
  }
  const page = await asset(request, env)
  const answer = new Response(page.body, page)
  answer.headers.set('vary', vary)
  return answer
}

// Written as it is in the page: an address with other signs keeps the one of the error page.
const PLAIN_PATH = /^[\w\-./%~+]+$/

/** The error page with the status of a missing page, and the address that was asked. */
export async function notFound(request: Request, env: Env) {
  const { pathname } = new URL(request.url)
  const english = pathname.startsWith('/en/') || languageOf(request) === 'en'
  const page = await env.ASSETS.fetch(new URL(english ? '/en/404' : '/404', request.url))
  let html = await page.text()
  if (PLAIN_PATH.test(pathname)) {
    // Once in the text of the page, once in the data that Vue reads to take it over.
    const inData = (path: string) => path.replaceAll('/', '\\u002F')
    const asked = english ? '/en/404' : '/404'
    html = html
      .replaceAll(`"${inData(asked)}"`, `"${inData(pathname)}"`)
      .replaceAll(asked, pathname)
  }
  const headers = new Headers(page.headers)
  headers.set('cache-control', 'no-cache')
  for (const name of ['content-length', 'etag']) headers.delete(name)
  return new Response(request.method === 'HEAD' ? null : html, { status: 404, headers })
}
