import type { ContactErrorCode } from '#shared/utils/contact'
import { acceptsPlainForm, parseContactBody } from '#shared/utils/contact'
import { CONTACT_MAX_BODY_BYTES, deliverContact } from '#shared/utils/contact-delivery'
import { allowContactRequest } from '../utils/contact-rate-limit'

function fail(statusCode: number, code: ContactErrorCode): never {
  throw createError({ statusCode, statusMessage: code, data: { code } })
}

export default defineEventHandler(async (event) => {
  // Cloudflare sets CF-Connecting-IP; X-Forwarded-For can be written by the client and would let
  // anyone pick a new rate-limit key on each request.
  const ip = getRequestHeader(event, 'cf-connecting-ip') ?? getRequestIP(event) ?? 'unknown'
  if (!allowContactRequest(ip)) fail(429, 'RATE_LIMITED')

  if (Number(getRequestHeader(event, 'content-length') ?? 0) > CONTACT_MAX_BODY_BYTES) {
    fail(413, 'INVALID_PAYLOAD')
  }
  const raw = await readRawBody(event)
  if (raw && raw.length > CONTACT_MAX_BODY_BYTES) fail(413, 'INVALID_PAYLOAD')
  // The browser sends the form itself when the script of the page did not run.
  const plain = /^application\/x-www-form-urlencoded/.test(getHeader(event, 'content-type') ?? '')
  let body: unknown
  try {
    body = plain ? Object.fromEntries(new URLSearchParams(raw)) : JSON.parse(raw ?? '')
  } catch {
    fail(400, 'INVALID_PAYLOAD')
  }
  const accept = () =>
    plain
      ? sendRedirect(event, `${getQuery(event).lang === 'en' ? '/en' : ''}/contact?sent`, 303)
      : { ok: true as const }

  const { payload, isBot } = parseContactBody(body)
  // Bots get the same answer as a delivered message, so they learn nothing.
  if (isBot) return accept()
  if (!payload) fail(400, 'INVALID_PAYLOAD')
  if (plain && !acceptsPlainForm(payload, getRequestHeader(event, 'sec-fetch-site'))) {
    fail(400, 'INVALID_PAYLOAD')
  }

  const config = useRuntimeConfig(event)
  if (!config.telegramBotToken || !config.telegramChatId) {
    fail(503, 'SERVICE_UNAVAILABLE')
  }

  const { telegramBotToken, telegramChatId } = config
  if (!(await deliverContact(telegramBotToken, telegramChatId, payload)))
    fail(502, 'DELIVERY_FAILED')

  return accept()
})
