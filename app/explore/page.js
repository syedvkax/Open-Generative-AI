import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';
import ExploreClient from './ExploreClient';
import { getLiveCatalog, CATEGORIES } from '@/lib/catalog';
import { getCovers } from '@/lib/covers';
import { localizedMetadata } from '@/lib/i18n/seo';
import JsonLd from '@/components/site/JsonLd';
import { breadcrumbLd } from '@/lib/structuredData';
import { CANONICAL_URL as SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';
export function generateMetadata() {
  return localizedMetadata({ path: '/explore', titleKey: 'meta.explore.t', descKey: 'meta.explore.d' });
}

export default async function ExplorePage({ searchParams }) {
  const params = (await searchParams) || {};
  const [catalog, covers] = await Promise.all([getLiveCatalog(), getCovers()]);
  const initialCat = CATEGORIES.some((c) => c.id === params.cat) ? params.cat : 'all';
  const initialQuery = typeof params.q === 'string' ? params.q.slice(0, 80) : '';

  return (
    <SiteShell path="/explore">
      {({ t, lp }) => {
        const labels = {
          all: t('explore.all'),
          categoriesHead: t('explore.categories'),
          search: t('explore.search', { n: catalog.total }),
          empty: t('explore.empty'),
          showing: t('explore.showing'),
          more: t('explore.more'),
          open: t('explore.try'),
          isNew: t('badge.new'),
          cats: Object.fromEntries(CATEGORIES.map((c) => [c.id, t(c.key)])),
        };
        return (
          <>
            <JsonLd data={breadcrumbLd([[t('nav.home'), `${SITE_URL}${lp('/')}`], [t('explore.title'), `${SITE_URL}${lp('/explore')}`]])} />
            <section className={s.pageHero}>
              <div className={s.wrap}>
                <h1 className={s.h2}>{t('explore.title')}</h1>
                <p className={s.lead}>{t('explore.sub')}</p>
              </div>
            </section>
            <section style={{ paddingBottom: 40 }}>
              <div className={s.wrap}>
                <ExploreClient
                  models={catalog.models}
                  counts={catalog.counts}
                  categoryIds={CATEGORIES.map((c) => c.id)}
                  labels={labels}
                  initialCat={initialCat}
                  initialQuery={initialQuery}
                  covers={covers}
                  modelBase={lp('/models/')}
                />
              </div>
            </section>
          </>
        );
      }}
    </SiteShell>
  );
}
