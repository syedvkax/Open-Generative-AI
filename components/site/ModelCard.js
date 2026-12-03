import s from './site.module.css';
import ModelArt from './ModelArt';

// One model in a grid. Plain markup so it renders on server or client.
export default function ModelCard({ model, categoryLabel, openLabel }) {
  return (
    <a href={`/studio/${model.studio}`} className={s.modelCard}>
      <div className={s.modelArt}>
        <ModelArt name={model.name} category={model.category} />
        {categoryLabel && <span className={s.modelBadge}>{categoryLabel}</span>}
      </div>
      <div className={s.modelBody}>
        <span className={s.modelName}>{model.name}</span>
        <span className={s.modelLab}>{model.provider}</span>
        <span className={s.modelOpen}>{openLabel}</span>
      </div>
    </a>
  );
}
