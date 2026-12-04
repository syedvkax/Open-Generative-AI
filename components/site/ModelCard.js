import s from './site.module.css';
import ModelArt from './ModelArt';

// A model's picture: real sample (image or short muted clip) when the admin
// has added one, otherwise generated artwork.
export function CoverMedia({ cover, name, category, seedExtra }) {
  if (cover?.url) {
    return cover.kind === 'video' ? (
      <video className={s.coverMedia} src={cover.url} muted autoPlay loop playsInline preload="metadata" aria-hidden="true" />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img className={s.coverMedia} src={cover.url} alt={name} loading="lazy" decoding="async" />
    );
  }
  return <ModelArt name={name} category={category} seedExtra={seedExtra} />;
}

// One model in a grid. Plain markup so it renders on server or client.
export default function ModelCard({ model, categoryLabel, openLabel, cover, href, newLabel }) {
  return (
    <a href={href || `/studio/${model.studio}`} className={s.modelCard}>
      <div className={s.modelArt}>
        <CoverMedia cover={cover} name={model.name} category={model.category} />
        {categoryLabel && <span className={s.modelBadge}>{categoryLabel}</span>}
        {model.isNew && newLabel && <span className={s.newBadge}>{newLabel}</span>}
      </div>
      <div className={s.modelBody}>
        <span className={s.modelName}>{model.name}</span>
        <span className={s.modelLab}>{model.provider}</span>
        <span className={s.modelOpen}>{openLabel}</span>
      </div>
    </a>
  );
}
