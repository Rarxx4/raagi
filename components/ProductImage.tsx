/* eslint-disable @next/next/no-img-element */
/** Shows the product photo, or a clearly labelled placeholder until real photos are uploaded. */
export function ProductImage({ url, alt, label }: { url: string | null | undefined; alt: string; label?: string }) {
  if (url) return <img src={url} alt={alt} loading="lazy" />;
  return (
    <div className="placeholder-img" role="img" aria-label={`Image placeholder: ${label ?? alt}`}>
      <span>Image placeholder{label ? ` — ${label}` : ''}</span>
    </div>
  );
}
