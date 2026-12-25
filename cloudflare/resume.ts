// The resume comes from its own storage, filled by the CV pipeline: a new resume shows here without
// a release of the site. The files of `/_cv/` are those of the day of the build: they are served
// when they are still the latest, or when the storage does not answer.
import {
  downloadEvent,
  findResumeAsset,
  isResumeReader,
  type ResumeKind,
  type ResumeLocale,
  type ResumeRelease,
  readLatestRelease,
} from '../server/utils/resume-release'
import { resumeDate } from '../shared/utils/resume'
import { visitorHeaders } from './analytics'
import { asset, type Env, json } from './answers'

export interface ResumeEnv extends Env {
  WSM_ANALYTICS_DOMAIN: string
}

const STORAGE_TIMEOUT_MS = 3000

const FILES: Record<string, ResumeKind> = {
  '/cv.pdf': 'pdf',
  '/cv.png': 'png',
  '/cv-social.png': 'social',
}

const latestRelease = (): Promise<ResumeRelease | undefined> =>
  readLatestRelease(STORAGE_TIMEOUT_MS).catch((error) => {
    console.warn('Resume version unreadable, serving the one of the build', String(error))
    return undefined
  })

/** Locale and kind of a resume file, or nothing for another address. */
export function resumeFile(pathname: string) {
  const locale: ResumeLocale = pathname.startsWith('/en/') ? 'en' : 'fr'
  const kind = FILES[locale === 'en' ? pathname.slice(3) : pathname]
  return kind && { locale, kind }
}

async function trackDownload(
  request: Request,
  env: ResumeEnv,
  locale: ResumeLocale,
  version: string,
) {
  if (!isResumeReader(request.headers.get('user-agent'))) return
  await fetch(`${env.WSM_ANALYTICS_HOST}/api/event`, {
    method: 'POST',
    headers: visitorHeaders(request, 'application/json'),
    body: downloadEvent({
      domain: env.WSM_ANALYTICS_DOMAIN,
      url: request.url,
      referrer: request.headers.get('referer'),
      locale,
      version,
    }),
    signal: AbortSignal.timeout(5000),
  }).catch((error) => console.warn('Resume download not tracked', String(error)))
}

export async function serveResume(
  request: Request,
  env: ResumeEnv,
  ctx: ExecutionContext,
  { locale, kind }: { locale: ResumeLocale; kind: ResumeKind },
): Promise<Response> {
  const [saved, latest] = await Promise.all([
    asset(request, env, `/_cv${new URL(request.url).pathname}`),
    latestRelease(),
  ])
  let answer = saved
  const file = latest && findResumeAsset(latest, locale, kind)
  if (latest && file && latest.tag_name !== saved.headers.get('x-wsm-cv-version')) {
    const live = await fetch(file.browser_download_url, {
      signal: AbortSignal.timeout(20_000),
    }).catch(() => undefined)
    if (live?.ok) {
      const headers = new Headers(saved.headers)
      headers.delete('etag')
      headers.delete('content-length')
      headers.set('x-wsm-cv-version', latest.tag_name)
      answer = new Response(live.body, { headers })
    }
  }
  if (kind === 'pdf' && request.method === 'GET') {
    const version = answer.headers.get('x-wsm-cv-version') ?? ''
    ctx.waitUntil(trackDownload(request, env, locale, version))
  }
  return request.method === 'HEAD' ? new Response(null, answer) : answer
}

interface ReleaseInfo {
  version: string | null
  publishedAt: string | null
}

async function savedRelease(request: Request, env: Env): Promise<ReleaseInfo> {
  const answer = await env.ASSETS.fetch(new URL('/_cv/release.json', request.url))
  return answer.json()
}

/** Version and date of the resume, for the monitoring (server/api/cv.get.ts). */
export async function resumeInfo(request: Request, env: Env) {
  const latest = await latestRelease()
  return json(
    latest
      ? { version: latest.tag_name, publishedAt: latest.published_at }
      : await savedRelease(request, env),
  )
}

/** The page of the resume, brought up to date when a resume was published after the build. */
export async function resumePage(request: Request, env: Env) {
  const [page, saved, latest] = await Promise.all([
    asset(request, env),
    savedRelease(request, env),
    latestRelease(),
  ])
  if (!latest || latest.tag_name === saved.version || page.status !== 200) return page

  const locale: ResumeLocale = new URL(request.url).pathname.startsWith('/en') ? 'en' : 'fr'
  const query = `?v=${latest.tag_name}`
  const shareImage = {
    element(element: Element) {
      const address = element.getAttribute('content')
      if (address) element.setAttribute('content', address.replace(/(\?v=.*)?$/, query))
    },
  }
  const answer = new HTMLRewriter()
    .on('[data-cv-version]', {
      element: (element) => void element.setInnerContent(latest.tag_name),
    })
    .on('[data-cv-date]', {
      element(element) {
        if (latest.published_at) element.setInnerContent(resumeDate(latest.published_at, locale))
      },
    })
    .on('[data-cv-preview]', {
      element(element) {
        element.setAttribute('src', `${locale === 'en' ? '/en' : ''}/cv.png${query}`)
        element.removeAttribute('srcset')
        element.removeAttribute('sizes')
      },
    })
    .on('meta[property="og:image"]', shareImage)
    .on('meta[name="twitter:image"]', shareImage)
    .transform(new Response(page.body, page))
  answer.headers.delete('etag')
  return answer
}
