import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { NameForm } from '@/components/AccountForms';

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="stack">
      <h1>Hello{user.fullName ? `, ${user.fullName}` : ''}</h1>
      <div className="cards">
        <Link href="/account/orders" className="card" style={{ textDecoration: 'none' }}><h2 style={{ fontSize: 20 }}>Orders</h2><p className="hint">Track and review past orders</p></Link>
        <Link href="/account/addresses" className="card" style={{ textDecoration: 'none' }}><h2 style={{ fontSize: 20 }}>Addresses</h2><p className="hint">Saved delivery addresses</p></Link>
        <Link href="/account/wishlist" className="card" style={{ textDecoration: 'none' }}><h2 style={{ fontSize: 20 }}>Wishlist</h2><p className="hint">Pieces you saved</p></Link>
      </div>
      <section className="card stack" aria-labelledby="details-title">
        <h2 id="details-title" style={{ fontSize: 22 }}>Your details</h2>
        <p><strong>Email:</strong> {user.email}</p>
        <NameForm defaultName={user.fullName ?? ''} />
      </section>
      <section className="card stack" aria-labelledby="emails-title">
        <h2 id="emails-title" style={{ fontSize: 22 }}>Marketing emails</h2>
        <p>To stop newsletter emails, <Link className="link" href="/newsletter/unsubscribe">unsubscribe here</Link>.</p>
      </section>
    </div>
  );
}
