'use server';

import { requireAdminAction, logAdmin } from '@/lib/admin';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendBatch, layout, textToHtml, unsubscribeUrl, unsubscribeApiUrl, emailConfigured } from '@/lib/email';
import { done } from '@/lib/adminActions';

const PAGE = '/admin/email';
const AUDIENCES = ['test', 'all_opted_in', 'paying', 'free'];

// Sends a campaign. "test" goes only to you. Others go to people who opted
// in to news, in batches of 100 (fine for a few thousand; bigger lists
// should move to a background job).
export async function sendCampaign(formData) {
  const { user } = await requireAdminAction(['owner']);
  const subject = String(formData.get('subject') || '').trim().slice(0, 150);
  const body = String(formData.get('body') || '').trim().slice(0, 20000);
  const audience = String(formData.get('audience') || 'test');
  if (!subject || !body || !AUDIENCES.includes(audience)) done(PAGE, 'Write a subject and a message, and pick who gets it.');
  if (!emailConfigured()) done(PAGE, 'Email is not set up yet: add RESEND_API_KEY and EMAIL_FROM in Vercel.');
  if (audience !== 'test' && formData.get('confirm') !== 'on') done(PAGE, 'Tick the box to confirm sending to real users.');

  const db = createAdminClient();
  let recipients;
  if (audience === 'test') {
    const { data } = await db.from('profiles').select('email, unsubscribe_token').ilike('email', user.email).maybeSingle();
    recipients = [{ email: user.email, unsubscribe_token: data?.unsubscribe_token || '00000000-0000-0000-0000-000000000000' }];
  } else {
    let query = db.from('profiles').select('email, unsubscribe_token').eq('marketing_opt_in', true).eq('status', 'active').not('email', 'is', null).limit(5000);
    if (audience === 'paying') query = query.neq('plan', 'free');
    if (audience === 'free') query = query.eq('plan', 'free');
    ({ data: recipients } = await query);
  }
  if (!recipients?.length) done(PAGE, 'Nobody matches that audience yet (people must tick "Send me news and offers").');

  const { data: campaign } = await db.from('email_campaigns').insert({ subject, body, audience, status: 'sending', created_by: user.email }).select('id').single();
  const bodyHtml = textToHtml(body);
  let sent = 0;
  let failure = null;
  for (let i = 0; i < recipients.length; i += 100) {
    const batch = recipients.slice(i, i + 100).map((r) => ({
      to: r.email,
      subject,
      text: `${body}\n\nUnsubscribe: ${unsubscribeUrl(r.unsubscribe_token)}`,
      html: layout({ bodyHtml, unsubscribeUrl: unsubscribeUrl(r.unsubscribe_token) }),
      unsubscribe: unsubscribeApiUrl(r.unsubscribe_token),
    }));
    const result = await sendBatch(batch);
    if (!result.ok) { failure = result.error; break; }
    sent += batch.length;
  }
  await db.from('email_campaigns').update({ status: failure ? 'failed' : 'sent', sent_count: sent, error: failure, sent_at: new Date().toISOString() }).eq('id', campaign.id);
  await logAdmin(user.email, 'email.send', subject, { audience, sent, failure });
  done(PAGE, failure ? `Stopped after ${sent} emails: ${failure}` : `Sent to ${sent} ${sent === 1 ? 'person' : 'people'}.`);
}
