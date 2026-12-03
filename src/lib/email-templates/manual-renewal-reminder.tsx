import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { CustomerFooter } from './customer-footer'

interface Props {
  name?: string
  orderRef?: string
  packageName?: string
  price?: string
  replyEmail?: string
  cancelUrl?: string
}

const ManualRenewalReminderEmail = ({ name, orderRef, packageName, price, cancelUrl, replyEmail = 'support@bmsupport.uk' }: Props) => {
  const subject = encodeURIComponent(`Not renewing – please cancel ${orderRef ?? 'my order'}`)
  const body = encodeURIComponent(`Hi BM Support,\n\nI am not interested in renewing. Please cancel my order ${orderRef ?? ''}.\n\nThanks${name ? `,\n${name}` : ''}`)
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>Reminder: your BM Support renewal is waiting</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>Your renewal is waiting</Heading>
          <Text style={text}>{name ? `Hi ${name},` : 'Hi there,'}</Text>
          <Text style={text}>
            This is a friendly reminder that your BM Support renewal order is still waiting for payment.
          </Text>
          <Section style={card}>
            {orderRef ? <Text style={row}><strong>Order:</strong> {orderRef}</Text> : null}
            {packageName ? <Text style={row}><strong>Package:</strong> {packageName}</Text> : null}
            {price ? <Text style={row}><strong>Price:</strong> {price}</Text> : null}
          </Section>
          <Text style={text}>
            If you'd like to carry on, just reply to this email or contact us and we'll get you renewed.
          </Text>
          <Text style={text}>
            {cancelUrl ? 'Not interested in renewing? Press the button below, then confirm to close your pending order. Your current subscription stays unchanged.' : 'Not interested in renewing? Reply to let us know.'}
          </Text>
          <Section style={{ textAlign: 'center' as const, margin: '24px 0' }}>
            <Button href={cancelUrl ?? `mailto:${replyEmail}?subject=${subject}&body=${body}`} style={btn}>
              I'm not renewing – cancel my order
            </Button>
          </Section>
          <Text style={text}>Thank you,<br />BM Support</Text>
          <CustomerFooter />
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: ManualRenewalReminderEmail,
  subject: (d: Record<string, any>) => `Reminder: your BM Support renewal${d?.orderRef ? ` (${d.orderRef})` : ''}`,
  displayName: 'Manual renewal reminder',
  previewData: { name: 'Alex', orderRef: 'MANUAL-595281', packageName: 'BM Support Digital Service 12 Month Package', price: '£65.00' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px', maxWidth: '560px', margin: '0 auto' }
const h1 = { fontSize: '20px', fontWeight: 'bold' as const, color: '#0d0d0d', margin: '0 0 16px' }
const text = { fontSize: '14px', color: '#444', lineHeight: '1.6', margin: '0 0 12px' }
const row = { fontSize: '14px', color: '#222', margin: '0 0 6px' }
const card = { background: '#f6f6f8', borderRadius: '8px', padding: '14px 18px', margin: '12px 0' }
const btn = { background: '#b91c1c', color: '#ffffff', padding: '12px 20px', borderRadius: '8px', textDecoration: 'none', fontSize: '14px', fontWeight: 'bold' as const }
