import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container section" style={{ maxWidth: 720 }}>
      <h1>Page not found</h1>
      <p className="lead" style={{ margin: '12px 0 24px' }}>The page you were looking for isn’t here. It may have moved, or the link may be wrong.</p>
      <p><Link href="/shop" className="btn btn-primary">Go to the shop</Link> <Link href="/" className="link" style={{ marginLeft: 12 }}>Home</Link></p>
    </div>
  );
}
