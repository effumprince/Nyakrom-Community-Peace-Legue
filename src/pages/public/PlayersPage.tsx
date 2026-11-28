import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchPlayers } from '@/services/players';

export function PlayersPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchPlayers() : Promise.resolve([])), []);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Players</h1>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {!query.loading && (query.data?.length ?? 0) === 0 ? (
        <EmptyState title="No players registered" description="Player profiles are created in the admin dashboard." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {query.data?.map((player) => (
            <Link key={player.id} to={`/players/${player.id}`} className="rounded-2xl border border-line bg-ink-800 p-4">
              <p className="font-semibold">{player.full_name}</p>
              <p className="text-sm text-slate-400">
                {player.team?.name || 'Free agent'} · {player.position || 'Position TBC'}
                {player.jersey_number ? ` · #${player.jersey_number}` : ''}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
