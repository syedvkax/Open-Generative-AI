import Link from 'next/link';
import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';
import HeroNetwork from '@/components/site/HeroNetwork';
import ModelCard from '@/components/site/ModelCard';
import ModelArt from '@/components/site/ModelArt';
import PricingPlans from '@/components/site/PricingPlans';
import Icon from '@/components/site/Icons';
import { getCatalog, getFeaturedModels, CATEGORIES, HERO_NAMES } from '@/lib/catalog';
import { LANGS } from '@/lib/i18n/site';

export const dynamic = 'force-dynamic';

const STUDIOS = [
  { id: 'image', key: 'st.image', icon: 'image', art: 'text-to-image', cats: ['text-to-image', 'image-editing'] },
  { id: 'video', key: 'st.video', icon: 'video', art: 'text-to-video', cats: ['text-to-video', 'image-to-video', 'video-to-video'] },
  { id: 'audio', key: 'st.audio', icon: 'audio', art: 'audio', cats: ['audio'] },
  { id: 'lipsync', key: 'st.lipsync', icon: 'lips', art: 'lip-sync', cats: ['lip-sync'] },
  { id: 'cinema', key: 'st.cinema', icon: 'film', art: 'image-to-video', cats: [] },
  { id: 'marketing', key: 'st.marketing', icon: 'megaphone', art: 'text-to-image', cats: [] },
  { id: 'clipping', key: 'st.clipping', icon: 'scissors', art: 'video-to-video', cats: [] },
  { id: 'layers', key: 'st.layers', icon: 'layers', art: 'image-editing', cats: [] },
];

const AUDIENCES = [
  { key: 'shop', icon: 'shop' },
  { key: 'creator', icon: 'phone' },
  { key: 'youtube', icon: 'play' },
  { key: 'agency', icon: 'briefcase' },
];

function roundedTotal(n) {
  return n >= 100 ? `${Math.floor(n / 50) * 50}+` : String(n);
}

