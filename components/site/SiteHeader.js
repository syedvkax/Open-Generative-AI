import Link from 'next/link';
import s from './site.module.css';
import Icon, { LogoMark } from './Icons';
import { LANGS, langInfo } from '@/lib/i18n/site';

function Ticker({ t, announcement }) {
  // An admin announcement replaces the default messages.
  if (announcement) {
    const row = [0, 1, 2, 3].map((i) => (
      <span className={s.tickerItem} key={i} aria-hidden={i > 0 || undefined}>
        <span className={s.tickerDot} />{announcement}
      </span>
    ));
    return <div className={s.ticker}><div className={s.tickerTrack}>{row}{row}</div></div>;
  }
  const items = ['promo.1', 'promo.2', 'promo.3'];
  // Rendered twice so the loop is seamless.
  const row = [...items, ...items].map((key, i) => (
    <span className={s.tickerItem} key={`${key}-${i}`} aria-hidden={i >= items.length || undefined}>
      <span className={s.tickerDot} />
      {t(key)}
      {key === 'promo.1' && <Link href="/login" className={s.tickerTry} tabIndex={i >= items.length ? -1 : undefined}>{t('promo.try')}</Link>}
    </span>
  ));
  return (
    <div className={s.ticker}>
      <div className={s.tickerTrack}>{row}</div>
    </div>
  );
}

export function LanguageMenu({ lang, path, t }) {
  const current = langInfo(lang);
  return (
    <details className={s.lang}>
      <summary aria-label={t('nav.language')}>
        <Icon name="globe" size={18} />
        <span className={s.langLabel}>{current.name}</span>
        <Icon name="chevron" size={14} />
      </summary>
      <div className={s.langMenu} role="menu">
        {LANGS.map((l) => (
          <a key={l.code} role="menuitem" lang={l.code} dir={l.dir || 'ltr'}
            href={`/lang?l=${l.code}&next=${encodeURIComponent(path)}`}
            className={`${s.langItem} ${l.code === lang ? s.langItemActive : ''}`}
            aria-current={l.code === lang || undefined}>
            {l.name}
          </a>
        ))}
      </div>
    </details>
  );
}

export default function SiteHeader({ t, lang, path = '/', user, lp = (x) => x, announcement }) {
  return (
    <>
      <Ticker t={t} announcement={announcement} />
      <header className={s.header}>
        <div className={`${s.wrap} ${s.headerInner}`}>
          <Link href={lp('/')} className={s.logo} aria-label="ThirdIdea">
            <LogoMark className={s.logoMark} />
            ThirdIdea
          </Link>
          <nav className={s.nav} aria-label="Main">
            <Link href={lp('/explore')} className={s.navLink}>{t('nav.explore')}</Link>
            <Link href={`${lp('/')}#studios`} className={s.navLink}>{t('nav.studios')}</Link>
            <Link href={lp('/pricing')} className={s.navLink}>{t('nav.pricing')}</Link>
          </nav>
          <div className={s.headerEnd}>
            <LanguageMenu lang={lang} path={path} t={t} />
            {user ? (
              <>
                <Link href="/account" className={`${s.btn} ${s.btnGhost} ${s.btnHideSm}`}>{t('nav.account')}</Link>
                <Link href="/studio" className={`${s.btn} ${s.btnPrimary}`}>{t('nav.openStudio')}</Link>
              </>
            ) : (
              <>
                <Link href="/login" className={`${s.btn} ${s.btnGhost} ${s.headerSignIn}`}>{t('nav.signIn')}</Link>
                <Link href="/login" className={`${s.btn} ${s.btnPrimary}`}>{t('nav.getStarted')}</Link>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
