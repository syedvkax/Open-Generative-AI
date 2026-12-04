'use client';

import { useMemo, useState, useEffect } from 'react';
import s from '@/components/site/site.module.css';
import ModelCard from '@/components/site/ModelCard';
import Icon from '@/components/site/Icons';

const PAGE = 48;

function fill(text, vars) {
  return text.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
}

export default function ExploreClient({ models, counts, categoryIds, labels, initialCat, initialQuery, covers = {}, modelBase = '/models/' }) {
  const [cat, setCat] = useState(initialCat);
  const [query, setQuery] = useState(initialQuery);
  const [limit, setLimit] = useState(PAGE);

  // Keep the address bar in step so a filtered view can be shared.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (cat === 'all') url.searchParams.delete('cat'); else url.searchParams.set('cat', cat);
    if (query.trim()) url.searchParams.set('q', query.trim()); else url.searchParams.delete('q');
    window.history.replaceState(null, '', url.toString());
  }, [cat, query]);

  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return models.filter((m) => {
      if (cat !== 'all' && m.category !== cat) return false;
      if (!words.length) return true;
      const hay = `${m.name} ${m.provider} ${labels.cats[m.category] || ''}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [models, cat, query, labels.cats]);

  const shown = results.slice(0, limit);
  const total = models.length;

  function pick(id) {
    setCat(id);
    setLimit(PAGE);
  }

  const catButtons = (className, activeClass) => (
    <>
      <button type="button" className={`${className} ${cat === 'all' ? activeClass : ''}`} onClick={() => pick('all')} aria-pressed={cat === 'all'}>
        <span>{labels.all}</span><span className={s.catCount}>{total}</span>
      </button>
      {categoryIds.map((id) => (
        <button key={id} type="button" className={`${className} ${cat === id ? activeClass : ''}`} onClick={() => pick(id)} aria-pressed={cat === id}>
          <span>{labels.cats[id]}</span><span className={s.catCount}>{counts[id]}</span>
        </button>
      ))}
    </>
  );

  return (
    <div className={s.explore}>
      <aside className={s.side} aria-label={labels.categoriesHead}>
        <p className={s.sideHead}>{labels.categoriesHead}</p>
        {catButtons(s.sideBtn, s.sideBtnActive)}
      </aside>

      <div>
        <div className={s.search}>
          <Icon name="search" size={18} className={s.searchIcon} />
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }}
            placeholder={labels.search}
            aria-label={labels.search}
          />
        </div>
        <div className={s.mobileCats}>{catButtons(s.catChip, s.catChipActive)}</div>
        <p className={s.resultMeta} aria-live="polite">{fill(labels.showing, { shown: shown.length, total: results.length })}</p>

        {results.length === 0 ? (
          <p className={s.empty}>{labels.empty}</p>
        ) : (
          <div className={s.modelGrid}>
            {shown.map((m) => (
              <ModelCard key={`${m.category}-${m.id}`} model={m} categoryLabel={labels.cats[m.category]} openLabel={labels.open} cover={covers[`model:${m.id}`]} href={`${modelBase}${m.slug}`} newLabel={labels.isNew} />
            ))}
          </div>
        )}

        {results.length > limit && (
          <div className={s.centerRow}>
            <button type="button" className={`${s.btn} ${s.btnGhost} ${s.btnLg}`} onClick={() => setLimit((n) => n + PAGE)}>
              {labels.more}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
