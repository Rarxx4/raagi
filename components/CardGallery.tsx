'use client';
/* eslint-disable @next/next/no-img-element */

import Link from 'next/link';
import { useRef, useState } from 'react';
import { ProductImage } from '@/components/ProductImage';

/**
 * Product-card photos: swipe on touch, arrows on hover (mouse), dots show position.
 * The photo area is a duplicate link to the product (hidden from screen readers and the
 * tab order — the product name is the real link), so a tap opens the product.
 */
export function CardGallery({ images, name, href }: { images: { url: string; alt: string | null }[]; name: string; href: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <Link href={href} className="pc-media-link" tabIndex={-1} aria-hidden="true">
        <ProductImage url={null} alt={name} label={name} />
      </Link>
    );
  }

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const i = (n + images.length) % images.length;
    el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <>
      <Link href={href} className="pc-media-link" tabIndex={-1} aria-hidden="true" draggable={false}>
        <div
          ref={track}
          className="pc-slides"
          onScroll={(e) => {
            const el = e.currentTarget;
            setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
          }}
        >
          {images.map((img, i) => (
            <img key={img.url} src={img.url} alt="" loading="lazy"draggable={false} />
          ))}
        </div>
      </Link>
      {images.length > 1 && (
        <>
          <button type="button" className="pc-arrow pc-prev" tabIndex={-1} aria-hidden="true" onClick={() => go(index - 1)}>
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" className="pc-arrow pc-next" tabIndex={-1} aria-hidden="true" onClick={() => go(index + 1)}>
            <svg viewBox="0 0 24 24" width="16" height="16"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <div className="pc-dots" aria-hidden="true">
            {images.map((img, i) => (
              <span key={img.url} className={i === index ? 'is-active' : undefined} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
