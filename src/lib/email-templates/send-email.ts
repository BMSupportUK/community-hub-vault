import * as React from 'react'
import { render } from '@react-email/render'
import { EmailAPIError, sendLovableEmail } from '@lovable.dev/email-js'
import { TEMPLATES } from './registry'

// Server-only: reads LOVABLE_API_KEY. Never import from client components.

// Configuration baked in at scaffold time
const SITE_NAME = "BM Support"
// SENDER_DOMAIN is the verified sender subdomain FQDN (e.g., "notify.example.com").
// It MUST match the subdomain delegated to Lovable's nameservers. NEVER use the root domain.
const SENDER_DOMAIN = "notify.bmsupport.uk"
// FROM_DOMAIN is the domain shown in the From: header (e.g., "example.com").
// Can be the root domain when display_from_root is enabled — this is cosmetic only.
const FROM_DOMAIN = "bmsupport.uk"

export type SendTemplateEmailResult =
  | { sent: true }
  | { sent: false; reason: 'recipient_suppressed' }

export interface SendTemplateEmailOptions {
  templateData?: Record<string, any>
  /** Dedupes retries of the same logical send; defaults to a random UUID (no dedupe). */
  idempotencyKey?: string
  replyTo?: string
}

/**
 * Renders a registered template and sends it through Lovable's managed email
 * API. Suppression, retries, and rate limits are enforced by Lovable
 * server-side. A suppressed recipient is an expected outcome
 * ({ sent: false }); any other failure throws — EmailAPIError exposes
 * .code and .status for branching.
 */
export async function sendTemplateEmail(
  templateName: string,
  to: string,
  options: SendTemplateEmailOptions = {}
): Promise<SendTemplateEmailResult> {
  const apiKey = process.env['LOVABLE_API_KEY']
  if (!apiKey) {
    throw new Error('LOVABLE_API_KEY is not configured')
  }

  const template = TEMPLATES[templateName]
  if (!template) {
    throw new Error(
      `Template '${templateName}' not found. Available: ${Object.keys(TEMPLATES).join(', ')}`
    )
  }

  // Template-level `to` takes precedence — notification templates always
  // send to their fixed address.
  const recipient = template.to || to
  if (!recipient) {
    throw new Error('Recipient is required (the template defines no fixed recipient)')
  }

  const templateData = { ...options.templateData }
  if (templateName === 'manual-renewal-reminder') {
    const { renewalCancelUrl } = await import('@/lib/renewal-cancel-token.server')
    templateData.cancelUrl = await renewalCancelUrl(templateData.orderRef, recipient, apiKey)
  }
  const element = React.createElement(template.component, templateData)
  let html = await render(element)
  let text = await render(element, { plainText: true })
  let subject =
    typeof template.subject === 'function'
      ? template.subject(templateData)
      : template.subject

  // Admin-editable wording (admin dashboard -> Automated messages & emails).
  try {
    const { getEmailOverride, fillPlaceholders, renderOverrideEmail, looksLikeHtml } = await import(
      '@/lib/automated-messages.server'
    )
    const stringData: Record<string, string> = {}
    for (const [k, v] of Object.entries(templateData)) stringData[k] = v == null ? '' : String(v)
    const override = await getEmailOverride(templateName)
    if (override.subject) subject = fillPlaceholders(override.subject, stringData)
    if (override.body && templateName !== 'manual-renewal-reminder') {
      const rendered = renderOverrideEmail(fillPlaceholders(override.body, looksLikeHtml(override.body) ? escapeHtmlValues(stringData) : stripTags(stringData)))
      html = rendered.html
      text = rendered.text
    }
  } catch {
    /* fall back to the designed template */
  }

  try {
    await sendLovableEmail(
      {
        to: recipient,
        from: `${SITE_NAME} <noreply@${FROM_DOMAIN}>`,
        sender_domain: SENDER_DOMAIN,
        subject,
        html,
        text,
        purpose: 'transactional',
        label: templateName,
        idempotency_key: options.idempotencyKey || crypto.randomUUID(),
        reply_to: options.replyTo ?? (templateName === 'manual-renewal-reminder' ? 'support@bmsupport.uk' : undefined),
      },
      { apiKey, sendUrl: process.env['LOVABLE_SEND_URL'] }
    )
  } catch (error) {
    if (error instanceof EmailAPIError && error.code === 'recipient_suppressed') {
      return { sent: false, reason: 'recipient_suppressed' }
    }
    throw error
  }

  return { sent: true }
}


/** Values typed by visitors must never become live formatting in an email body. */
function escapeHtmlValues(values: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(values)) {
    out[k] = v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }
  return out
}

/** Plain-text bodies are escaped later; just stop values from switching the body into HTML. */
function stripTags(values: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(values)) out[k] = v.replace(/</g, '‹').replace(/>/g, '›')
  return out
}
