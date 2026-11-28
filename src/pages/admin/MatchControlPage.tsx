import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/EmptyState';
import { Field, Input, Select } from '@/components/common/Input';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAsync } from '@/hooks/useAsync';
import { useRealtimeMatch } from '@/hooks/useRealtimeFixtures';
import { getErrorMessage } from '@/lib/errors';
import { isSupabaseConfigured } from '@/lib/supabase';
import { fetchFixture } from '@/services/fixtures';
import {
  completeMatch,
  correctMatchEvent,
  deleteMatchEvent,
  fetchMatchEvents,
  pauseMatch,
  recordMatchEvent,
  resumeMatch,
  setHalfTime,
  setMatchMinute,
  startMatch,
  startSecondHalf,
} from '@/services/matches';
import { fetchPlayersByTeam } from '@/services/players';
import type { MatchEvent, MatchEventType } from '@/types/database';
import { LIVE_STATUSES } from '@/types/database';

export function MatchControlPage() {
  const { id = '' } = useParams();
  const fixtureQuery = useAsync(
    () => (isSupabaseConfigured && id ? fetchFixture(id) : Promise.resolve(null)),
    [id],
  );
  const eventsQuery = useAsync(
    () => (isSupabaseConfigured && id ? fetchMatchEvents(id) : Promise.resolve([])),
    [id],
  );
  const fixture = fixtureQuery.data;
  const homePlayers = useAsync(
    () => (fixture ? fetchPlayersByTeam(fixture.home_team_id) : Promise.resolve([])),
    [fixture?.home_team_id],
  );
  const awayPlayers = useAsync(
    () => (fixture ? fetchPlayersByTeam(fixture.away_team_id) : Promise.resolve([])),
    [fixture?.away_team_id],
  );

  const refresh = useCallback(() => {
    void fixtureQuery.reload();
    void eventsQuery.reload();
  }, [eventsQuery.reload, fixtureQuery.reload]);
  useRealtimeMatch(id, refresh);

  const [eventType, setEventType] = useState<MatchEventType>('GOAL');
  const [teamId, setTeamId] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [relatedPlayerId, setRelatedPlayerId] = useState('');
  const [minute, setMinute] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [correcting, setCorrecting] = useState<MatchEvent | null>(null);

  useEffect(() => {
    if (fixture) {
      setTeamId(fixture.home_team_id);
      setMinute(String(fixture.current_minute || 1));
    }
  }, [fixture?.id, fixture?.current_minute, fixture?.home_team_id]);

  useEffect(() => {
    if (!fixture || fixture.status !== 'LIVE') return;
    const timer = window.setInterval(() => {
      const next = Math.min(130, (fixture.current_minute || 1) + 1);
      void setMatchMinute(fixture.id, next).then(() => fixtureQuery.reload());
    }, 60000);
    return () => window.clearInterval(timer);
  }, [fixture, fixtureQuery]);

  const playersForTeam = useMemo(() => {
    if (!fixture) return [];
    return teamId === fixture.away_team_id ? awayPlayers.data ?? [] : homePlayers.data ?? [];
  }, [awayPlayers.data, fixture, homePlayers.data, teamId]);

  const names = useMemo(() => {
    const all = [...(homePlayers.data ?? []), ...(awayPlayers.data ?? [])];
    return Object.fromEntries(all.map((player) => [player.id, player.full_name]));
  }, [awayPlayers.data, homePlayers.data]);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (fixtureQuery.loading) return <LoadingState label="Loading match control" />;
  if (fixtureQuery.error) return <ErrorState message={fixtureQuery.error} onRetry={fixtureQuery.reload} />;
  if (!fixture) return <EmptyState title="Match not found" description="This fixture is unavailable." />;

  const inPlay = LIVE_STATUSES.includes(fixture.status);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-line bg-ink-800 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="font-display text-2xl uppercase">Match control</h1>
          <StatusBadge status={fixture.status} />
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
          <p className="font-display text-2xl uppercase">{fixture.home_team?.name}</p>
          <div>
            <p className="font-display text-5xl">
              {fixture.home_score} - {fixture.away_score}
            </p>
            <p className="text-sm font-bold text-live">{fixture.current_minute}&apos;</p>
          </div>
          <p className="font-display text-2xl uppercase">{fixture.away_team?.name}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {fixture.status === 'SCHEDULED' || fixture.status === 'POSTPONED' ? (
          <Button disabled={busy} variant="live" onClick={() => void run(() => startMatch(fixture.id))}>
            Start match
          </Button>
        ) : null}
        {fixture.status === 'LIVE' ? (
          <Button disabled={busy} variant="secondary" onClick={() => void run(() => pauseMatch(fixture.id))}>
            Pause
          </Button>
        ) : null}
        {fixture.status === 'PAUSED' ? (
          <Button disabled={busy} variant="live" onClick={() => void run(() => resumeMatch(fixture.id))}>
            Resume
          </Button>
        ) : null}
        {fixture.status === 'LIVE' || fixture.status === 'PAUSED' ? (
          <Button disabled={busy} variant="secondary" onClick={() => void run(() => setHalfTime(fixture.id))}>
            Half-time
          </Button>
        ) : null}
        {fixture.status === 'HALF_TIME' ? (
          <Button disabled={busy} variant="live" onClick={() => void run(() => startSecondHalf(fixture.id))}>
            Start second half
          </Button>
        ) : null}
        {inPlay ? (
          <Button disabled={busy} variant="danger" onClick={() => setCompleteOpen(true)}>
            End match
          </Button>
        ) : null}
      </div>

      {inPlay ? (
        <form
          className="grid gap-3 rounded-2xl border border-line bg-ink-800 p-4 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() =>
              recordMatchEvent({
                fixtureId: fixture.id,
                eventType,
                teamId: eventType === 'PERIOD' ? null : teamId,
                playerId: playerId || null,
                relatedPlayerId: eventType === 'SUBSTITUTION' ? relatedPlayerId || null : null,
                minute: Number(minute) || fixture.current_minute,
              }),
            );
          }}
        >
          <Field label="Event">
            <Select value={eventType} onChange={(e) => setEventType(e.target.value as MatchEventType)}>
              <option value="GOAL">Goal</option>
              <option value="OWN_GOAL">Own goal</option>
              <option value="YELLOW_CARD">Yellow card</option>
              <option value="RED_CARD">Red card</option>
              <option value="SUBSTITUTION">Substitution</option>
            </Select>
          </Field>
          <Field label="Team">
            <Select value={teamId} onChange={(e) => setTeamId(e.target.value)}>
              <option value={fixture.home_team_id}>{fixture.home_team?.name}</option>
              <option value={fixture.away_team_id}>{fixture.away_team?.name}</option>
            </Select>
          </Field>
          <Field label="Player">
            <Select value={playerId} onChange={(e) => setPlayerId(e.target.value)}>
              <option value="">Select player</option>
              {playersForTeam.map((player) => (
                <option key={player.id} value={player.id}>
                  {player.jersey_number ? `#${player.jersey_number} ` : ''}
                  {player.full_name}
                </option>
              ))}
            </Select>
          </Field>
          {eventType === 'SUBSTITUTION' ? (
            <Field label="Player on">
              <Select value={relatedPlayerId} onChange={(e) => setRelatedPlayerId(e.target.value)}>
                <option value="">Select player coming on</option>
                {playersForTeam.map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.full_name}
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field label="Minute">
            <Input value={minute} onChange={(e) => setMinute(e.target.value)} />
          </Field>
          <div className="flex items-end gap-2">
            <Button disabled={busy} type="submit">
              Record event
            </Button>
            <Button
              variant="secondary"
              type="button"
              disabled={busy}
              onClick={() => void run(() => setMatchMinute(fixture.id, Number(minute) || 0))}
            >
              Update clock
            </Button>
          </div>
        </form>
      ) : null}

      {error ? <p className="text-sm text-danger">{error}</p> : null}

      <section>
        <h2 className="mb-3 font-display text-xl uppercase">Events</h2>
        {(eventsQuery.data?.length ?? 0) === 0 ? (
          <EmptyState title="No events" description="Recorded goals and cards appear here and on the public match centre." />
        ) : (
          <div className="space-y-2">
            {eventsQuery.data?.map((event) => (
              <div key={event.id} className="flex flex-col gap-2 rounded-xl border border-line bg-ink-800 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm">
                  {event.minute}&apos; · {event.event_type.replace('_', ' ')} · {event.player_id ? names[event.player_id] : '—'}
                  {event.is_corrected ? ' (corrected)' : ''}
                </p>
                {inPlay && event.event_type !== 'PERIOD' ? (
                  <div className="flex gap-2">
                    <Button variant="secondary" type="button" onClick={() => setCorrecting(event)}>
                      Correct
                    </Button>
                    <Button variant="danger" type="button" onClick={() => void run(() => deleteMatchEvent(event.id))}>
                      Delete
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {correcting ? (
        <form
          className="grid gap-3 rounded-2xl border border-accent/40 bg-ink-800 p-4 md:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            void run(() =>
              correctMatchEvent(correcting.id, {
                teamId,
                playerId: playerId || null,
                minute: Number(minute),
              }),
            ).then(() => setCorrecting(null));
          }}
        >
          <p className="md:col-span-2 text-sm text-slate-300">
            Correct the selected event. Goal totals are recalculated in the database.
          </p>
          <div className="flex gap-2 md:col-span-2">
            <Button type="submit">Save correction</Button>
            <Button variant="secondary" type="button" onClick={() => setCorrecting(null)}>
              Close
            </Button>
          </div>
        </form>
      ) : null}

      <ConfirmDialog
        open={completeOpen}
        title="Confirm final score"
        message={`End this match at ${fixture.home_score}-${fixture.away_score}? Standings and player statistics will update from recorded events.`}
        confirmLabel="Complete match"
        onClose={() => setCompleteOpen(false)}
        onConfirm={() => {
          setCompleteOpen(false);
          void run(() => completeMatch(fixture.id));
        }}
      />
    </div>
  );
}
