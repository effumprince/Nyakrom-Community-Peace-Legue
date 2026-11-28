import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { MatchCard } from '@/components/matches/MatchCard';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchFixtures } from '@/services/fixtures';

export function ResultsPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchFixtures({ completed: true }) : Promise.resolve([])), []);
  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Results</h1>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {!query.loading && (query.data?.length ?? 0) === 0 ? (
        <EmptyState title="No completed matches" description="Final scores appear here after a match is completed in match control." />
      ) : (
        <div className="grid gap-3">{query.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
      )}
    </div>
  );
}
