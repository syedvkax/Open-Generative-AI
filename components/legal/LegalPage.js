import Link from 'next/link';

// Shared layout for Terms and Privacy. The yellow notice stays until a lawyer
// has reviewed the text — remove it then.
export default function LegalPage({ title, updated, children }) {
  return (
    <main className="min-h-screen bg-[#050505] text-white px-6 py-16">
      <article className="max-w-3xl mx-auto">
        <Link href="/" className="text-sm text-white/60 hover:text-white">← ThirdIdea</Link>
        <h1 className="text-3xl font-bold mt-6">{title}</h1>
        <p className="text-sm text-white/40 mt-2">Last updated {updated}</p>
        <p className="mt-6 rounded-md border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">
          Draft. This text has not yet been reviewed by a lawyer.
        </p>
        <div className="mt-8 space-y-6 text-white/75 leading-relaxed [&_h2]:text-white [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mt-10 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1">
          {children}
        </div>
      </article>
    </main>
  );
}
