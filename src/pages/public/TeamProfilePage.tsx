import { Link, useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { MatchCard } from '@/components/matches/MatchCard';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchTeamFixtures } from '@/services/fixtures';
import { fetchPlayersByTeam } from '@/services/players';
import { fetchTeam } from '@/services/teams';

export function TeamProfilePage() {
  const { id = '' } = useParams();
  const team = useAsync(() => (isSupabaseConfigured && id ? fetchTeam(id) : Promise.resolve(null)), [id]);
  const players = useAsync(() => (isSupabaseConfigured && id ? fetchPlayersByTeam(id) : Promise.resolve([])), [id]);
  const fixtures = useAsync(() => (isSupabaseConfigured && id ? fetchTeamFixtures(id) : Promise.resolve([])), [id]);

  if (team.loading) return <LoadingState />;
  if (team.error) return <ErrorState message={team.error} onRetry={team.reload} />;
  if (!team.data) return <EmptyState title="Team not found" description="This team is unavailable or inactive." />;

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-line bg-ink-800 p-6">
        <div className="flex items-start gap-4">
          {team.data.logo_url ? (
            <img src={team.data.logo_url} alt="" className="h-20 w-20 rounded-2xl object-cover" />
          ) : null}
          <div>
            <h1 className="font-display text-4xl uppercase">{team.data.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">{team.data.description || 'Community Peace League club.'}</p>
          </div>
        </div>
        <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-slate-400">Coach</dt>
            <dd>{team.data.coach_name || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Manager</dt>
            <dd>{team.data.manager_name || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Home venue</dt>
            <dd>{team.data.home_venue || '—'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Founded</dt>
            <dd>{team.data.founded_year || '—'}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl uppercase">Squad</h2>
        {(players.data?.length ?? 0) === 0 ? (
          <EmptyState title="No registered players" description="Players assigned to this team will appear here." />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {players.data?.map((player) => (
              <Link key={player.id} to={`/players/${player.id}`} className="flex items-center justify-between rounded-xl border border-line px-4 py-3">
                <span>
                  <span className="mr-2 text-slate-500">{player.jersey_number ?? '—'}</span>
                  {player.full_name}
                </span>
                <span className="text-xs text-slate-400">{player.position || 'Player'}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl uppercase">Matches</h2>
        <div className="grid gap-3">
          {fixtures.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}
        </div>
      </section>
    </div>
  );
}
