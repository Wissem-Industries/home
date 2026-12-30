// The contact form, with the same rules as the server (server/api/contact.post.ts).
import { acceptsPlainForm, type ContactErrorCode, parseContactBody } from '../shared/utils/contact'
import { CONTACT_MAX_BODY_BYTES, deliverContact } from '../shared/utils/contact-delivery'
import { readLimited } from './analytics'
import { type Env, json, redirect } from './answers'

export interface ContactEnv extends Env {
  CONTACT_LIMIT: RateLimit
  NUXT_TELEGRAM_BOT_TOKEN?: string
  NUXT_TELEGRAM_CHAT_ID?: string
}

const fail = (status: number, code: ContactErrorCode) => json({ data: { code } }, status)

export async function receiveContact(request: Request, env: ContactEnv): Promise<Response> {
  const key = request.headers.get('cf-connecting-ip') ?? 'unknown'
  if (!(await env.CONTACT_LIMIT.limit({ key })).success) return fail(429, 'RATE_LIMITED')

  const raw = await readLimited(request, CONTACT_MAX_BODY_BYTES)
  if (!raw) return fail(413, 'INVALID_PAYLOAD')
  const text = new TextDecoder().decode(raw)
  // The browser sends the form itself when the script of the page did not run.
  const plain = request.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')
  let body: unknown
  try {
    body = plain ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text)
  } catch {
    return fail(400, 'INVALID_PAYLOAD')
  }
  const english = new URL(request.url).searchParams.get('lang') === 'en'
  const accept = () =>
    plain ? redirect(`${english ? '/en' : ''}/contact/sent`, 303) : json({ ok: true })

  const { payload, isBot } = parseContactBody(body)
  // Bots get the same answer as a delivered message, so they learn nothing.
  if (isBot) return accept()
  if (!payload) return fail(400, 'INVALID_PAYLOAD')
  if (plain && !acceptsPlainForm(payload, request.headers.get('sec-fetch-site'))) {
    return fail(400, 'INVALID_PAYLOAD')
  }

  const { NUXT_TELEGRAM_BOT_TOKEN: token, NUXT_TELEGRAM_CHAT_ID: chat } = env
  if (!token || !chat) return fail(503, 'SERVICE_UNAVAILABLE')
  return (await deliverContact(token, chat, payload)) ? accept() : fail(502, 'DELIVERY_FAILED')
}
