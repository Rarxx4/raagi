'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from 'react';

/**
 * Silent looping background video with a visible Pause/Play button (WCAG 2.2.2).
 * Visitors who ask their device to reduce motion get the still poster until they press Play.
 * With no video uploaded, shows the still image only.
 */
export function HeroVideo({ src, poster, className = '' }: { src?: string; poster: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    v.play().catch(() => {});
  }, [src]);

  if (!src) {
    return (
      <div className={`media-fill ${className}`}>
        <img src={poster} alt="" />
      </div>
    );
  }

  return (
    <div className={`media-fill ${className}`}>
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button
        type="button"
        className="pill pill-glass video-toggle"
        onClick={() => (playing ? ref.current?.pause() : ref.current?.play().catch(() => {}))}
        aria-label={playing ? 'Pause background video' : 'Play background video'}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false">
          {playing ? <path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}
        </svg>
        <span>{playing ? 'Pause' : 'Play'}</span>
      </button>
    </div>
  );
}
