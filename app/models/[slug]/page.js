import Link from 'next/link';
import { notFound } from 'next/navigation';
import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';
import ModelCard, { CoverMedia } from '@/components/site/ModelCard';
import JsonLd from '@/components/site/JsonLd';
import { getLiveCatalog, CATEGORIES } from '@/lib/catalog';
import { getCovers } from '@/lib/covers';
import { getSiteI18n } from '@/lib/i18n/server';
import { alternatesFor, DEFAULT_OG_IMAGE } from '@/lib/i18n/seo';
import { breadcrumbLd, faqLd } from '@/lib/structuredData';
import { CANONICAL_URL as SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

const CAT_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.key]));
const STUDIO_KEY = { image: 'st.image', video: 'st.video', audio: 'st.audio', lipsync: 'st.lipsync', 'motion-control': 'cat.motion' };

async function findModel(slug) {
  const catalog = await getLiveCatalog();
  const model = catalog.models.find((m) => m.slug === slug);
  return { model, catalog };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { model } = await findModel(slug);
  if (!model) return { title: 'Model not found', robots: { index: false } };
  const { lang, t } = await getSiteI18n();
  const vars = { name: model.name, lab: model.provider, type: t(CAT_KEY[model.category]) };
  const title = t('meta.model.t', vars);
  const description = t('meta.model.d', vars);
  const covers = await getCovers();
  const cover = covers[`model:${model.id}`];
  return {
    title,
    description,
    alternates: alternatesFor(`/models/${model.slug}`, lang),
    openGraph: {
      title,
      description,
      url: `${SITE_URL}${alternatesFor(`/models/${model.slug}`, lang).canonical.replace(SITE_URL, '')}`,
      images: [cover?.kind === 'image' ? { url: cover.url, alt: model.name } : DEFAULT_OG_IMAGE],
    },
    twitter: { card: 'summary_large_image', title, description, images: [cover?.kind === 'image' ? cover.url : DEFAULT_OG_IMAGE.url] },
  };
}

export default async function ModelPage({ params }) {
  const { slug } = await params;
  const { model, catalog } = await findModel(slug);
  if (!model) notFound();
  const covers = await getCovers();

  // Similar models: same type, same lab first.
  const related = catalog.models
    .filter((m) => m.category === model.category && m.id !== model.id)
    .sort((a, b) => (b.provider === model.provider) - (a.provider === model.provider))
    .slice(0, 8);

  return (
    <SiteShell path={`/models/${model.slug}`}>
      {({ t, lp }) => {
        const type = t(CAT_KEY[model.category]);
        const vars = { name: model.name, lab: model.provider, type };
        const faq = [1, 2, 3, 4].map((n) => [t(`faq.q${n}`), t(`faq.a${n}`)]);
        return (
          <>
            <JsonLd data={[
              breadcrumbLd([
                [t('nav.home'), `${SITE_URL}${lp('/')}`],
                [t('explore.title'), `${SITE_URL}${lp('/explore')}`],
                [model.name, `${SITE_URL}${lp(`/models/${model.slug}`)}`],
              ]),
              faqLd(faq),
            ]} />

            <section className={s.pageHero} style={{ paddingBottom: 32 }}>
              <div className={s.wrap}>
                <nav className={s.crumbs} aria-label="Breadcrumb">
                  <Link href={lp('/')}>{t('nav.home')}</Link>
                  <span aria-hidden="true">/</span>
                  <Link href={lp(`/explore?cat=${model.category}`)}>{type}</Link>
                  <span aria-hidden="true">/</span>
                  <span>{model.name}</span>
                </nav>
                <div className={s.modelHero}>
                  <div className={s.modelHeroMedia}>
                    <CoverMedia cover={covers[`model:${model.id}`]} name={model.name} category={model.category} />
                  </div>
                  <div>
                    <p className={s.modelHeroMeta}>{model.provider} · {type}{model.isNew ? ` · ${t('badge.new')}` : ''}</p>
                    <h1 className={s.h2}>{model.name}</h1>
                    <p className={s.lead} style={{ marginBottom: 24 }}>{t(`mp.lead.${model.category}`, vars)}</p>
                    <div className={s.heroCtas} style={{ justifyContent: 'flex-start' }}>
                      <Link href={`/studio/${model.studio}`} className={`${s.btn} ${s.btnPrimary} ${s.btnLg}`}>{t('mp.try', vars)}</Link>
                      <Link href={lp('/pricing')} className={`${s.btn} ${s.btnGhost} ${s.btnLg}`}>{t('nav.pricing')}</Link>
                    </div>
                    <p className={s.heroNote} style={{ textAlign: 'start' }}>{t('mp.free')}</p>
                  </div>
                </div>
              </div>
            </section>

            <section className={s.sectionTight}>
              <div className={`${s.wrap} ${s.twoCol}`}>
                <div className={s.panel}>
                  <h2 className={s.panelTitle}>{t('mp.facts', vars)}</h2>
                  <dl className={s.facts}>
                    <dt>{t('mp.lab')}</dt><dd>{model.provider}</dd>
                    <dt>{t('mp.type')}</dt><dd>{type}</dd>
                    <dt>{t('mp.studio')}</dt><dd>{t(STUDIO_KEY[model.studio] || 'nav.studios')}</dd>
                    <dt>{t('mp.price')}</dt><dd>{t('mp.priceText')}</dd>
                  </dl>
                </div>
                <div className={s.panel}>
                  <h2 className={s.panelTitle}>{t('mp.how', vars)}</h2>
                  <ol className={s.howList}>
                    {[1, 2, 3].map((n) => (
                      <li key={n}><strong>{t(`s${n}.t`)}</strong> {t(`s${n}.d`)}</li>
                    ))}
                  </ol>
                </div>
              </div>
            </section>

            {related.length > 0 && (
              <section className={s.section}>
                <div className={s.wrap}>
                  <div className={s.sectionHead}><h2 className={s.h2}>{t('mp.related')}</h2></div>
                  <div className={s.modelGrid}>
                    {related.map((m) => (
                      <ModelCard key={m.id} model={m} categoryLabel={type} openLabel={t('explore.try')}
                        cover={covers[`model:${m.id}`]} href={lp(`/models/${m.slug}`)} newLabel={t('badge.new')} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            <section className={s.section}>
              <div className={s.wrap}>
                <div className={`${s.sectionHead} ${s.sectionHeadCenter}`}><h2 className={s.h2}>{t('faq.title')}</h2></div>
                <div className={s.faq}>
                  {faq.map(([q, a]) => (
                    <details key={q} className={s.faqItem}><summary>{q}</summary><p>{a}</p></details>
                  ))}
                </div>
              </div>
            </section>
          </>
        );
      }}
    </SiteShell>
  );
}
