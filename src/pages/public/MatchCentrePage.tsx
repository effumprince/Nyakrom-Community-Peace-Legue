import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAsync } from '@/hooks/useAsync';
import { useRealtimeMatch } from '@/hooks/useRealtimeFixtures';
import { formatKickoff, formatMatchDate, teamLabel } from '@/lib/format';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchFixture } from '@/services/fixtures';
import { fetchMatchEvents } from '@/services/matches';
import { fetchPlayers } from '@/services/players';
import type { MatchEvent } from '@/types/database';
import { LIVE_STATUSES } from '@/types/database';

function eventText(event: MatchEvent, names: Record<string, string>) {
  const player = event.player_id ? names[event.player_id] : 'Unknown player';
  const related = event.related_player_id ? names[event.related_player_id] : null;
  switch (event.event_type) {
    case 'GOAL':
      return `Goal · ${player}`;
    case 'OWN_GOAL':
      return `Own goal · ${player}`;
    case 'YELLOW_CARD':
      return `Yellow card · ${player}`;
    case 'RED_CARD':
      return `Red card · ${player}`;
    case 'SUBSTITUTION':
      return `Substitution · ${player} off, ${related ?? 'player'} on`;
    case 'PERIOD':
      return event.notes === 'SECOND_HALF' ? 'Second half kicked off' : 'Half-time';
    default:
      return event.event_type;
  }
}

export function MatchCentrePage() {
  const { id = '' } = useParams();
  const fixtureQuery = useAsync(
    () => (isSupabaseConfigured && id ? fetchFixture(id) : Promise.resolve(null)),
    [id],
  );
  const eventsQuery = useAsync(
    () => (isSupabaseConfigured && id ? fetchMatchEvents(id) : Promise.resolve([])),
    [id],
  );
  const playersQuery = useAsync(() => (isSupabaseConfigured ? fetchPlayers(true) : Promise.resolve([])), []);

  const refresh = useCallback(() => {
    void fixtureQuery.reload();
    void eventsQuery.reload();
  }, [eventsQuery.reload, fixtureQuery.reload]);
  useRealtimeMatch(id, refresh);

  if (fixtureQuery.loading) return <LoadingState label="Loading match centre" />;
  if (fixtureQuery.error) return <ErrorState message={fixtureQuery.error} onRetry={fixtureQuery.reload} />;
  const fixture = fixtureQuery.data;
  if (!fixture) return <EmptyState title="Match not found" description="This fixture is unpublished or does not exist." />;

  const names = Object.fromEntries((playersQuery.data ?? []).map((player) => [player.id, player.full_name]));
  const live = LIVE_STATUSES.includes(fixture.status);
  const showScore = live || fixture.status === 'COMPLETED';

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-line bg-ink-800 p-6">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-xs uppercase tracking-wide text-slate-400">
            {fixture.competition?.name} · {formatMatchDate(fixture.match_date)} · {formatKickoff(fixture.kickoff_time)}
          </p>
          <StatusBadge status={fixture.status} />
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="text-right">
            <p className="font-display text-2xl uppercase sm:text-4xl">
              {teamLabel(fixture.home_team?.name ?? 'Home', fixture.home_team?.short_name)}
            </p>
          </div>
          <div className="text-center">
            <p className="font-display text-5xl">
              {showScore ? `${fixture.home_score} - ${fixture.away_score}` : 'vs'}
            </p>
            {live ? <p className="mt-1 text-sm font-bold text-live">{fixture.current_minute}&apos;</p> : null}
          </div>
          <div>
            <p className="font-display text-2xl uppercase sm:text-4xl">
              {teamLabel(fixture.away_team?.name ?? 'Away', fixture.away_team?.short_name)}
            </p>
          </div>
        </div>
        <p className="mt-4 text-center text-xs uppercase tracking-wide text-slate-500">
          {fixture.venue || 'Venue TBC'} {fixture.round_name ? `· ${fixture.round_name}` : ''}
        </p>
      </section>

      <section>
        <h2 className="mb-3 font-display text-2xl uppercase">Timeline</h2>
        {(eventsQuery.data?.length ?? 0) === 0 ? (
          <EmptyState title="No events yet" description="Goals, cards and substitutions will appear here in real time." />
        ) : (
          <ol className="space-y-2">
            {eventsQuery.data?.map((event) => (
              <li key={event.id} className="flex gap-3 rounded-xl border border-line bg-ink-800 px-4 py-3 text-sm">
                <span className="w-10 font-bold text-accent">{event.minute}&apos;</span>
                <span>{eventText(event, names)}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
