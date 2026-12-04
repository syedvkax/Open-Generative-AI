import Link from 'next/link';
import s from './site.module.css';

// The homepage hero: image models on the left, video models on the right,
// each wired into the centre, with light pulses travelling inwards.
// Geometry: the SVG is 1200×600 stretched over the hero; chips are spaced
// evenly so chip i sits at y = (i + 0.5) / n × 600.

const W = 1200;
const H = 600;
const CX = W / 2;
const CY = H / 2;

function chipHue(i, side) {
  return side === 'left' ? 255 + i * 9 : 185 + i * 8;
}

function wirePath(i, n, side) {
  const y = ((i + 0.5) / n) * H;
  const endY = CY + (y - CY) * 0.42;
  if (side === 'left') {
    const x0 = 252, x1 = 392;
    return `M${x0} ${y} C ${x0 + 80} ${y}, ${x1 - 70} ${endY}, ${x1} ${endY}`;
  }
  const x0 = W - 252, x1 = W - 392;
  return `M${x0} ${y} C ${x0 - 80} ${y}, ${x1 + 70} ${endY}, ${x1} ${endY}`;
}

function Chip({ name, hue, lp }) {
  return (
    <Link href={lp(`/explore?q=${encodeURIComponent(name)}`)} className={s.chip}>
      <span className={s.chipIcon} style={{ background: `radial-gradient(circle at 30% 30%, hsl(${hue} 90% 72%), hsl(${hue + 30} 80% 45%))` }} />
      {name}
    </Link>
  );
}

export default function HeroNetwork({ t, imageNames, videoNames, lp = (x) => x }) {
  const left = imageNames;
  const right = videoNames;
  const wires = [
    ...left.map((_, i) => ({ d: wirePath(i, left.length, 'left'), key: `l${i}`, delay: i * 0.41 })),
    ...right.map((_, i) => ({ d: wirePath(i, right.length, 'right'), key: `r${i}`, delay: 0.2 + i * 0.37 })),
  ];

  return (
    <section className={s.hero}>
      <div className={s.heroGlow} />
      <div className={s.heroGrid} />
      <div className={`${s.wrap} ${s.network}`}>
        <svg className={s.networkSvg} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="heroPulseL" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#a48bff" />
              <stop offset="1" stopColor="#22d3ee" />
            </linearGradient>
            <linearGradient id="heroPulseR" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#5eead4" />
              <stop offset="1" stopColor="#7c5cff" />
            </linearGradient>
          </defs>
          {wires.map((w) => <path key={w.key} d={w.d} className={s.wire} />)}
          {wires.map((w) => (
            <path key={`p${w.key}`} d={w.d} pathLength="100" className={s.pulse}
              stroke={w.key.startsWith('l') ? 'url(#heroPulseL)' : 'url(#heroPulseR)'}
              style={{ animationDelay: `${-w.delay}s` }} />
          ))}
        </svg>

        <div className={`${s.chips} ${s.chipsLeft}`}>
          {left.map((name, i) => <Chip key={name} name={name} hue={chipHue(i, 'left')} lp={lp} />)}
        </div>
        <div className={`${s.chips} ${s.chipsRight}`}>
          {right.map((name, i) => <Chip key={name} name={name} hue={chipHue(i, 'right')} lp={lp} />)}
        </div>

        <div className={s.heroCenter}>
          <div className={s.orb} />
          <h1 className={s.heroTitle}>
            <span>{t('hero.title1')}</span>
            <span className={s.heroTitleLine2}>{t('hero.title2')}</span>
          </h1>
          <p className={s.heroSub}>{t('hero.sub')}</p>
          <div className={s.heroCtas}>
            <Link href="/login" className={`${s.btn} ${s.btnPrimary} ${s.btnLg}`}>{t('hero.cta')}</Link>
            <Link href={lp('/explore')} className={`${s.btn} ${s.btnGhost} ${s.btnLg}`}>{t('hero.cta2')}</Link>
          </div>
          <p className={s.heroNote}>{t('hero.note')}</p>

          <div className={s.heroMobileChips} aria-hidden="true">
            {[left, right].map((row, r) => (
              <div className={s.heroMobileRow} key={r}>
                {[...row, ...row].map((name, i) => (
                  <span key={`${name}-${i}`} className={s.chip}>
                    <span className={s.chipIcon} style={{ background: `radial-gradient(circle at 30% 30%, hsl(${chipHue(i % row.length, r ? 'right' : 'left')} 90% 72%), hsl(${chipHue(i % row.length, r ? 'right' : 'left') + 30} 80% 45%))` }} />
                    {name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
