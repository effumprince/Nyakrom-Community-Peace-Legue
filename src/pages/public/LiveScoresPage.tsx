import { useCallback } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { MatchCard } from '@/components/matches/MatchCard';
import { useAsync } from '@/hooks/useAsync';
import { useRealtimeFixtures } from '@/hooks/useRealtimeFixtures';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchFixtures } from '@/services/fixtures';

export function LiveScoresPage() {
  const query = useAsync(() => (isSupabaseConfigured ? fetchFixtures({ live: true }) : Promise.resolve([])), []);
  const refresh = useCallback(() => {
    void query.reload();
  }, [query.reload]);
  useRealtimeFixtures(refresh);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-3xl uppercase">Live scores</h1>
      {query.loading ? <LoadingState /> : null}
      {query.error ? <ErrorState message={query.error} onRetry={query.reload} /> : null}
      {!query.loading && (query.data?.length ?? 0) === 0 ? (
        <EmptyState title="Nothing live right now" description="Live matches appear the moment an official starts them." />
      ) : (
        <div className="grid gap-3">{query.data?.map((fixture) => <MatchCard key={fixture.id} fixture={fixture} />)}</div>
      )}
    </div>
  );
}
