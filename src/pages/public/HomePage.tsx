import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { MatchCard } from '@/components/matches/MatchCard';
import { LeagueTable } from '@/components/tables/LeagueTable';
import { useAsync } from '@/hooks/useAsync';
import { useRealtimeFixtures } from '@/hooks/useRealtimeFixtures';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchPublishedCompetitions } from '@/services/competitions';
import { fetchFixtures } from '@/services/fixtures';
import { fetchStandings } from '@/services/standings';
import { fetchTopScorers } from '@/services/players';

export function HomePage() {
  const live = useAsync(() => (isSupabaseConfigured ? fetchFixtures({ live: true }) : Promise.resolve([])), []);
  const upcoming = useAsync(
    () => (isSupabaseConfigured ? fetchFixtures({ upcoming: true }).then((rows) => rows.slice(0, 6)) : Promise.resolve([])),
    [],
  );
  const results = useAsync(
    () => (isSupabaseConfigured ? fetchFixtures({ completed: true }).then((rows) => rows.slice(0, 6)) : Promise.resolve([])),
    [],
  );
  const competitions = useAsync(
    () => (isSupabaseConfigured ? fetchPublishedCompetitions() : Promise.resolve([])),
    [],
  );
  const competitionId = competitions.data?.[0]?.id;
  const standings = useAsync(
    () => (isSupabaseConfigured && competitionId ? fetchStandings(competitionId) : Promise.resolve([])),
    [competitionId],
  );
  const scorers = useAsync(
    () => (isSupabaseConfigured ? fetchTopScorers(5) : Promise.resolve([])),
    [],
  );

  const refreshLive = useCallback(() => {
    void live.reload();
    void results.reload();
    void upcoming.reload();
  }, [live.reload, results.reload, upcoming.reload]);
  useRealtimeFixtures(refreshLive);

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-3xl border border-line bg-[radial-gradient(circle_at_top_right,_#1a2438,_#070b14_55%)] p-6 sm:p-10">
        <p className="text-xs uppercase tracking-[0.3em] text-live">Community Peace League</p>
        <h1 className="mt-2 max-w-2xl font-display text-4xl uppercase leading-tight sm:text-6xl">
          Live scores, fixtures and standings for the community.
        </h1>
        <p className="mt-4 max-w-xl text-slate-300">
          Follow every kick, card and final whistle. The public platform updates as match officials record events.
        </p>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl uppercase">Live now</h2>
          <Link to="/live" className="text-sm text-accent">
            All live scores
          </Link>
        </div>
        {live.loading ? <LoadingState /> : null}
        {live.error ? <ErrorState message={live.error} onRetry={live.reload} /> : null}
        {!live.loading && !live.error && (live.data?.length ?? 0) === 0 ? (
          <EmptyState title="No live matches" description="When a match is started, it will appear here automatically." />
        ) : (
          <div className="grid gap-3">{live.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-2xl uppercase">Upcoming</h2>
          {upcoming.loading ? <LoadingState /> : null}
          {(upcoming.data?.length ?? 0) === 0 && !upcoming.loading ? (
            <EmptyState title="No upcoming fixtures" description="Scheduled matches will show here once they are published." />
          ) : (
            <div className="grid gap-3">{upcoming.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-display text-2xl uppercase">Latest results</h2>
          {results.loading ? <LoadingState /> : null}
          {(results.data?.length ?? 0) === 0 && !results.loading ? (
            <EmptyState title="No results yet" description="Completed matches move here after the final whistle." />
          ) : (
            <div className="grid gap-3">{results.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
          )}
        </section>
      </div>

      <section>
        <h2 className="mb-3 font-display text-2xl uppercase">League table</h2>
        {standings.loading ? <LoadingState /> : <LeagueTable rows={standings.data ?? []} />}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-2xl uppercase">Top scorers</h2>
          <Link to="/scorers" className="text-sm text-accent">
            Full list
          </Link>
        </div>
        {(scorers.data?.length ?? 0) === 0 ? (
          <EmptyState title="No goals recorded" description="Scorers are calculated from match events, not from estimated totals." />
        ) : (
          <div className="divide-y divide-line rounded-2xl border border-line">
            {scorers.data?.map((row, index) => (
              <Link key={row.player_id} to={`/players/${row.player_id}`} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm">
                  {index + 1}. {row.full_name}
                  <span className="ml-2 text-slate-400">{row.team_name}</span>
                </span>
                <span className="font-display text-xl text-live">{row.goals}</span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
