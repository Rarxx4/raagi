import type { Metadata } from 'next';
import { connection } from 'next/server';
import { Playfair_Display, Jost } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { getContent } from '@/lib/content';
import { inline } from '@/components/RichText';
import { ScrollReveal } from '@/components/ScrollReveal';

// Typefaces carried over from the existing Raagi site: Playfair Display (headings) + Jost (body).
// Self-hosted at build time by next/font — no request to Google from shoppers' browsers.
const playfair = Playfair_Display({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-playfair', display: 'swap' });
const jost = Jost({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-jost', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: { default: 'Raagi — Comfort that understands you', template: '%s — Raagi' },
  description: 'Clothing designed with ADHD and sensory needs in mind. Soft fabrics, tagless labels, simple choices.',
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
