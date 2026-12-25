// Script of the pages of www.wissem.pro, which are served without Vue: the behaviours of
// Wissem UI, the contact form and the visit counter.
import { startLight } from '@wissem-industries/ui/app/light'
import { startContactForm } from './contact'
import { rememberLanguage } from './language'

startLight()
rememberLanguage()

const form = document.querySelector<HTMLFormElement>('form[data-contact]')
if (form) startContactForm(form)

const { statsDomain } = document.documentElement.dataset
if (statsDomain) {
  const count = async () => {
    const { init } = await import('@plausible-analytics/tracker')
    init({
      domain: statsDomain,
      endpoint: '/_w/api/event',
      outboundLinks: true,
      formSubmissions: true,
      // Counted by the server route itself (server/utils/resume.ts).
      fileDownloads: false,
    })
  }
  // A page prepared on hover counts once it is shown.
  if ((document as Document & { prerendering?: boolean }).prerendering) {
    document.addEventListener('prerenderingchange', count, { once: true })
  } else void count()
}
