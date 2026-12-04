import Link from 'next/link';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';
import { getSettings } from '@/lib/settings';
import { getCurrentUser } from '@/lib/supabase/server';
import { getOrCreateFriendCode, getFriendStats, getAffiliateDashboard } from '@/lib/referrals';
import { CopyLink, ApplyForm, PayoutForm } from './forms';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Referrals and affiliate program' };

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

const TAX_LABEL = { w9: 'W-9', w8ben: 'W-8BEN' };
const METHOD_LABEL = { paypal: 'PayPal', wise: 'Wise' };

const ERROR_KEYS = ['fields', 'terms', 'code_format', 'code_reserved', 'code_taken', 'exists', 'server'];

function usd(n, lang) {
  try {
    return new Intl.NumberFormat(lang, { style: 'currency', currency: 'USD' }).format(Number(n || 0));
  } catch {
    return `$${Number(n || 0).toFixed(2)}`;
  }
}

function statusOf(row) {
  if (row.status === 'paid') return 'paid';
  if (row.status === 'void') return 'void';
  return new Date(row.available_at) <= new Date() ? 'ready' : 'held';
}

export default async function AffiliateAccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/account/affiliate');

  const [origin, friendCode, friendStats, dash] = await Promise.all([
    siteOrigin(),
    getOrCreateFriendCode(user.id),
    getFriendStats(user.id),
    getAffiliateDashboard(user.id),
  ]);
  const affiliate = dash.affiliate;
  const settings = await getSettings();
  const invite = { you: settings.friend_referrer_credits, them: settings.new_customer_bonus_credits };

  return (
    <SiteShell path="/account/affiliate">
      {({ t, lang }) => {
        const L = {
          name: t('form.name'), country: t('form.country'), channels: t('form.channels'), audience: t('form.audience'),
          plan: t('form.plan'), code: t('form.code'), codeHelp: t('form.codeHelp'), payout: t('form.payout'),
          payoutEmail: t('form.payoutEmail'), agree: t('form.agree'), terms: t('aff.terms'), submit: t('form.submit'),
          save: t('form.save'), saved: t('form.saved'), sending: t('form.sending'),
          errors: Object.fromEntries(ERROR_KEYS.map((k) => [k, t(`err.${k}`)])),
        };
        const pillClass = { ready: s.pillReady, paid: s.pillPaid };

        return (
          <div className={s.wrap}>
            <div className={s.accountWrap}>
              <section className={s.pageHero} style={{ paddingBottom: 28 }}>
                <Link href="/account" className={s.navLink} style={{ paddingInline: 0 }}><span className={s.backArrow}>←</span> {t('nav.account')}</Link>
                <h1 className={s.h2} style={{ marginTop: 10 }}>{t('acc.title')}</h1>
              </section>

              <div className={s.panel} id="invite">
                <h2 className={s.panelTitle}>{t('acc.friend.title')}</h2>
                <p className={s.panelSub}>{t('acc.friend.sub', { you: invite.you, them: invite.them })}</p>
                <CopyLink url={`${origin}/?ref=${friendCode}`} copyLabel={t('acc.copy')} copiedLabel={t('acc.copied')} label="invite" />
                <div className={s.miniStats}>
                  <div className={s.miniStat}><strong>{friendStats.joined}</strong><span>{t('acc.friend.joined')}</span></div>
                  <div className={s.miniStat}><strong>{friendStats.rewarded}</strong><span>{t('acc.friend.rewarded')}</span></div>
                </div>
              </div>

              {!affiliate && (
                <div className={s.panel} id="apply">
                  <h2 className={s.panelTitle}>{t('acc.apply.title')}</h2>
                  <p className={s.panelSub}>{t('acc.apply.sub')} <Link href="/affiliate" style={{ color: '#22d3ee' }}>{t('footer.affiliate')}</Link></p>
                  <ApplyForm L={L} origin={origin} />
                </div>
              )}

              {affiliate && affiliate.status !== 'approved' && (
                <div className={s.panel} id="apply">
                  <h2 className={s.panelTitle}>{t('footer.affiliate')}</h2>
                  <p className={`${s.notice} ${affiliate.status === 'pending' ? '' : s.noticeWarn}`}>{t(`status.${affiliate.status}`)}</p>
                </div>
              )}

              {affiliate?.status === 'approved' && (
                <>
                  <div className={s.panel} id="apply">
                    <h2 className={s.panelTitle}>{t('dash.link')}</h2>
                    <p className={s.panelSub}>{t('dash.rate', { rate: Math.round(Number(affiliate.rate) * 100), months: affiliate.months })}</p>
                    <CopyLink url={`${origin}/?ref=${affiliate.code}`} copyLabel={t('acc.copy')} copiedLabel={t('acc.copied')} label="affiliate" />
                  </div>

                  <div className={`${s.stats} ${s.stats5}`} style={{ marginTop: 18 }}>
                    <div className={s.stat}><div className={s.statNum} style={{ fontSize: 30 }}>{dash.signups}</div><div className={s.statLabel}>{t('dash.signups')}</div></div>
                    <div className={s.stat}><div className={s.statNum} style={{ fontSize: 30 }}>{dash.customers}</div><div className={s.statLabel}>{t('dash.customers')}</div></div>
                    <div className={s.stat}><div className={s.statNum} style={{ fontSize: 30 }}>{usd(dash.totals.pending, lang)}</div><div className={s.statLabel}>{t('dash.held')}</div></div>
                    <div className={s.stat}><div className={s.statNum} style={{ fontSize: 30 }}>{usd(dash.totals.available, lang)}</div><div className={s.statLabel}>{t('dash.ready')}</div></div>
                    <div className={s.stat}><div className={s.statNum} style={{ fontSize: 30 }}>{usd(dash.totals.paid, lang)}</div><div className={s.statLabel}>{t('dash.paid')}</div></div>
                  </div>

                  <div className={s.twoCol} style={{ marginTop: 18 }}>
                    <div className={s.panel}>
                      <h2 className={s.panelTitle}>{t('dash.payoutTitle')}</h2>
                      <PayoutForm L={L} method={affiliate.payout_method} email={affiliate.payout_email} />
                    </div>
                    <div className={s.panel}>
                      <h2 className={s.panelTitle}>{t('dash.taxTitle')}</h2>
                      <p className={s.panelSub}>{t('dash.taxText')}</p>
                      <span className={`${s.pill} ${affiliate.tax_form !== 'none' ? s.pillPaid : ''}`}>
                        {affiliate.tax_form !== 'none' ? `${t('dash.taxOk')} (${TAX_LABEL[affiliate.tax_form] || affiliate.tax_form})` : t('dash.taxMissing')}
                      </span>
                    </div>
                  </div>

                  <div className={s.panel} style={{ marginTop: 18 }}>
                    <h2 className={s.panelTitle}>{t('dash.history')}</h2>
                    {dash.commissions.length === 0 ? (
                      <p className={s.panelSub} style={{ marginBottom: 0 }}>{t('dash.empty')}</p>
                    ) : (
                      <div style={{ overflowX: 'auto' }}>
                        <table className={s.dataTable}>
                          <thead><tr><th>{t('dash.date')}</th><th className={s.num}>{t('dash.sale')}</th><th className={s.num}>{t('dash.commission')}</th><th>{t('dash.status')}</th></tr></thead>
                          <tbody>
                            {dash.commissions.map((row, i) => {
                              const st = statusOf(row);
                              return (
                                <tr key={i}>
                                  <td>{new Date(row.created_at).toLocaleDateString(lang)}</td>
                                  <td className={s.num}>{usd(row.amount_usd, lang)}</td>
                                  <td className={s.num}>{usd(row.commission_usd, lang)}</td>
                                  <td><span className={`${s.pill} ${pillClass[st] || ''}`}>{t(`dash.s.${st}`)}</span></td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {dash.payouts.length > 0 && (
                    <div className={s.panel} style={{ marginTop: 18 }}>
                      <h2 className={s.panelTitle}>{t('dash.payouts')}</h2>
                      <table className={s.dataTable}>
                        <thead><tr><th>{t('dash.date')}</th><th>{t('dash.method')}</th><th className={s.num}>{t('dash.amount')}</th></tr></thead>
                        <tbody>
                          {dash.payouts.map((p, i) => (
                            <tr key={i}>
                              <td>{new Date(p.paid_at).toLocaleDateString(lang)}</td>
                              <td>{METHOD_LABEL[p.method] || p.method}</td>
                              <td className={s.num}>{usd(p.amount_usd, lang)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        );
      }}
    </SiteShell>
  );
}
