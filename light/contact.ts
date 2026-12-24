import type { ContactErrorCode, ContactField } from '#shared/utils/contact'

/** Texts rendered by the contact page, in its language. */
export interface ContactFormTexts {
  validation: Record<ContactField, string>
  messages: Record<
    | 'successTitle'
    | 'successDescription'
    | 'errorTitle'
    | 'errorDescription'
    | 'rateLimited'
    | 'invalidPayload'
    | 'unavailable',
    string
  >
}

/** Same rules as the API, loaded when the visitor first touches a field. */
async function loadCheck(validation: ContactFormTexts['validation']) {
  const { createContactSchema, contactErrors } = await import('#shared/utils/contact')
  const schema = createContactSchema(validation)
  return (body: unknown) => contactErrors(schema, body)
}

export function startContactForm(form: HTMLFormElement): void {
  const { validation, messages } = JSON.parse(form.dataset.contact ?? '') as ContactFormTexts
  const outcome = form.querySelector<HTMLElement>('[data-outcome]')
  let check: ReturnType<typeof loadCheck> | undefined
  let tried = false
  let sending = false

  // Only a help: when it could not be loaded, the API checks the message.
  const load = () => {
    check ??= loadCheck(validation).catch(() => {
      check = undefined
      return () => ({})
    })
    return check
  }
  // The whole form is sent, hidden field included: the API uses it to spot bots.
  const body = () => Object.fromEntries(new FormData(form))

  function showError(field: HTMLInputElement | HTMLTextAreaElement, text?: string) {
    const id = `${field.name}-error`
    const shown = document.getElementById(id)
    if (!text) {
      shown?.remove()
      field.removeAttribute('aria-invalid')
      field.removeAttribute('aria-describedby')
      return
    }
    const line = shown ?? document.createElement('p')
    line.id = id
    line.className = 'mt-2 text-sm text-error'
    line.textContent = text
    if (!shown) field.parentElement?.after(line)
    field.setAttribute('aria-invalid', 'true')
    field.setAttribute('aria-describedby', id)
  }

  async function validate() {
    const errors = (await load())(body())
    const fields = [
      ...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>(
        'input[name],textarea[name]',
      ),
    ]
    for (const field of fields) showError(field, errors[field.name as ContactField])
    return fields.find((field) => field.name in errors)
  }

  function tell(failed: boolean, title = '', text = '') {
    if (!outcome) return
    outcome.classList.toggle('text-error', failed)
    outcome.classList.toggle('text-success', !failed)
    outcome.textContent = title && `${title}. ${text}`
    if (title) outcome.scrollIntoView({ block: 'nearest' })
  }

  form.noValidate = true
  form.addEventListener('focusin', load, { once: true })
  form.addEventListener('input', () => {
    if (tried) void validate()
  })
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (sending) return
    sending = true
    tried = true
    tell(false)
    const button = form.querySelector('[type="submit"]')
    button?.setAttribute('aria-disabled', 'true')
    try {
      const invalid = await validate()
      if (invalid) return invalid.focus()
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body()),
        signal: AbortSignal.timeout(20_000),
      })
      if (!response.ok) {
        const error = (await response.json().catch(() => null)) as {
          data?: { code?: ContactErrorCode }
        } | null
        return tell(true, messages.errorTitle, errorText(error?.data?.code))
      }
      tell(false, messages.successTitle, messages.successDescription)
      form.reset()
      tried = false
    } catch {
      tell(true, messages.errorTitle, messages.errorDescription)
    } finally {
      sending = false
      button?.removeAttribute('aria-disabled')
    }
  })

  function errorText(code?: ContactErrorCode) {
    if (code === 'RATE_LIMITED') return messages.rateLimited
    if (code === 'INVALID_PAYLOAD') return messages.invalidPayload
    if (code === 'SERVICE_UNAVAILABLE') return messages.unavailable
    return messages.errorDescription
  }
}
