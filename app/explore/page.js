import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';
import ExploreClient from './ExploreClient';
import { getCatalog, CATEGORIES } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Explore 600+ AI models — ThirdIdea',
  description: 'Image, video, lip sync, audio and motion models from Google, OpenAI, ByteDance, Kling, Alibaba, Midjourney and more, in one studio.',
};

export default async function ExplorePage({ searchParams }) {
  const params = (await searchParams) || {};
  const catalog = getCatalog();
  const initialCat = CATEGORIES.some((c) => c.id === params.cat) ? params.cat : 'all';
  const initialQuery = typeof params.q === 'string' ? params.q.slice(0, 80) : '';

  return (
    <SiteShell path="/explore">
      {({ t }) => {
        const labels = {
          all: t('explore.all'),
          categoriesHead: t('explore.categories'),
          search: t('explore.search', { n: catalog.total }),
          empty: t('explore.empty'),
          showing: t('explore.showing'),
          more: t('explore.more'),
          open: t('explore.try'),
          cats: Object.fromEntries(CATEGORIES.map((c) => [c.id, t(c.key)])),
        };
        return (
          <>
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
                />
              </div>
            </section>
          </>
        );
      }}
    </SiteShell>
  );
}
