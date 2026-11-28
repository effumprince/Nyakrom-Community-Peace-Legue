import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { MatchCard } from '@/components/matches/MatchCard';
import { useAsync } from '@/hooks/useAsync';
import { actionLabel, formatDateTime } from '@/lib/format';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchRecentActivity } from '@/services/activity';
import { fetchAllFixturesAdmin } from '@/services/fixtures';
import { fetchAdminOverview } from '@/services/profiles';
import { fetchRecentTeams } from '@/services/teams';

export function AdminOverviewPage() {
  const stats = useAsync(() => (isSupabaseConfigured ? fetchAdminOverview() : Promise.resolve(null)), []);
  const results = useAsync(
    () =>
      isSupabaseConfigured
        ? fetchAllFixturesAdmin().then((rows) => rows.filter((row) => row.status === 'COMPLETED').slice(0, 5))
        : Promise.resolve([]),
    [],
  );
  const upcoming = useAsync(
    () =>
      isSupabaseConfigured
        ? fetchAllFixturesAdmin().then((rows) => rows.filter((row) => row.status === 'SCHEDULED').slice(0, 5))
        : Promise.resolve([]),
    [],
  );
  const teams = useAsync(() => (isSupabaseConfigured ? fetchRecentTeams(5) : Promise.resolve([])), []);
  const activity = useAsync(() => (isSupabaseConfigured ? fetchRecentActivity(8) : Promise.resolve([])), []);

  const cards = [
    ['Teams', stats.data?.teams ?? 0],
    ['Players', stats.data?.players ?? 0],
    ['Fixtures', stats.data?.fixtures ?? 0],
    ['Completed', stats.data?.completed ?? 0],
    ['Live', stats.data?.live ?? 0],
    ['Upcoming', stats.data?.upcoming ?? 0],
  ] as const;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl uppercase">Overview</h1>
        <p className="text-sm text-slate-400">Live counts from the database, not placeholders.</p>
      </div>
      {stats.loading ? <LoadingState /> : null}
      {stats.error ? <ErrorState message={stats.error} onRetry={stats.reload} /> : null}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-line bg-ink-800 p-4">
            <p className="text-xs uppercase text-slate-400">{label}</p>
            <p className="font-display text-3xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-xl uppercase">Recent results</h2>
          {(results.data?.length ?? 0) === 0 ? (
            <EmptyState title="No results" description="Completed matches will appear here." />
          ) : (
            <div className="grid gap-3">{results.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-display text-xl uppercase">Upcoming fixtures</h2>
          {(upcoming.data?.length ?? 0) === 0 ? (
            <EmptyState title="No upcoming fixtures" description="Create fixtures to populate this list." />
          ) : (
            <div className="grid gap-3">{upcoming.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
          )}
        </section>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 font-display text-xl uppercase">Recently registered teams</h2>
          {(teams.data?.length ?? 0) === 0 ? (
            <EmptyState title="No teams" description="Newly created teams show here." />
          ) : (
            <div className="divide-y divide-line rounded-2xl border border-line">
              {teams.data?.map((team) => (
                <Link key={team.id} to={`/admin/teams/${team.id}`} className="block px-4 py-3 text-sm">
                  {team.name}
                </Link>
              ))}
            </div>
          )}
        </section>
        <section>
          <h2 className="mb-3 font-display text-xl uppercase">Recent activity</h2>
          {(activity.data?.length ?? 0) === 0 ? (
            <EmptyState title="No activity yet" description="Administrative actions are logged automatically." />
          ) : (
            <div className="divide-y divide-line rounded-2xl border border-line">
              {activity.data?.map((item) => (
                <div key={item.id} className="px-4 py-3 text-sm">
                  <p className="font-semibold">{actionLabel(item.action)}</p>
                  <p className="text-xs text-slate-400">
                    {item.entity_type} · {formatDateTime(item.created_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
