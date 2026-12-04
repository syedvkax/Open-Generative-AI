import 'server-only';
import { SITE_URL, SITE_NAME } from '@/lib/site';
import { createAdminClient } from '@/lib/supabase/admin';

// Email sending through Resend (resend.com). Needs RESEND_API_KEY and
// EMAIL_FROM (e.g. "ThirdIdea <hello@thirdidea.ai>") in Vercel. Without a
// key nothing is sent and callers are told so.

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

const escape = (text) => String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Plain text with blank-line paragraphs, **bold** and links → simple HTML.
export function textToHtml(text) {
  return String(text || '')
    .split(/\n{2,}/)
    .map((para) => `<p style="margin:0 0 16px">${escape(para)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/(https:\/\/[^\s<]+)/g, '<a href="$1" style="color:#7c5cff">$1</a>')
      .replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function layout({ bodyHtml, unsubscribeUrl }) {
  const address = escape(process.env.EMAIL_POSTAL_ADDRESS || 'Wyoming, USA');
  return `<!doctype html><html><body style="margin:0;background:#f4f5fa;font-family:Arial,Helvetica,sans-serif;color:#1b1d2a">
<div style="max-width:560px;margin:0 auto;padding:32px 20px">
  <div style="font-size:20px;font-weight:bold;margin-bottom:20px"><span style="display:inline-block;width:22px;height:22px;border-radius:6px;background:linear-gradient(135deg,#7c5cff,#22d3ee);vertical-align:-4px;margin-right:8px"></span>${SITE_NAME}</div>
  <div style="background:#fff;border-radius:14px;padding:28px;font-size:15px;line-height:1.6">${bodyHtml}</div>
  <p style="font-size:12px;color:#7a7f99;margin-top:20px;line-height:1.5">${SITE_NAME} · ${address}<br>
  ${unsubscribeUrl ? `You get this because you chose to receive news from ${SITE_NAME}. <a href="${unsubscribeUrl}" style="color:#7a7f99">Unsubscribe</a>.` : `This is a service email about your ${SITE_NAME} account.`}</p>
</div></body></html>`;
}

export function unsubscribeUrl(token) {
  return `${SITE_URL}/unsubscribe?t=${encodeURIComponent(token)}`;
}

// For the List-Unsubscribe header (mail apps POST to it).
export function unsubscribeApiUrl(token) {
  return `${SITE_URL}/api/unsubscribe?t=${encodeURIComponent(token)}`;
}

// Sends up to 100 emails in one request. Each item: { to, subject, html, text, unsubscribe? }
export async function sendBatch(items) {
  if (!emailConfigured()) return { ok: false, error: 'Email is not set up yet (RESEND_API_KEY and EMAIL_FROM).' };
  const payload = items.map((item) => ({
    from: process.env.EMAIL_FROM,
    to: [item.to],
    subject: item.subject,
    html: item.html,
    text: item.text,
    ...(item.unsubscribe ? { headers: { 'List-Unsubscribe': `<${item.unsubscribe}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}),
  }));
  const response = await fetch('https://api.resend.com/emails/batch', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) return { ok: false, error: `Resend said ${response.status}: ${(await response.text()).slice(0, 200)}` };
  return { ok: true };
}

// Welcome email after the first sign-in. Sent once.
export async function sendWelcomeEmail(userId, email) {
  if (!emailConfigured() || !email) return;
  const db = createAdminClient();
  const { data: claimed } = await db.from('profiles')
    .update({ welcome_sent_at: new Date().toISOString() })
    .eq('id', userId).is('welcome_sent_at', null)
    .select('id, credits').maybeSingle();
  if (!claimed) return;
  const text = `Welcome to ${SITE_NAME}!

You have ${claimed.credits} free credits to try 600+ AI models for images, video, voice and ads.

Three ideas to start:
1. Make a product photo into an ad image in the Image Studio.
2. Turn a photo into a short video in the Video Studio.
3. Give a voice to a face with Lip Sync.

Open your studio: ${SITE_URL}/studio

Questions? Just reply to this email.`;
  await sendBatch([{ to: email, subject: `Welcome to ${SITE_NAME}: your free credits are ready`, html: layout({ bodyHtml: textToHtml(text) }), text }]);
}
