import { requireStaff } from '@/lib/auth';
import { createSupabaseAdmin } from '@/lib/supabase/server';
import { setRole } from '@/app/admin/actions';

export default async function Team() {
  await requireStaff('users:roles');
  const { data } = await createSupabaseAdmin().from('profiles').select('email, full_name, role').in('role', ['staff', 'owner']).order('role');
  return (
    <div className="stack">
      <h1>Team</h1>
      <div className="notice">
        <p><strong>Staff</strong> can manage products, inventory, orders and support. <strong>Owners</strong> can also manage discounts, content, shipping, team roles and the audit log.</p>
        <p>New team members first create a normal account, then you give them a role here. They must turn on two-step verification before they can open admin.</p>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Email</th><th scope="col">Name</th><th scope="col">Role</th></tr></thead>
        <tbody>{(data ?? []).map((u) => <tr key={u.email}><td>{u.email}</td><td>{u.full_name ?? '—'}</td><td>{u.role}</td></tr>)}</tbody>
      </table></div>
      <form action={setRole} className="form card">
        <h2 style={{ fontSize: 20 }}>Change someone’s role</h2>
        <div className="field"><label htmlFor="email">Account email</label><input id="email" name="email" type="email" required /></div>
        <div className="field">
          <label htmlFor="role">New role</label>
          <select id="role" name="role" defaultValue="staff"><option value="staff">Staff</option><option value="owner">Owner</option><option value="customer">Customer (remove admin access)</option></select>
        </div>
        <button className="btn btn-primary">Update role</button>
      </form>
    </div>
  );
}
