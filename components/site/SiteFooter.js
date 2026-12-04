import Link from 'next/link';
import s from './site.module.css';
import { LogoMark } from './Icons';
import { LANGS } from '@/lib/i18n/site';

const POPULAR = ['Nano Banana', 'Veo 3', 'Kling', 'Seedance', 'Midjourney', 'Sora 2', 'FLUX'];

export default function SiteFooter({ t, lang, path = '/', lp = (x) => x, popular }) {
  const year = new Date().getFullYear();
  return (
    <footer className={s.footer}>
      <div className={s.wrap}>
        <div className={s.footerTop}>
          <div className={s.footerBrand}>
            <Link href={lp('/')} className={s.logo}><LogoMark className={s.logoMark} />ThirdIdea</Link>
            <p className={s.footerTag}>{t('footer.tagline')}</p>
          </div>
          <div>
            <p className={s.footerHead}>{t('footer.product')}</p>
            <ul className={s.footerList}>
              <li><Link href={lp('/explore')}>{t('nav.explore')}</Link></li>
              <li><Link href={lp('/pricing')}>{t('nav.pricing')}</Link></li>
              <li><Link href="/studio">{t('nav.openStudio')}</Link></li>
              <li><span>{t('f.scheduler')}<span className={s.soon}>{t('soon')}</span></span></li>
            </ul>
          </div>
          <div>
            <p className={s.footerHead}>{t('footer.studios')}</p>
            <ul className={s.footerList}>
              <li><Link href="/studio/image">{t('st.image')}</Link></li>
              <li><Link href="/studio/video">{t('st.video')}</Link></li>
              <li><Link href="/studio/audio">{t('st.audio')}</Link></li>
              <li><Link href="/studio/lipsync">{t('st.lipsync')}</Link></li>
              <li><Link href="/studio/marketing">{t('st.marketing')}</Link></li>
            </ul>
          </div>
          <div>
            <p className={s.footerHead}>{t('footer.models')}</p>
            <ul className={s.footerList}>
              {(popular || POPULAR.map((name) => ({ name, href: `/explore?q=${encodeURIComponent(name)}` }))).map((item) => (
                <li key={item.name}><Link href={lp(item.href)}>{item.name}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <p className={s.footerHead}>{t('footer.company')}</p>
            <ul className={s.footerList}>
              <li><Link href={lp('/affiliate')}>{t('footer.affiliate')}</Link></li>
              <li><Link href="/terms">{t('footer.terms')}</Link></li>
              <li><Link href="/privacy">{t('footer.privacy')}</Link></li>
              <li><Link href="/refund-policy">{t('footer.refund')}</Link></li>
            </ul>
          </div>
        </div>

        <nav className={s.footerLangs} aria-label={t('nav.language')}>
          {LANGS.map((l) => (
            <a key={l.code} lang={l.code} href={`/lang?l=${l.code}&next=${encodeURIComponent(path)}`}
              aria-current={l.code === lang ? 'true' : undefined}>{l.name}</a>
          ))}
        </nav>

        <div className={s.footerBottom}>
          <span>© {year} ThirdIdea. {t('footer.rights')}</span>
          <span>Wyoming, USA</span>
        </div>
      </div>
    </footer>
  );
}
