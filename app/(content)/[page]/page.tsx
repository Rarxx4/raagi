import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getContent } from '@/lib/content';
import type { ContentKey } from '@/lib/content-defaults';
import { RichText } from '@/components/RichText';
import { AboutView } from '@/components/AboutView';

const PAGES: Record<string, { title: string; key: ContentKey; intro?: string }> = {
  about: { title: 'Our story', key: 'page_about' },
  materials: { title: 'Materials', key: 'page_materials' },
  faq: { title: 'Frequently asked questions', key: 'page_faq', intro: 'Short answers to common questions. Select a question to open it.' },
  'shipping-returns': { title: 'Shipping & returns', key: 'page_shipping_returns' },
  privacy: { title: 'Privacy policy', key: 'page_privacy' },
  terms: { title: 'Terms of service', key: 'page_terms' },
  'store-policy': { title: 'Store policy', key: 'page_store_policy' },
};

type Props = { params: Promise<{ page: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const def = PAGES[(await params).page];
  return { title: def?.title };
}

export default async function ContentPage({ params }: Props) {
  const def = PAGES[(await params).page];
  if (!def) notFound();
  const content = await getContent();
  if (def.key === 'page_about') {
    return <AboutView title={def.title} text={content.page_about} videoUrl={content.hero_video_url} />;
  }
  return (
    <div className="container" style={{ paddingBottom: 80 }}>
      <header className="page-head">
        <h1>{def.title}</h1>
        {def.intro && <p className="lead">{def.intro}</p>}
      </header>
      <RichText text={content[def.key]} />
    </div>
  );
}
