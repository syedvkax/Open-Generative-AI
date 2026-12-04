import Link from 'next/link';
import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';
import { getSettings } from '@/lib/settings';
import { localizedMetadata } from '@/lib/i18n/seo';
import JsonLd from '@/components/site/JsonLd';
import { faqLd } from '@/lib/structuredData';
import {
  AFFILIATE_RATE, AFFILIATE_MONTHS, REF_COOKIE_DAYS, MIN_PAYOUT_USD,
} from '@/lib/referrals/rules';
import { getPlan } from '@/lib/billing/plans';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  return localizedMetadata({ path: '/affiliate', titleKey: 'meta.affiliate.t', descKey: 'meta.affiliate.d' });
}

function money(n, lang) {
  try {
    return new Intl.NumberFormat(lang, { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
  } catch {
    return `$${Math.round(n)}`;
  }
}

export default async function AffiliatePage() {
  const settings = await getSettings();
  const invite = { you: settings.friend_referrer_credits, them: settings.new_customer_bonus_credits };
  const creator = getPlan('creator');
  const example = 10 * (creator?.priceUsd || 29) * AFFILIATE_MONTHS * AFFILIATE_RATE;

  return (
    <SiteShell path="/affiliate">
      {({ t, lang }) => (
        <>
          <JsonLd data={faqLd([1, 2, 3].map((n) => [t(`aff.faq.q${n}`), t(`aff.faq.a${n}`)]))} />
          <section className={s.pageHero} style={{ paddingBottom: 24 }}>
            <div className={s.wrap} style={{ textAlign: 'center' }}>
              <h1 className={s.h2}>{t('aff.hero.title')}</h1>
              <p className={s.lead} style={{ maxWidth: 640, margin: '0 auto 26px' }}>{t('aff.hero.sub')}</p>
              <div className={s.heroCtas}>
                <Link href="/account/affiliate#apply" className={`${s.btn} ${s.btnPrimary} ${s.btnLg}`}>{t('aff.hero.cta')}</Link>
                <Link href="/account/affiliate#invite" className={`${s.btn} ${s.btnGhost} ${s.btnLg}`}>{t('aff.hero.cta2')}</Link>
              </div>
              <div className={s.keyGrid}>
                <div><div className={s.keyNum}>{Math.round(AFFILIATE_RATE * 100)}%</div><div className={s.keyLabel}>{t('aff.k.rate')}</div></div>
                <div><div className={s.keyNum}>{AFFILIATE_MONTHS}</div><div className={s.keyLabel}>{t('aff.k.months')}</div></div>
                <div><div className={s.keyNum}>{REF_COOKIE_DAYS}</div><div className={s.keyLabel}>{t('aff.k.cookie')}</div></div>
                <div><div className={s.keyNum}>${MIN_PAYOUT_USD}</div><div className={s.keyLabel}>{t('aff.k.min')}</div></div>
              </div>
            </div>
          </section>

          <section className={s.section}>
            <div className={s.wrap}>
              <div className={s.sectionHead}><h2 className={s.h2}>{t('aff.how.title')}</h2></div>
              <ol className={s.steps} style={{ listStyle: 'none', padding: 0 }}>
                {[1, 2, 3].map((n) => (
                  <li key={n} className={s.step}>
                    <span className={s.stepNum}>{n}</span>
                    <h3 className={s.stepTitle}>{t(`aff.how.${n}t`)}</h3>
                    <p className={s.stepText}>{t(`aff.how.${n}d`)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className={s.sectionTight}>
            <div className={`${s.wrap} ${s.twoCol}`}>
              <div className={s.panel}>
                <h2 className={s.panelTitle}>{t('aff.example.title')}</h2>
                <p className={s.keyNum} style={{ margin: '8px 0 10px' }}>{money(example, lang)}</p>
                <p className={s.panelSub} style={{ marginBottom: 0 }}>{t('aff.example.text', { amount: money(example, lang) })}</p>
              </div>
              <div className={s.panel}>
                <h2 className={s.panelTitle}>{t('aff.who.title')}</h2>
                <p className={s.panelSub} style={{ marginBottom: 0 }}>{t('aff.who.text')}</p>
              </div>
            </div>
          </section>

          <section className={s.sectionTight} id="friends">
            <div className={s.wrap}>
              <div className={s.cta} style={{ padding: '52px 28px' }}>
                <h2 className={s.ctaTitle} style={{ fontSize: 'clamp(26px, 3vw, 36px)' }}>{t('aff.friend.title')}</h2>
                <p className={s.lead} style={{ maxWidth: 620, margin: '0 auto 24px' }}>
                  {t('aff.friend.text', { you: invite.you, them: invite.them })}
                </p>
                <Link href="/account/affiliate#invite" className={`${s.btn} ${s.btnPrimary} ${s.btnLg}`}>{t('aff.hero.cta2')}</Link>
              </div>
            </div>
          </section>

          <section className={s.section}>
            <div className={s.wrap}>
              <div className={`${s.sectionHead} ${s.sectionHeadCenter}`}><h2 className={s.h2}>{t('faq.title')}</h2></div>
              <div className={s.faq}>
                {[1, 2, 3].map((n) => (
                  <details key={n} className={s.faqItem}>
                    <summary>{t(`aff.faq.q${n}`)}</summary>
                    <p>{t(`aff.faq.a${n}`)}</p>
                  </details>
                ))}
              </div>
              <div className={s.centerRow}>
                <Link href="/affiliate-terms" className={`${s.btn} ${s.btnGhost}`}>{t('aff.terms')}</Link>
              </div>
            </div>
          </section>
        </>
      )}
    </SiteShell>
  );
}
