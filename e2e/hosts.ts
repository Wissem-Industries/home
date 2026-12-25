const onCloudflare = process.env.WSM_TARGET === 'cloudflare'

/** Where the tests open ui.wissem.pro (playwright.config.ts). */
export const UI_HOST = onCloudflare ? 'http://ui.localhost:4174' : 'http://ui.localhost:4173'
/** The address its pages give: the files of Cloudflare already hold the public one. */
export const UI_ADDRESS = onCloudflare ? 'https://ui.wissem.pro' : UI_HOST
/** Where a form sent without its script comes back. */
export const SENT_PAGE = onCloudflare ? '/contact/sent' : '/contact?sent'
