import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { MatchCard } from '@/components/matches/MatchCard';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchFixtures } from '@/services/fixtures';

export function FixturesPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchFixtures({ upcoming: true }) : Promise.resolve([])), []);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Fixtures</h1>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {!query.loading && (query.data?.length ?? 0) === 0 ? (
        <EmptyState title="No fixtures scheduled" description="Upcoming matches will appear after administrators publish them." />
      ) : (
        <div className="grid gap-3">{query.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
      )}
    </div>
  );
}
