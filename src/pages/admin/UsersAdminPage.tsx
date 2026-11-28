import { Button } from '@/components/common/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { Select } from '@/components/common/Input';
import { useAsync } from '@/hooks/useAsync';
import { getErrorMessage } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchProfiles, setProfileRole } from '@/services/profiles';
import type { UserRole } from '@/types/database';

export function UsersAdminPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchProfiles() : Promise.resolve([])), []);

  async function changeRole(id: string, role: UserRole) {
    try {
      await setProfileRole(id, role, true);
      await query.reload();
    } catch (error) {
      alert(getErrorMessage(error));
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-3xl uppercase">Admin users</h1>
        <p className="text-sm text-slate-400">
          Role changes are saved through a secure database function. Only SUPER_ADMIN can use this page.
        </p>
      </div>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {(query.data?.length ?? 0) === 0 && !query.loading ? (
        <EmptyState title="No profiles" description="Users appear after they sign up in Supabase Auth." />
      ) : (
        <div className="table-scroll rounded-2xl border border-line">
          <table className="min-w-full text-sm">
            <thead className="bg-ink-800 text-xs uppercase text-slate-400">
              <tr>
                <th className="px-3 py-3 text-left">User</th>
                <th className="px-3 py-3 text-left">Email</th>
                <th className="px-3 py-3 text-left">Role</th>
                <th className="px-3 py-3 text-left">Active</th>
              </tr>
            </thead>
            <tbody>
              {query.data?.map((profile) => (
                <tr key={profile.id} className="border-t border-line">
                  <td className="px-3 py-3">{profile.full_name || '—'}</td>
                  <td className="px-3 py-3 text-slate-400">{profile.email}</td>
                  <td className="px-3 py-3">
                    <Select
                      value={profile.role}
                      onChange={(e) => void changeRole(profile.id, e.target.value as UserRole)}
                    >
                      <option value="PUBLIC">PUBLIC</option>
                      <option value="MATCH_OFFICIAL">MATCH_OFFICIAL</option>
                      <option value="ADMIN">ADMIN</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                    </Select>
                  </td>
                  <td className="px-3 py-3">
                    <Button
                      variant="ghost"
                      type="button"
                      onClick={() => void setProfileRole(profile.id, profile.role, !profile.is_active).then(() => query.reload())}
                    >
                      {profile.is_active ? 'Deactivate' : 'Activate'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
