import './globals.css';
import { Inter, Sora } from "next/font/google";
import { headers } from 'next/headers';
import { getLocaleConfig } from '@/lib/locales';
import { SITE_URL, CANONICAL_URL, SITE_NAME } from '@/lib/site';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Display face for the public website headings.
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const DESCRIPTION = 'Create images, videos, voiceovers and ads with 600+ AI models, including Veo, Kling, Sora, Nano Banana, Midjourney and FLUX, in one studio. Start free.';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'ThirdIdea: one studio for every AI image and video model', template: '%s | ThirdIdea' },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    url: CANONICAL_URL,
    title: 'ThirdIdea: one studio for every AI model',
    description: DESCRIPTION,
  },
  twitter: { card: 'summary_large_image', title: 'ThirdIdea: one studio for every AI model', description: DESCRIPTION },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export default async function RootLayout({ children }) {
  // Locale is derived from the URL path by middleware.js and passed
  // through as a plain response header — the root layout is shared by
  // every locale's route tree, so it can't take a `locale` prop directly.
  const headerList = await headers();
  const siteLang = headerList.get('x-site-lang');
  const htmlLang = siteLang || getLocaleConfig(headerList.get('x-locale')).htmlLang;
  const htmlDir = siteLang === 'ar' || siteLang === 'fa' ? 'rtl' : undefined;

  return (
    <html lang={htmlLang} dir={htmlDir} suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint to avoid a dark flash. */}
        <script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.getItem('theme')==='light')document.documentElement.setAttribute('data-theme','light')}catch(e){}" }} />
      </head>
      <body className={`${inter.variable} ${sora.variable}`}>{children}</body>
    </html>
  );
}
