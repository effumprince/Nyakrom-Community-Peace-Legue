import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchTeams } from '@/services/teams';

export function TeamsPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchTeams() : Promise.resolve([])), []);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Teams</h1>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {!query.loading && (query.data?.length ?? 0) === 0 ? (
        <EmptyState title="No teams yet" description="Registered teams will appear here once administrators add them." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {query.data?.map((team) => (
            <Link key={team.id} to={`/teams/${team.id}`} className="rounded-2xl border border-line bg-ink-800 p-4 hover:border-accent/40">
              <div className="flex items-center gap-3">
                {team.logo_url ? (
                  <img src={team.logo_url} alt="" className="h-12 w-12 rounded-full object-cover" />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-700 font-bold text-accent">
                    {team.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <h2 className="font-semibold">{team.name}</h2>
                  <p className="text-xs text-slate-400">{team.coach_name ? `Coach ${team.coach_name}` : 'Squad profile'}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
