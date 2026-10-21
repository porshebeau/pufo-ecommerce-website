import { asc, ne } from 'drizzle-orm';
import { changeRole, createStaff } from '@/app/actions/admin';
import { ActionForm } from '@/components/admin/ActionForm';
import { getDb } from '@/db/client';
import { ROLES, users } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/permissions';

export const metadata = { title: 'Team' };

export default async function TeamAdmin({ searchParams }: PageProps<'/admin/team'>) {
  const me = await requireStaff('team');
  const { notice } = await searchParams;
  const staff = await getDb().select({ id: users.id, name: users.name, email: users.email, role: users.role }).from(users).where(ne(users.role, 'customer')).orderBy(asc(users.name));
  const staffRoles = ROLES.filter((r) => r !== 'customer');
  return (
    <>
      <header className="admin-head"><div><p className="sec-eyebrow">Access</p><h1>Team</h1></div></header>
      {typeof notice === 'string' && <p className="notice" role="status">{notice}</p>}
      <div className="admin-2col">
        <section className="panel">
          <h2>Staff</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Person</th><th>Role</th></tr></thead>
              <tbody>
                {staff.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}<small>{u.email}</small></td>
                    <td>
                      {u.id === me.id ? ROLE_LABELS[u.role] : (
                        <form action={changeRole} className="inline-form">
                          <input type="hidden" name="userId" value={u.id} />
                          <select name="role" defaultValue={u.role} aria-label={`Role for ${u.name}`}>
                            {staffRoles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
                            <option value="customer">Remove staff access</option>
                          </select>
                          <button className="btn-sm ghost">Save</button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="panel">
          <h2>Add a team member</h2>
          <ActionForm action={createStaff} className="admin-grid">
            <input name="name" placeholder="Name" required aria-label="Name" className="team-input" />
            <input name="email" type="email" placeholder="Email" required aria-label="Email" className="team-input" />
            <select name="role" defaultValue="sales" aria-label="Role" className="team-input">
              {staffRoles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
            <input name="password" type="password" placeholder="Temporary password (12+ characters)" required minLength={12} aria-label="Temporary password" className="team-input" autoComplete="new-password" />
            <button className="btn-primary" type="submit">Add to team</button>
          </ActionForm>
          <p className="field-hint" style={{ marginTop: 8 }}>Share the temporary password privately. If the email already has a customer account, it’s upgraded to the chosen role.</p>
        </section>
      </div>
    </>
  );
}
