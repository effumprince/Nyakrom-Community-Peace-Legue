import { supabase } from '@/lib/supabase';
import type { Fixture, MatchEvent, MatchEventType } from '@/types/database';

export async function fetchMatchEvents(fixtureId: string): Promise<MatchEvent[]> {
  const { data, error } = await supabase
    .from('match_events')
    .select('*')
    .eq('fixture_id', fixtureId)
    .order('minute', { ascending: true })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as MatchEvent[];
}

export async function startMatch(fixtureId: string) {
  const { data, error } = await supabase.rpc('start_match', { p_fixture_id: fixtureId });
  if (error) throw error;
  return data as Fixture;
}

export async function pauseMatch(fixtureId: string) {
  const { data, error } = await supabase.rpc('pause_match', { p_fixture_id: fixtureId });
  if (error) throw error;
  return data as Fixture;
}

export async function resumeMatch(fixtureId: string) {
  const { data, error } = await supabase.rpc('resume_match', { p_fixture_id: fixtureId });
  if (error) throw error;
  return data as Fixture;
}

export async function setHalfTime(fixtureId: string) {
  const { data, error } = await supabase.rpc('set_half_time', { p_fixture_id: fixtureId });
  if (error) throw error;
  return data as Fixture;
}

export async function startSecondHalf(fixtureId: string) {
  const { data, error } = await supabase.rpc('start_second_half', { p_fixture_id: fixtureId });
  if (error) throw error;
  return data as Fixture;
}

export async function setMatchMinute(fixtureId: string, minute: number) {
  const { data, error } = await supabase.rpc('set_match_minute', {
    p_fixture_id: fixtureId,
    p_minute: minute,
  });
  if (error) throw error;
  return data as Fixture;
}

export async function completeMatch(fixtureId: string) {
  const { data, error } = await supabase.rpc('complete_match', { p_fixture_id: fixtureId });
  if (error) throw error;
  return data as Fixture;
}

export async function recordMatchEvent(input: {
  fixtureId: string;
  eventType: MatchEventType;
  teamId?: string | null;
  playerId?: string | null;
  relatedPlayerId?: string | null;
  minute?: number;
  extraMinute?: number | null;
  notes?: string | null;
}) {
  const { data, error } = await supabase.rpc('record_match_event', {
    p_fixture_id: input.fixtureId,
    p_event_type: input.eventType,
    p_team_id: input.teamId ?? null,
    p_player_id: input.playerId ?? null,
    p_related_player_id: input.relatedPlayerId ?? null,
    p_minute: input.minute ?? 0,
    p_extra_minute: input.extraMinute ?? null,
    p_notes: input.notes ?? null,
  });
  if (error) throw error;
  return data as MatchEvent;
}

export async function deleteMatchEvent(eventId: string) {
  const { error } = await supabase.rpc('delete_match_event', { p_event_id: eventId });
  if (error) throw error;
}

export async function correctMatchEvent(
  eventId: string,
  patch: {
    teamId?: string | null;
    playerId?: string | null;
    relatedPlayerId?: string | null;
    minute?: number | null;
    notes?: string | null;
  },
) {
  const { data, error } = await supabase.rpc('correct_match_event', {
    p_event_id: eventId,
    p_team_id: patch.teamId ?? null,
    p_player_id: patch.playerId ?? null,
    p_related_player_id: patch.relatedPlayerId ?? null,
    p_minute: patch.minute ?? null,
    p_notes: patch.notes ?? null,
  });
  if (error) throw error;
  return data as MatchEvent;
}
