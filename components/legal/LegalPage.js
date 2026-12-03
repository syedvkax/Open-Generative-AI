import s from '@/components/site/site.module.css';
import SiteShell from '@/components/site/SiteShell';

// Shared layout for Terms, Privacy and Refund Policy, inside the website
// header and footer. `sections` is [{ id, title }] for the contents list.
// The yellow notice stays until a lawyer has reviewed the text.
export default function LegalPage({ path, title, updated, sections = [], children }) {
  return (
    <SiteShell path={path}>
      <div className={s.wrap}>
        <article className={s.legal} lang="en" dir="ltr">
          <h1>{title}</h1>
          <p className={s.legalMeta}>Last updated {updated}</p>
          <p className={s.legalNote}>Draft. This text has not yet been reviewed by a lawyer. The English version is the one that applies.</p>
          {sections.length > 0 && (
            <nav className={s.legalToc} aria-label="Contents">
              {sections.map((sec, i) => <a key={sec.id} href={`#${sec.id}`}>{i + 1}. {sec.title}</a>)}
            </nav>
          )}
          <div className={s.legalBody}>{children}</div>
        </article>
      </div>
    </SiteShell>
  );
}

// A numbered section heading that matches the contents list.
export function Section({ id, n, title, children }) {
  return (
    <section>
      <h2 id={id}>{n}. {title}</h2>
      {children}
    </section>
  );
}
