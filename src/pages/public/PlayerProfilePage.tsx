import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchPlayer, fetchPlayerStatistics } from '@/services/players';

export function PlayerProfilePage() {
  const { id = '' } = useParams();
  const player = useAsync(() => (isSupabaseConfigured && id ? fetchPlayer(id) : Promise.resolve(null)), [id]);
  const stats = useAsync(
    () => (isSupabaseConfigured && id ? fetchPlayerStatistics(id) : Promise.resolve(null)),
    [id],
  );

  if (player.loading) return <LoadingState />;
  if (player.error) return <ErrorState message={player.error} onRetry={player.reload} />;
  if (!player.data) return <EmptyState title="Player not found" description="This player is unavailable or inactive." />;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-line bg-ink-800 p-6">
        <div className="flex items-start gap-4">
          {player.data.photo_url ? (
            <img src={player.data.photo_url} alt="" className="h-24 w-24 rounded-2xl object-cover" />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-ink-700 font-display text-3xl text-accent">
              {player.data.full_name.slice(0, 1)}
            </div>
          )}
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-400">
              {player.data.position || 'Player'} {player.data.jersey_number ? `· #${player.data.jersey_number}` : ''}
            </p>
            <h1 className="font-display text-4xl uppercase">{player.data.full_name}</h1>
            {player.data.team ? (
              <Link to={`/teams/${player.data.team.id}`} className="text-sm text-accent">
                {player.data.team.name}
              </Link>
            ) : (
              <p className="text-sm text-slate-400">Unassigned</p>
            )}
          </div>
        </div>
        {player.data.biography ? <p className="mt-4 text-sm text-slate-300">{player.data.biography}</p> : null}
      </section>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Goals', stats.data?.goals ?? 0],
          ['Appearances', stats.data?.appearances ?? 0],
          ['Yellow', stats.data?.yellow_cards ?? 0],
          ['Red', stats.data?.red_cards ?? 0],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-line bg-ink-800 p-4">
            <p className="text-xs uppercase text-slate-400">{label}</p>
            <p className="font-display text-3xl">{value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
