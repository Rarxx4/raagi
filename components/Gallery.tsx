'use client';

import { useState } from 'react';
import type { ProductImage as Img } from '@/lib/types';
import { ProductImage } from '@/components/ProductImage';

/** Manual-only image gallery: no autoplay, no auto-advance. Previous/next buttons + thumbnails. */
export function Gallery({ images, productName }: { images: Img[]; productName: string }) {
  const [index, setIndex] = useState(0);
  const total = images.length;
  const current = images[index];

  if (total === 0) {
    return (
      <div>
        <div className="gallery-main">
          <ProductImage url={null} alt={productName} label={`${productName}, front view`} />
        </div>
      </div>
    );
  }

  const go = (i: number) => setIndex((i + total) % total);

  return (
    <section aria-roledescription="image gallery" aria-label={`${productName} photos`}>
      <div className="gallery-main">
        <ProductImage url={current.url} alt={current.alt || `${productName}, image ${index + 1}`} />
      </div>
      {total > 1 && (
        <>
          <div className="gallery-controls">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => go(index - 1)}>
              ← Previous<span className="visually-hidden"> image</span>
            </button>
            <span aria-live="polite">Image {index + 1} of {total}</span>
            <button type="button" className="btn btn-secondary btn-small" onClick={() => go(index + 1)}>
              Next<span className="visually-hidden"> image</span> →
            </button>
          </div>
          <ul className="gallery-thumbs">
            {images.map((img, i) => (
              <li key={img.id}>
                <button type="button" aria-current={i === index} onClick={() => setIndex(i)} aria-label={`Show image ${i + 1}${img.alt ? `: ${img.alt}` : ''}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img.url} alt="" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
