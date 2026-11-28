import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { formatKickoff, formatMatchDate } from '@/lib/format';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchAllFixturesAdmin } from '@/services/fixtures';
import { fetchAssignedFixtureIds } from '@/services/profiles';

export function MatchListPage() {
  const { profile, isAdmin } = useAuth();
  const fixtures = useAsync(async () => {
    if (!isSupabaseConfigured) return [];
    const all = await fetchAllFixturesAdmin();
    if (isAdmin) return all;
    const assigned = profile ? await fetchAssignedFixtureIds(profile.id) : [];
    return all.filter((fixture) => assigned.includes(fixture.id));
  }, [isAdmin, profile?.id]);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Match control centre</h1>
      <p className="text-sm text-slate-400">Select a scheduled match, start it, then record events. Scores are stored in the database.</p>
      {fixtures.loading ? <LoadingState /> : null}
      {fixtures.error ? <ErrorState message={fixtures.error} onRetry={fixtures.reload} /> : null}
      {(fixtures.data?.length ?? 0) === 0 && !fixtures.loading ? (
        <EmptyState
          title="No matches available"
          description={isAdmin ? 'Create fixtures first.' : 'You have not been assigned to any matches yet.'}
        />
      ) : (
        <div className="grid gap-3">
          {fixtures.data?.map((fixture) => (
            <Link
              key={fixture.id}
              to={`/admin/matches/${fixture.id}`}
              className="flex flex-col gap-2 rounded-2xl border border-line bg-ink-800 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold">
                  {fixture.home_team?.name} vs {fixture.away_team?.name}
                </p>
                <p className="text-xs text-slate-400">
                  {formatMatchDate(fixture.match_date)} · {formatKickoff(fixture.kickoff_time)}
                </p>
              </div>
              <StatusBadge status={fixture.status} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
