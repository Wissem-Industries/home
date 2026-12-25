// Program of ui.wissem.pro. Cloudflare serves the files by itself: this only runs for the root and
// for an address that is not a file (ui.jsonc).
import {
  canonicalPagePath,
  isUiPagePath,
  normalizePublicSiteUrl,
  SITE_ROUTES,
  toAbsoluteSiteUrl,
  toUiHostPath,
} from '../shared/utils/site'
import { EVENT_PATH, relayVisit } from './analytics'
import { type Env, notFound, redirect, root } from './answers'

const SITE_PAGES = new Set<string>(SITE_ROUTES.map(({ path }) => path))

export default {
  fetch(request, env) {
    const { pathname, search } = new URL(request.url)
    if (request.method === 'POST' && pathname === EVENT_PATH) {
      return relayVisit(request, env.WSM_ANALYTICS_HOST)
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return notFound(request, env)

    const canonical = canonicalPagePath(pathname)
    if (canonical) return redirect(canonical + search)
    if (pathname === '/') return root(request, env)
    if (isUiPagePath(pathname)) return redirect(toUiHostPath(pathname) + search)
    if (SITE_PAGES.has(pathname.replace(/^\/en(?=\/)/, ''))) {
      return redirect(toAbsoluteSiteUrl(pathname, normalizePublicSiteUrl()) + search)
    }
    return notFound(request, env)
  },
} satisfies ExportedHandler<Env>
