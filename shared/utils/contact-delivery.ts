import type { ContactPayload } from './contact'

/** A message at its maximum length, escaped and wrapped in JSON, stays well under this size. */
export const CONTACT_MAX_BODY_BYTES = 16 * 1024

function sanitizeInline(value: string) {
  return value.replace(/[\r\n]+/g, ' ').trim()
}

function escapeTelegramHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function contactMessage(payload: ContactPayload) {
  return [
    '📩 · <b>New portfolio message</b>',
    '',
    `<b>Name</b>: ${escapeTelegramHtml(sanitizeInline(payload.name))}`,
    `<b>Email</b>: <code>${escapeTelegramHtml(sanitizeInline(payload.email))}</code>`,
    `<b>Subject</b>: ${escapeTelegramHtml(sanitizeInline(payload.subject))}`,
    '',
    '<b>Message</b>',
    escapeTelegramHtml(payload.message.trim()),
  ].join('\n')
}

/** Sends the message to Telegram, and says whether Telegram took it. */
export async function deliverContact(botToken: string, chatId: string, payload: ContactPayload) {
  try {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: contactMessage(payload),
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    const result = (await response.json()) as { ok?: boolean } | null
    return response.ok && Boolean(result?.ok)
  } catch {
    return false
  }
}
