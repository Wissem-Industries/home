// Sites written by build.mjs. `dynamic`: addresses answered by a program, never by a file.
// `env`: public settings of the server in production, which end up in the pages.
// `alias`: a page kept under another address. `copies`: the same for a file.
import { SITE_ROUTES, toLocalizedPath } from '../shared/utils/site.ts'

const RESUMES = ['/cv.pdf', '/cv.png', '/cv-social.png'].flatMap((path) => [path, `/en${path}`])
const paths = SITE_ROUTES.map(({ path }) => path)

export const SITES = {
  env: {
    NUXT_PUBLIC_PLAUSIBLE_DOMAIN: 'wissem.pro',
    NUXT_PUBLIC_PLAUSIBLE_API_HOST: 'https://analytics.wissem.pro',
  },
  dynamic: new Set(['/api/contact', ...RESUMES]),
  list: [
    {
      name: 'home',
      config: 'www.jsonc',
      host: 'www.wissem.pro',
      pages: ['fr', 'en'].flatMap((language) =>
        paths.map((path) => toLocalizedPath(path, language)),
      ),
      files: ['/health', '/robots.txt', '/sitemap.xml'],
      notFound: { '': 'fr', '/en': 'en' },
      // Where a form sent without its script comes back (contact.ts).
      alias: { '/contact/sent': '/contact?sent', '/en/contact/sent': '/en/contact?sent' },
      // The resume of the day of the build, for a day when its storage does not answer (resume.ts).
      copies: {
        '/_cv/release.json': '/api/cv',
        ...Object.fromEntries(RESUMES.map((path) => [`/_cv${path}`, path])),
      },
      // Asked by compare.mjs on top of the pages and the files.
      compare: [
        ...RESUMES,
        ...['/api/cv', '/unknown', '/en/unknown', '/projects/', '/Projects', '/en/', '/cv/'],
        ...['/ui', '/en/ui', '/UI/', '/ui?a=b', '/projects/?a=b'],
      ],
      visitors: ['/', '/en', '/unknown'],
      // Pages whose text depends on the host (shared/content/hosting.ts).
      wording: ['/legal', '/privacy', '/en/legal', '/en/privacy'],
    },
    {
      name: 'ui',
      config: 'ui.jsonc',
      host: 'ui.wissem.pro',
      pages: ['/', '/en'],
      files: ['/health', '/robots.txt', '/sitemap.xml'],
      notFound: { '': 'fr', '/en': 'en' },
      compare: ['/projects', '/en/cv', '/projects/', '/ui', '/en/ui', '/en/', '/unknown', '/en/x'],
      visitors: ['/', '/en', '/unknown'],
    },
  ],
}
