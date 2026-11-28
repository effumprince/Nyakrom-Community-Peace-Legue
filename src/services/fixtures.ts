import { supabase } from '@/lib/supabase';
import { logActivity } from '@/services/activity';
import type { Fixture, FixtureWithTeams } from '@/types/database';

const FIXTURE_SELECT =
  '*, home_team:teams!fixtures_home_team_id_fkey(*), away_team:teams!fixtures_away_team_id_fkey(*), competition:competitions(id, name, season)';

export async function fetchFixtures(filters?: {
  status?: string | string[];
  competitionId?: string;
  upcoming?: boolean;
  completed?: boolean;
  live?: boolean;
}): Promise<FixtureWithTeams[]> {
  let query = supabase.from('fixtures').select(FIXTURE_SELECT).eq('is_published', true);

  if (filters?.competitionId) query = query.eq('competition_id', filters.competitionId);
  if (filters?.status) {
    query = Array.isArray(filters.status)
      ? query.in('status', filters.status)
      : query.eq('status', filters.status);
  }
  if (filters?.upcoming) query = query.eq('status', 'SCHEDULED');
  if (filters?.completed) query = query.eq('status', 'COMPLETED');
  if (filters?.live) query = query.in('status', ['LIVE', 'HALF_TIME', 'PAUSED']);

  const { data, error } = await query
    .order('match_date', { ascending: !filters?.completed })
    .order('kickoff_time', { ascending: true });
  if (error) throw error;
  return (data ?? []) as FixtureWithTeams[];
}

export async function fetchAllFixturesAdmin(): Promise<FixtureWithTeams[]> {
  const { data, error } = await supabase
    .from('fixtures')
    .select(FIXTURE_SELECT)
    .order('match_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as FixtureWithTeams[];
}

export async function fetchFixture(id: string): Promise<FixtureWithTeams | null> {
  const { data, error } = await supabase.from('fixtures').select(FIXTURE_SELECT).eq('id', id).maybeSingle();
  if (error) throw error;
  return (data as FixtureWithTeams | null) ?? null;
}

export async function createFixture(payload: {
  competition_id: string;
  home_team_id: string;
  away_team_id: string;
  match_date: string;
  kickoff_time?: string | null;
  venue?: string | null;
  round_name?: string | null;
  notes?: string | null;
}) {
  if (payload.home_team_id === payload.away_team_id) {
    throw new Error('A team cannot be scheduled to play itself.');
  }

  const { data: homeConflict, error: homeError } = await supabase.rpc('fixture_has_conflict', {
    p_team_id: payload.home_team_id,
    p_match_date: payload.match_date,
    p_kickoff_time: payload.kickoff_time ?? null,
    p_exclude_id: null,
  });
  if (homeError) throw homeError;
  const { data: awayConflict, error: awayError } = await supabase.rpc('fixture_has_conflict', {
    p_team_id: payload.away_team_id,
    p_match_date: payload.match_date,
    p_kickoff_time: payload.kickoff_time ?? null,
    p_exclude_id: null,
  });
  if (awayError) throw awayError;
  if (homeConflict || awayConflict) {
    throw new Error('Scheduling conflict: a selected team already has a match around this time.');
  }

  const { data, error } = await supabase.from('fixtures').insert(payload).select('*').single();
  if (error) throw error;
  await logActivity('FIXTURE_CREATED', 'fixture', (data as Fixture).id);
  return data as Fixture;
}

export async function updateFixture(
  id: string,
  payload: Partial<Fixture>,
  options?: { reschedule?: boolean },
) {
  if (payload.home_team_id && payload.away_team_id && payload.home_team_id === payload.away_team_id) {
    throw new Error('A team cannot be scheduled to play itself.');
  }

  if (payload.match_date && (payload.home_team_id || payload.away_team_id)) {
    const current = await fetchFixture(id);
    if (!current) throw new Error('Fixture not found.');
    const home = payload.home_team_id ?? current.home_team_id;
    const away = payload.away_team_id ?? current.away_team_id;
    const kickoff = payload.kickoff_time ?? current.kickoff_time;
    for (const teamId of [home, away]) {
      const { data: conflict, error } = await supabase.rpc('fixture_has_conflict', {
        p_team_id: teamId,
        p_match_date: payload.match_date,
        p_kickoff_time: kickoff,
        p_exclude_id: id,
      });
      if (error) throw error;
      if (conflict) {
        throw new Error('Scheduling conflict: a selected team already has a match around this time.');
      }
    }
  }

  const { data, error } = await supabase.from('fixtures').update(payload).eq('id', id).select('*').single();
  if (error) throw error;
  await logActivity(options?.reschedule ? 'FIXTURE_RESCHEDULED' : 'FIXTURE_UPDATED', 'fixture', id);
  return data as Fixture;
}

export async function cancelFixture(id: string) {
  const { data, error } = await supabase.rpc('cancel_fixture', { p_fixture_id: id });
  if (error) throw error;
  return data as Fixture;
}

export async function postponeFixture(id: string) {
  const { data, error } = await supabase.rpc('postpone_fixture', { p_fixture_id: id });
  if (error) throw error;
  return data as Fixture;
}

export async function fetchTeamFixtures(teamId: string): Promise<FixtureWithTeams[]> {
  const { data, error } = await supabase
    .from('fixtures')
    .select(FIXTURE_SELECT)
    .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
    .order('match_date', { ascending: false });
  if (error) throw error;
  return (data ?? []) as FixtureWithTeams[];
}
