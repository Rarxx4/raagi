import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Playfair_Display, Jost } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getContent } from '@/lib/content';
import { inline } from '@/components/RichText';
import { ScrollReveal } from '@/components/ScrollReveal';
import { allowIndexing, DEFAULT_DESCRIPTION, SITE_NAME, siteUrl } from '@/lib/seo';

// Typefaces carried over from the existing Raagi site: Playfair Display (headings) + Jost (body).
// Self-hosted at build time by next/font — no request to Google from shoppers' browsers.
const playfair = Playfair_Display({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-playfair', display: 'swap' });
const jost = Jost({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-jost', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl('/')),
  title: { default: 'Raagi — Comfort that understands you', template: '%s — Raagi' },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  robots: allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_AU',
    title: 'Raagi — Comfort that understands you',
    description: DEFAULT_DESCRIPTION,
    images: [{ url: '/images/hero.jpg', width: 1832, height: 858, alt: 'Raagi clothing' }],
  },
  twitter: { card: 'summary_large_image', images: ['/images/hero.jpg'] },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Every page shows the visitor's session (header) and live stock/prices, so render per request.
  await connection();
  const content = await getContent();
  return (
    <html lang="en" className={`${playfair.variable} ${jost.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        {content.announcement && <div className="announcement">{inline(content.announcement)}</div>}
        <Header />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer />
        <ScrollReveal />
      </body>
    </html>
  );
}
