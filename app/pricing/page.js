import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';
import { localizedMetadata } from '@/lib/i18n/seo';
import JsonLd from '@/components/site/JsonLd';
import { faqLd, softwareLd } from '@/lib/structuredData';
import PricingPlans from '@/components/site/PricingPlans';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  return localizedMetadata({ path: '/pricing', titleKey: 'meta.pricing.t', descKey: 'meta.pricing.d' });
}

export default function PricingPage() {
  return (
    <SiteShell path="/pricing">
      {({ t, lang }) => (
        <>
          <JsonLd data={[softwareLd(t('meta.pricing.d')), faqLd([1, 2, 3, 4].map((n) => [t(`faq.q${n}`), t(`faq.a${n}`)]))]} />
          <section className={s.pageHero}>
            <div className={s.wrap} style={{ textAlign: 'center' }}>
              <h1 className={s.h2}>{t('pricing.title')}</h1>
              <p className={s.lead}>{t('pricing.sub')}</p>
            </div>
          </section>
          <section style={{ paddingBottom: 40 }}>
            <div className={s.wrap}>
              <PricingPlans t={t} lang={lang} showTopups />
            </div>
          </section>
          <section className={s.section}>
            <div className={s.wrap}>
              <div className={`${s.sectionHead} ${s.sectionHeadCenter}`}>
                <h2 className={s.h2}>{t('faq.title')}</h2>
              </div>
              <div className={s.faq}>
                {[1, 2, 3, 4].map((n) => (
                  <details key={n} className={s.faqItem}>
                    <summary>{t(`faq.q${n}`)}</summary>
                    <p>{t(`faq.a${n}`)}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        </>
      )}
    </SiteShell>
  );
}
