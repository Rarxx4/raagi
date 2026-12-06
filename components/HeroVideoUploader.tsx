'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { setHeroVideo, startHeroVideoUpload } from '@/app/admin/actions';

/**
 * Admin → Content: upload or remove the home-page video.
 * The file goes straight from the browser to Supabase Storage (signed one-time URL),
 * so large videos don't hit the server's request size limit.
 */
export function HeroVideoUploader({ current }: { current: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  async function upload() {
    const file = input.current?.files?.[0];
    if (!file) return setMsg({ tone: 'error', text: 'Choose a video file first.' });
    setBusy(true);
    setMsg(null);
    try {
      const start = await startHeroVideoUpload(file.type, file.size);
      if (!start.ok) return setMsg({ tone: 'error', text: start.error });
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('PUT', start.signedUrl!);
        xhr.setRequestHeader('content-type', file.type);
        xhr.setRequestHeader('cache-control', 'max-age=31536000');
        xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
        xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(String(xhr.status))));
        xhr.onerror = () => reject(new Error('network'));
        xhr.send(file);
      });
      const saved = await setHeroVideo(start.publicUrl!);
      if (!saved.ok) return setMsg({ tone: 'error', text: saved.error });
      setMsg({ tone: 'success', text: 'Video uploaded. It is now playing on the home page.' });
      if (input.current) input.current.value = '';
      router.refresh();
    } catch {
      setMsg({ tone: 'error', text: 'Upload failed. Check your connection and try again.' });
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  async function remove() {
    if (!confirm('Remove the home page video? The still photo will show instead.')) return;
    setBusy(true);
    const res = await setHeroVideo('');
    setBusy(false);
    setMsg(res.ok ? { tone: 'success', text: 'Video removed.' } : { tone: 'error', text: res.error });
    router.refresh();
  }

  return (
    <section className="card stack" aria-labelledby="hero-video-title">
      <h2 id="hero-video-title" style={{ fontSize: 20 }}>Home page video</h2>
      <p className="hint">
        Plays silently on a loop at the top of the home page. MP4 or WebM, up to 50 MB. Short clips (10–20 seconds) in landscape
        work best. Without a video, the still photo is shown.
      </p>
      {current ? (
        <video src={current} muted loop playsInline controls style={{ width: '100%', maxWidth: 480, borderRadius: 12 }} />
      ) : (
        <p><strong>No video yet.</strong></p>
      )}
      <div className="field">
        <label htmlFor="hero-video-file">{current ? 'Replace video' : 'Choose video'}</label>
        <input ref={input} id="hero-video-file" type="file" accept="video/mp4,video/webm" disabled={busy} />
      </div>
      <div className="toolbar" style={{ marginBottom: 0 }}>
        <button type="button" className="btn btn-primary" onClick={upload} disabled={busy}>
          {busy && progress != null ? `Uploading… ${progress}%` : busy ? 'Working…' : 'Upload video'}
        </button>
        {current && (
          <button type="button" className="btn btn-danger" onClick={remove} disabled={busy}>Remove video</button>
        )}
      </div>
      {msg && <p className={`notice notice-${msg.tone}`} role={msg.tone === 'error' ? 'alert' : 'status'}>{msg.text}</p>}
    </section>
  );
}
