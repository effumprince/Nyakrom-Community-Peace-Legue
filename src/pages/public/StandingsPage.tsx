import { useState } from 'react';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { Select } from '@/components/common/Input';
import { LeagueTable } from '@/components/tables/LeagueTable';
import { useAsync } from '@/hooks/useAsync';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchPublishedCompetitions } from '@/services/competitions';
import { fetchStandings } from '@/services/standings';

export function StandingsPage() {
  const competitions = useAsync(
    () => (isSupabaseConfigured ? fetchPublishedCompetitions() : Promise.resolve([])),
    [],
  );
  const [selected, setSelected] = useState('');
  const competitionId = selected || competitions.data?.[0]?.id || '';
  const standings = useAsync(
    () => (isSupabaseConfigured && competitionId ? fetchStandings(competitionId) : Promise.resolve([])),
    [competitionId],
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-display text-3xl uppercase">League standings</h1>
        {(competitions.data?.length ?? 0) > 0 ? (
          <Select value={competitionId} onChange={(e) => setSelected(e.target.value)} className="sm:max-w-xs">
            {competitions.data?.map((competition) => (
              <option key={competition.id} value={competition.id}>
                {competition.name} · {competition.season}
              </option>
            ))}
          </Select>
        ) : null}
      </div>
      {competitions.loading || standings.loading ? <LoadingState /> : null}
      {standings.error ? <ErrorState message={standings.error} onRetry={standings.reload} /> : null}
      {!competitions.loading && (competitions.data?.length ?? 0) === 0 ? (
        <EmptyState title="No published competition" description="Standings are generated from completed league matches." />
      ) : (
        <LeagueTable rows={standings.data ?? []} />
      )}
    </div>
  );
}
