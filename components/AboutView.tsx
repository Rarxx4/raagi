/* eslint-disable @next/next/no-img-element */
import { Fragment, type CSSProperties } from 'react';
import { RichText, inline } from '@/components/RichText';
import { HeroVideo } from '@/components/HeroVideo';

const PHOTOS = ['/images/story-fabric.jpg', '/images/craftsmanship.jpg', '/images/hero.jpg', '/images/waitlist-bg.jpg'];

/** Split owner-edited text into chapters at each "## " heading. Text before the first heading is the intro. */
function chapters(text: string) {
  const parts = text.replace(/\r\n/g, '\n').split(/^## /m);
  const list = parts
    .slice(1)
    .map((part) => {
      const [title, ...rest] = part.split('\n');
      return { title: title.trim(), body: rest.join('\n').trim() };
    })
    .filter((c) => c.title);
  return { intro: parts[0].trim(), chapters: list };
}

/**
 * "Our story" page: two media tiles, then chapters whose titles stack under the header
 * as you scroll (desktop), each with a photo. Mobile shows a simple list.
 */
export function AboutView({ title, text, videoUrl }: { title: string; text: string; videoUrl: string }) {
  const { intro, chapters: list } = chapters(text);
  return (
    <div className="about">
      <div className="about-tiles container">
        <figure className="about-tile reveal">
          <HeroVideo src={videoUrl || undefined} poster="/images/story-fabric.jpg" />
          <figcaption>
            <span>Raagi</span>
            <span>Comfort that<br />understands you</span>
          </figcaption>
        </figure>
        <figure className="about-tile reveal" style={{ '--d': 1 } as CSSProperties}>
          <div className="media-fill"><img src="/images/craftsmanship.jpg" alt="" /></div>
          <figcaption>
            <span>Soft fabrics<br />Flat seams</span>
            <span>Tagless<br />labels</span>
          </figcaption>
        </figure>
      </div>

      <div className="about-body container">
        <div className="about-side">
          <h1>{title}</h1>
          {intro && <div className="about-intro"><RichText text={intro} /></div>}
        </div>
        <div className="chapters">
          {list.map((ch, i) => (
            <Fragment key={i}>
              <h2 className="chapter-head" style={{ '--i': i } as CSSProperties}>
                <span>{inline(ch.title)}</span>
                <span className="chapter-dot" aria-hidden="true" />
              </h2>
              <div className="chapter-body">
                <div className="chapter-text">
                  <RichText text={ch.body} />
                </div>
                <div className="chapter-media reveal">
                  <img src={PHOTOS[i % PHOTOS.length]} alt="" loading="lazy" />
                </div>
              </div>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
