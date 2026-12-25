// Program of www.wissem.pro. Cloudflare serves the files by itself: this only runs for the pages
// listed in www.jsonc and for an address that is not a file.
import {
  canonicalPagePath,
  isUiPagePath,
  toAbsoluteSiteUrl,
  toUiHostPath,
} from '../shared/utils/site'
import { EVENT_PATH, relayVisit } from './analytics'
import { notFound, redirect, root } from './answers'
import { type ContactEnv, receiveContact } from './contact'
import { type ResumeEnv, resumeFile, resumeInfo, resumePage, serveResume } from './resume'

const UI_SITE = 'https://ui.wissem.pro'

export default {
  fetch(request, env, ctx) {
    const { pathname, search } = new URL(request.url)
    if (request.method === 'POST' && pathname === EVENT_PATH) {
      return relayVisit(request, env.WSM_ANALYTICS_HOST)
    }
    if (request.method === 'POST' && pathname === '/api/contact')
      return receiveContact(request, env)
    if (request.method !== 'GET' && request.method !== 'HEAD') return notFound(request, env)

    const canonical = canonicalPagePath(pathname)
    if (canonical) return redirect(canonical + search)
    if (pathname === '/') return root(request, env)
    if (isUiPagePath(pathname)) {
      return redirect(toAbsoluteSiteUrl(toUiHostPath(pathname), UI_SITE) + search)
    }
    if (pathname === '/cv' || pathname === '/en/cv') return resumePage(request, env)
    if (pathname === '/api/cv') return resumeInfo(request, env)
    const file = resumeFile(pathname)
    return file ? serveResume(request, env, ctx, file) : notFound(request, env)
  },
} satisfies ExportedHandler<ContactEnv & ResumeEnv>