export default function HomePage() {
  const catalog = getCatalog();
  const featured = getFeaturedModels(12);
  const labs = catalog.providers.filter((p) => p !== 'ThirdIdea');
  const catLabel = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.key]));

  return (
    <SiteShell path="/">
      {({ t, lang }) => (
        <>
          <HeroNetwork t={t} imageNames={HERO_NAMES.image} videoNames={HERO_NAMES.video} />

          <section className={s.labs}>
            <p className={s.labsTitle}>{t('labs.title')}</p>
            <div className={s.labsViewport}>
              <div className={s.labsTrack}>
                {[...labs, ...labs].map((name, i) => (
                  <span key={`${name}-${i}`} className={s.labName} aria-hidden={i >= labs.length || undefined}>{name}</span>
                ))}
              </div>
            </div>
          </section>

          <section className={s.sectionTight}>
            <div className={s.wrap}>
              <div className={s.stats}>
                <div className={s.stat}><div className={s.statNum}>{roundedTotal(catalog.total)}</div><div className={s.statLabel}>{t('stats.models')}</div></div>
                <div className={s.stat}><div className={s.statNum}>{STUDIOS.length}</div><div className={s.statLabel}>{t('stats.studios')}</div></div>
                <div className={s.stat}><div className={s.statNum}>{LANGS.length}</div><div className={s.statLabel}>{t('stats.languages')}</div></div>
                <div className={s.stat}><div className={s.statNum}>100%</div><div className={s.statLabel}>{t('stats.refund')}</div></div>
              </div>
            </div>
          </section>

          <section className={s.section} id="models">
            <div className={s.wrap}>
              <div className={s.sectionHead}>
                <h2 className={s.h2}>{t('explore.title')}</h2>
                <p className={s.lead}>{t('explore.sub')}</p>
              </div>
              <div className={s.catRow}>
                <Link href="/explore" className={`${s.catChip} ${s.catChipActive}`}>
                  {t('explore.all')}<span className={s.catCount}>{catalog.total}</span>
                </Link>
                {CATEGORIES.map((c) => (
                  <Link key={c.id} href={`/explore?cat=${c.id}`} className={s.catChip}>
                    {t(c.key)}<span className={s.catCount}>{catalog.counts[c.id]}</span>
                  </Link>
                ))}
              </div>
              <div className={s.modelGrid}>
                {featured.map((m) => (
                  <ModelCard key={`${m.category}-${m.id}`} model={m} categoryLabel={t(catLabel[m.category])} openLabel={t('explore.try')} />
                ))}
              </div>
              <div className={s.centerRow}>
                <Link href="/explore" className={`${s.btn} ${s.btnGhost} ${s.btnLg}`}>{t('explore.viewAll')}</Link>
              </div>
            </div>
          </section>

          <div className={s.divider} />

          <section className={s.section} id="studios">
            <div className={s.wrap}>
              <div className={s.sectionHead}>
                <h2 className={s.h2}>{t('studios.title')}</h2>
                <p className={s.lead}>{t('studios.sub')}</p>
              </div>
              <div className={s.studioGrid}>
                {STUDIOS.map((st) => {
                  const count = st.cats.reduce((sum, c) => sum + (catalog.counts[c] || 0), 0);
                  return (
                    <Link key={st.id} href={`/studio/${st.id}`} className={s.studioCard}>
                      <div className={s.studioArt}><ModelArt name={`studio-${st.id}`} category={st.art} seedExtra="studio" /></div>
                      <span className={s.studioIcon}><Icon name={st.icon} size={20} /></span>
                      <span className={s.studioName}>{t(st.key)}</span>
                      {count > 0 && <span className={s.studioMeta}>{count} {t('stats.models')}</span>}
                    </Link>
                  );
                })}
              </div>
            </div>
          </section>

          <section className={s.section}>
            <div className={s.wrap}>
              <div className={`${s.sectionHead} ${s.sectionHeadCenter}`}>
                <h2 className={s.h2}>{t('aud.title')}</h2>
              </div>
              <div className={s.audGrid}>
                {AUDIENCES.map((a) => (
                  <div key={a.key} className={s.audCard}>
                    <span className={s.audIcon}><Icon name={a.icon} size={26} /></span>
                    <div>
                      <h3 className={s.audTitle}>{t(`aud.${a.key}.t`)}</h3>
                      <p className={s.audText}>{t(`aud.${a.key}.d`)}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className={s.section}>
            <div className={s.wrap}>
              <div className={s.sectionHead}>
                <h2 className={s.h2}>{t('steps.title')}</h2>
              </div>
              <ol className={s.steps} style={{ listStyle: 'none', padding: 0 }}>
                {[1, 2, 3].map((n) => (
                  <li key={n} className={s.step}>
                    <span className={s.stepNum}>{n}</span>
                    <h3 className={s.stepTitle}>{t(`s${n}.t`)}</h3>
                    <p className={s.stepText}>{t(`s${n}.d`)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className={s.section} id="pricing">
            <div className={s.wrap}>
              <div className={`${s.sectionHead} ${s.sectionHeadCenter}`}>
                <h2 className={s.h2}>{t('pricing.title')}</h2>
                <p className={s.lead}>{t('pricing.sub')}</p>
              </div>
              <PricingPlans t={t} lang={lang} />
              <div className={s.centerRow}>
                <Link href="/pricing" className={`${s.btn} ${s.btnGhost}`}>{t('pricing.compare')}</Link>
              </div>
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

          <section className={s.sectionTight}>
            <div className={s.wrap}>
              <div className={s.cta}>
                <h2 className={s.ctaTitle}>{t('cta.title')}</h2>
                <p className={s.lead} style={{ marginBottom: 26 }}>{t('cta.sub')}</p>
                <Link href="/login" className={`${s.btn} ${s.btnPrimary} ${s.btnLg}`}>{t('hero.cta')}</Link>
              </div>
            </div>
          </section>
        </>
      )}
    </SiteShell>
  );
}
